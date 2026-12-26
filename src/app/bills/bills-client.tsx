"use client";

import { useState, useMemo, useEffect, useRef, type CSSProperties } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X, ChevronDown, ChevronUp, Calculator, Search, SlidersHorizontal } from "lucide-react";
import { useApp, useCurrentUser, type Bill, type Expense } from "@/context/AppContext";
import AddFlow from "@/components/AddFlow";
import BillCard from "@/components/BillCard";
import BillDetailSheet from "@/components/BillDetailSheet";
import ExpenseDetailSheet from "@/components/ExpenseDetailSheet";
import ExpenseCard from "@/components/ExpenseCard";
import EditCategoryOrderModal from "@/components/EditCategoryOrderModal";
import ImpactCalculator from "@/components/ImpactCalculator";
import PageHeader from "@/components/PageHeader";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import Dialog from "@/components/ui/Dialog";
import IconCircle from "@/components/ui/IconCircle";
import Input from "@/components/ui/Input";
import { convertAmount, sumActiveFixedContributionRules } from "@/lib/utils";
import { loadCategoryOrder, saveCategoryOrder } from "@/lib/categoryOrderPreferences";
import { hasAddSheetParam, stripAddSheetParam } from "@/lib/finishSetup";
import { countsTowardTotals, isDateless } from "@/lib/billCycle";
import { ITEM_CATEGORIES, rowKey, type AddedItem, type AddFlowValues } from "@/lib/addFlow";
import { useRowHighlight } from "@/hooks/useRowHighlight";
import { useHouseholdTotal } from "@/hooks/useHouseholdTotal";
import { loadFrequency, saveFrequency, type FrequencyType } from "@/lib/frequencyPreference";
import { applyToggle, loadCollapsed, saveCollapsed } from "@/lib/categoryCollapse";
import { categorySubtotal, compareRows } from "@/lib/billRow";
import {
  DEFAULT_DRAFT,
  draftFromFilters,
  expensesHiddenByDue,
  isDraftDefault,
  isFilterActive,
  isFilterChipActive,
  matchesBillFilters,
  matchesExpenseFilters,
  NO_FILTERS,
  normaliseDraft,
  splitTotals,
  type DueFilter,
  type FilterDraft,
  type TypeFilter,
} from "@/lib/billsFilters";

const FREQUENCY_OPTIONS: { value: FrequencyType; label: string }[] = [
  { value: "weekly", label: "Weekly" },
  { value: "fortnightly", label: "Fortnightly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];
const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "bills", label: "Bills" },
  { value: "expenses", label: "Expenses" },
];
const DUE_OPTIONS: { value: DueFilter; label: string }[] = [
  { value: "all", label: "Any due" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "overdue", label: "Overdue" },
];
const moneyFmt = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// A single row in the unified list — a bill or an expense, grouped and
// sorted together (Issue #98, Slice 2 fix-round: Anthony asked for one
// interleaved list instead of a Bills/Expenses tab split).
type ListRow = { kind: "bill"; item: Bill } | { kind: "expense"; item: Expense };

// Legacy category names → current scheme
const CATEGORY_REMAP: Record<string, string> = {
  "Debt/Finance": "Debt & Finance",
};

export default function BillsClient() {
  const {
    bills,
    billSplits,
    expenses,
    members: householdMembers,
    session,
    contributionRules,
    paySchedules,
  } = useApp();
  const currentUser = useCurrentUser();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [isAddOpen, setIsAddOpen] = useState(false);
  // F10 (#438): the open detail sheet lives here, not inside the rows, so a row that moves to a
  // closed category or is filtered out after an edit cannot unmount its own open sheet.
  const [openSheet, setOpenSheet] = useState<{ kind: "bill" | "expense"; id: string; startField?: "dueDate" } | null>(null);
  const { highlightKey, flash } = useRowHighlight();
  const [filter, setFilter] = useState<DueFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  // Issue #157: isolate bills from expenses in the unified list. Only
  // affects which rows are listed — the Total Bar deliberately ignores it,
  // same as Category and Due Date.
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  // F04: Type, Due and Category are picked in the Filter card as a draft; nothing on the page
  // changes until Apply. Re-seeded from the live filters every time the card opens.
  const [draft, setDraft] = useState<FilterDraft>(DEFAULT_DRAFT);
  const [isImpactOpen, setIsImpactOpen] = useState(false);
  // R16: answers "Turn into a bill" hands to the Add flow. Every normal way to open the
  // flow clears them first (openAdd), so + never inherits them. Not cleared on close, so
  // the flow does not flip to the Type card while it fades out.
  const [addPrefill, setAddPrefill] = useState<Partial<AddFlowValues> | undefined>(undefined);
  const openAdd = () => {
    setAddPrefill(undefined);
    setIsAddOpen(true);
  };
  const [displayFrequency, setDisplayFrequency] = useState<FrequencyType>("weekly");

  const [isMounted, setIsMounted] = useState(false);
  // R15: categories start open; only the ones a person closed are remembered (on this phone).
  const [collapsedCategories, setCollapsedCategories] = useState<string[]>([]);
  const [isEditCategoryOrderOpen, setIsEditCategoryOrderOpen] = useState(false);
  const [categoryOrder, setCategoryOrder] = useState<string[]>([]);

  const toggleCategory = (category: string) => {
    const collapse = !collapsedCategories.includes(category);
    setCollapsedCategories(
      collapse ? [...collapsedCategories, category] : collapsedCategories.filter((c) => c !== category),
    );
    // Persist from what is stored plus this one toggle, so categories opened by a
    // deep link or a new row are never saved as a choice.
    const userId = session?.user?.id;
    if (userId) saveCollapsed(userId, applyToggle(loadCollapsed(userId), category, collapse));
  };
  // Opens a category in state only (deep link, new row); never changes what is remembered.
  const openCategory = (category: string) =>
    setCollapsedCategories((prev) => (prev.includes(category) ? prev.filter((c) => c !== category) : prev));
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // R14: the "amounts as" choice is remembered per person on this device.
  // Read after mount so server and first client render agree (weekly).
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    // One-shot sync from localStorage, not a render cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisplayFrequency(loadFrequency(userId));
  }, [session?.user?.id]);

  // R15: which categories a person closed is remembered per person on this device.
  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const saved = loadCollapsed(userId);
    // A ?billId= link that landed first must keep its category open.
    const linked = bills.find((b) => b.id.toString() === searchParams?.get("billId"));
    // One-shot sync from localStorage, not a render cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsedCategories(linked ? saved.filter((c) => c !== (linked.category || "Other")) : saved);
    // Only on sign-in: bills and the link are read once, as they are at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user?.id]);

  const handleFrequencyChange = (f: FrequencyType) => {
    setDisplayFrequency(f);
    if (session?.user?.id) saveFrequency(session.user.id, f);
  };

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    loadCategoryOrder(userId, "bill_category_order", "billCategoryOrder", CATEGORY_REMAP, ITEM_CATEGORIES)
      .then(setCategoryOrder)
      .catch(() => {});
  }, [session?.user?.id]);

  // Finish setting up card (#333): /bills?add=1 opens the Add flow once,
  // then the param is stripped so refresh/back never re-opens it.
  const handledAddRef = useRef(false);
  useEffect(() => {
    if (!searchParams) return;
    if (!hasAddSheetParam(searchParams)) {
      handledAddRef.current = false;
      return;
    }
    if (handledAddRef.current) return;
    handledAddRef.current = true;
    // One-shot sync with an external input (the tapped link), guarded by
    // handledAddRef — not a render cascade.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAddPrefill(undefined);
    setIsAddOpen(true);
    const rest = stripAddSheetParam(searchParams);
    router.replace(`${pathname}${rest ? `?${rest}` : ""}`, { scroll: false });
  }, [searchParams, pathname, router]);

  useEffect(() => {
    const billId = searchParams?.get("billId");
    if (!billId) return;
    const target = bills.find((b) => b.id.toString() === billId);
    if (target) {
      openCategory(target.category || "Other");
    }
  }, [searchParams, bills]);

  // A ?billId= link (notifications, Dashboard) opens that bill's sheet once the bills have loaded,
  // even when its category group is closed. Closing the sheet drops the param from the URL.
  const linkedBillId = searchParams?.get("billId") ?? null;
  const [handledLinkId, setHandledLinkId] = useState<string | null>(null);
  if (linkedBillId !== handledLinkId) {
    if (!linkedBillId) {
      setHandledLinkId(null);
    } else if (bills.some((b) => String(b.id) === linkedBillId)) {
      setHandledLinkId(linkedBillId);
      setOpenSheet({ kind: "bill", id: linkedBillId });
    }
  }

  const closeSheet = () => {
    const closing = openSheet;
    setOpenSheet(null);
    if (closing?.kind === "bill" && linkedBillId === closing.id) {
      const params = new URLSearchParams(searchParams ? searchParams.toString() : "");
      params.delete("billId");
      const newQuery = params.toString();
      router.replace(`${pathname}${newQuery ? `?${newQuery}` : ""}`);
    }
  };

  // The open item comes from the full lists, not the filtered ones, so filters never hide it.
  const sheetBill = openSheet?.kind === "bill" ? bills.find((b) => String(b.id) === openSheet.id) : undefined;
  const sheetExpense =
    openSheet?.kind === "expense" ? expenses.find((e) => String(e.id) === openSheet.id) : undefined;
  const sheetMissing = openSheet !== null && !sheetBill && !sheetExpense;
  useEffect(() => {
    // The item was deleted: clear the state so nothing re-opens later.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (sheetMissing) setOpenSheet(null);
  }, [sheetMissing]);

  const filterState = useMemo(
    () => ({ type: typeFilter, due: filter, category: categoryFilter, search: searchQuery }),
    [typeFilter, filter, categoryFilter, searchQuery],
  );
  const filterActive = isFilterActive(filterState);

  // #267: how many bills the Total leaves out. Ignores filters, like the unfiltered total.
  const notCountedCount = useMemo(
    () => bills.filter((b) => !countsTowardTotals(b)).length,
    [bills],
  );

  const filteredBills = useMemo(() => {
    const today = isMounted ? new Date() : new Date("2026-07-05");
    today.setHours(0, 0, 0, 0);
    return bills.filter((b) => matchesBillFilters(b, filterState, today, { isDateless }));
  }, [bills, filterState, isMounted]);

  /* Expenses share the same search/category filters as bills (Issue #98).
   * Issue #164: expenses have no due date, so any Due filter other than "All"
   * hides them (the page says so with a one-line note when Type is All). */
  const filteredExpenses = useMemo(
    () => expenses.filter((e) => matchesExpenseFilters(e, filterState)),
    [expenses, filterState],
  );

  const showExpensesHiddenNote = useMemo(
    () => expensesHiddenByDue(expenses, filterState),
    [expenses, filterState],
  );

  // Household total (bills + expenses + active fixed goal contributions) or, with
  // any filter/search on, the Filtered total of the listed rows. Expenses have no
  // frequency column: their amount is implicitly weekly. Percentage rules are
  // excluded (see sumActiveFixedContributionRules).
  const totals = useMemo(
    () =>
      splitTotals({
        bills,
        expenses,
        listedBills: filteredBills,
        listedExpenses: filteredExpenses,
        goalsTotal: sumActiveFixedContributionRules(contributionRules, paySchedules, displayFrequency),
        filterActive,
        frequency: displayFrequency,
        deps: { convert: convertAmount, countsTowardTotals },
      }),
    [bills, expenses, filteredBills, filteredExpenses, contributionRules, paySchedules, displayFrequency, filterActive],
  );

  // The Impact calculator compares against the whole household, whatever the filters.
  const householdTotal = useHouseholdTotal(displayFrequency);

  /* Unified, category-grouped list of bills and expenses mixed together,
   * A to Z by name within each category (R15; ties: bill first). Category
   * ordering is shared across bills and expenses, since both use the same
   * category list (see ITEM_CATEGORIES above). There is no separate
   * expense-category-ordering system, and none is needed. */
  const groupedItems = useMemo(() => {
    const groups: Record<string, ListRow[]> = {};

    filteredBills.forEach((bill) => {
      const cat = bill.category || "Other";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push({ kind: "bill", item: bill });
    });

    filteredExpenses.forEach((expense) => {
      const cat = expense.category || "Other";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push({ kind: "expense", item: expense });
    });

    Object.keys(groups).forEach((cat) => {
      groups[cat].sort(compareRows);
    });

    return groups;
  }, [filteredBills, filteredExpenses]);

  const allCategories = useMemo(() => {
    const currentCats = Object.keys(groupedItems);
    return Array.from(new Set([...categoryOrder, ...ITEM_CATEGORIES, ...currentCats]));
  }, [groupedItems, categoryOrder]);

  // Issue #157: wording follows the Type filter — "expenses" / "bills" when
  // one is isolated, "bills or expenses" when showing both. The due-date
  // messages already say "bills" and can't be reached with Type = Expenses
  // (Due Date is disabled and reset to "All" then).
  const emptyStateMessage = useMemo(() => {
    const noun =
      typeFilter === "expenses" ? "expenses" : typeFilter === "bills" ? "bills" : "bills or expenses";
    if (searchQuery.trim() !== "") return `No ${noun} match your search`;
    if (categoryFilter !== "All") return `No ${noun} in ${categoryFilter}`;
    if (filter === "week") return "No bills due this week";
    if (filter === "month") return "No bills due this month";
    if (filter === "overdue") return "No overdue bills";
    return `No ${noun} found`;
  }, [filter, searchQuery, categoryFilter, typeFilter]);

  // Issue #157: expenses have no due date, so the draft's Due chips are disabled while
  // Type = Expenses and the draft's Due resets to Any (see normaliseDraft).
  const filterChipActive = isFilterChipActive(filterState);
  const isDueDateDisabled = draft.type === "expenses";
  // Frequency is a display choice, not a filter: it rides in the same card (draft + Apply)
  // but never lights the Filter chip dot.
  const [draftFrequency, setDraftFrequency] = useState<FrequencyType>("weekly");
  const openFilterCard = () => {
    setDraft(draftFromFilters(filterState));
    setDraftFrequency(displayFrequency);
    setIsFilterOpen(true);
  };
  const applyDraft = () => {
    const d = normaliseDraft(draft);
    setTypeFilter(d.type);
    setFilter(d.due);
    setCategoryFilter(d.category);
    if (draftFrequency !== displayFrequency) handleFrequencyChange(draftFrequency);
    setIsFilterOpen(false);
  };

  const clearFilters = () => {
    setTypeFilter(NO_FILTERS.type);
    setFilter(NO_FILTERS.due);
    setCategoryFilter(NO_FILTERS.category);
    setSearchQuery(NO_FILTERS.search);
  };

  const closeSearch = () => {
    setIsSearchOpen(false);
    setSearchQuery("");
  };

  const hasItems = Object.keys(groupedItems).length > 0;

  // After an add: open the new row's category, then scroll to it and let it glow.
  // rowKey gives the same "bill-<id>" / "expense-<id>" as the row wrapper ids below.
  const handleAdded = (item: AddedItem) => {
    openCategory(item.category || "Other");
    flash(rowKey(item.kind, item.id));
  };

  return (
    // 1. Drastically reduced padding and spacing to fix the "oversized" feel
    <div className="flex-1 w-full max-w-4xl mx-auto px-4 pt-4 pb-4 sm:px-6 sm:pt-6 sm:pb-6 space-y-4">

      <PageHeader
        title="Bills"
        subtitle="Everything you pay, in one list"
        onAdd={openAdd}
        addLabel="Add bill"
        extra={
          <IconCircle
            label="Search"
            aria-expanded={isSearchOpen}
            onClick={() => (isSearchOpen ? closeSearch() : setIsSearchOpen(true))}
          >
            <Search size={18} aria-hidden="true" />
          </IconCircle>
        }
      />

      {isSearchOpen && (
        <div className="relative -mt-2">
          <Input
            type="search"
            autoFocus
            placeholder="Search"
            aria-label="Search bills and expenses"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-12 [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            aria-label={searchQuery ? "Clear search" : "Close search"}
            onClick={() => (searchQuery ? setSearchQuery("") : closeSearch())}
            className="press absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-muted"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Total */}
      <div className="px-1">
        <div className="text-xs font-bold uppercase tracking-wider text-subtle">
          {filterActive ? "Filtered total" : "Household total"} · {displayFrequency}
        </div>
        <div className="mt-1 text-3xl font-bold text-primary-ink tracking-tight">{moneyFmt(totals.total)}</div>
        <p className="mt-1 text-xs text-muted font-body">
          Bills {moneyFmt(totals.bills)} · Expenses {moneyFmt(totals.expenses)}
          {!filterActive && <> · Goals {moneyFmt(totals.goals)}</>}
        </p>
        {filterActive && (
          <p className="mt-0.5 text-[11px] text-muted font-body">
            {totals.listedCount} of {totals.totalCount} items
          </p>
        )}
        {notCountedCount > 0 && (
          <p className="text-[11px] text-muted font-body mt-0.5">
            {notCountedCount} paused or finished, not counted
          </p>
        )}
      </div>

      {/* Two chips in a fixed, wrapping row (never scrolls, never clips) */}
      <div className="flex flex-col gap-2">
        <div role="group" aria-label="Filters" className="flex flex-wrap items-center gap-2">
          <Chip onClick={openFilterCard} aria-haspopup="dialog">
            <span className="relative inline-flex">
              <SlidersHorizontal size={16} aria-hidden="true" />
              {filterChipActive && (
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-primary-ink" aria-hidden="true" />
              )}
            </span>
            Filter
            {filterChipActive && <span className="sr-only"> (filters chosen)</span>}
          </Chip>
          <Chip onClick={() => setIsImpactOpen(true)} aria-haspopup="dialog">
            <Calculator size={16} aria-hidden="true" />
            Check impact
          </Chip>
        </div>
        {showExpensesHiddenNote && (
          <p className="px-1 text-[11px] text-muted font-body">Expenses hidden, they have no due date</p>
        )}
      </div>

      {/* Bills & Expenses Scrollable Container */}
      <div className="space-y-3">
        {!hasItems ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            {bills.length === 0 && expenses.length === 0 ? (
              <>
                <p className="text-muted text-sm">No bills yet.</p>
                <Button onClick={openAdd}>Add your first bill</Button>
              </>
            ) : (
              <>
                <p className="text-muted text-sm">{emptyStateMessage}</p>
                <Button variant="ghost" onClick={clearFilters}>Clear filters</Button>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedItems)
              .sort(([a], [b]) => {
                const idxA = allCategories.indexOf(a);
                const idxB = allCategories.indexOf(b);
                if (idxA !== -1 && idxB !== -1) return idxA - idxB;
                if (idxA !== -1) return -1;
                if (idxB !== -1) return 1;
                return a.localeCompare(b);
              })
              .map(([category, categoryItems]) => (
              <div key={category} className="flex flex-col">
                <h2 className="flex">
                  <button
                    onClick={() => toggleCategory(category)}
                    aria-expanded={!collapsedCategories.includes(category)}
                    className="press-tint flex items-center gap-3 w-full min-h-11 rounded-sm text-left px-1 group"
                  >
                    <span className="font-bold text-[15px] text-foreground shrink-0 group-hover:text-primary-ink transition-colors">
                      {category}
                    </span>
                    <span className="text-[11px] font-semibold text-subtle shrink-0">
                      ({categoryItems.length})
                    </span>
                    <span className="text-[11px] font-semibold text-muted shrink-0 tabular-nums">
                      {moneyFmt(categorySubtotal(categoryItems, displayFrequency, { convert: convertAmount, countsTowardTotals }))}
                    </span>
                    <span
                      className="h-0.5 flex-1 rounded-sm"
                      style={{ background: "linear-gradient(90deg, var(--color-primary), transparent)" }}
                    />
                    {collapsedCategories.includes(category) ? (
                      <ChevronDown className="h-4 w-4 text-subtle group-hover:text-foreground transition-colors shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronUp className="h-4 w-4 text-subtle group-hover:text-foreground transition-colors shrink-0" aria-hidden="true" />
                    )}
                  </button>
                </h2>

                {!collapsedCategories.includes(category) && (
                  <div className="flex flex-col mt-1">
                    {/* Rows fully unmount on collapse (unlike Funds/Goals'
                        grid-rows collapse), so every expand is a genuine
                        first-appearance — a clean, low-risk fit for the
                        same restrained fund-row-in entrance, capped and
                        staggered the same way. */}
                    {categoryItems.map((row, rowIndex) => {
                      const delayMs = Math.min(rowIndex * 30, 150);
                      const rowStyle = { "--row-delay": `${delayMs}ms` } as CSSProperties;
                      return row.kind === "bill" ? (
                        <div key={`bill-${row.item.id}`} className="fund-row-in" style={rowStyle}>
                          {/* Inner wrapper: the add highlight must not override fund-row-in. */}
                          <div
                            id={`bill-${row.item.id}`}
                            className={highlightKey === `bill-${row.item.id}` ? "row-highlight" : undefined}
                          >
                            <BillCard
                              bill={row.item}
                              splits={billSplits.filter(s => s.bill_id === row.item.id)}
                              householdMembers={householdMembers}
                              displayFrequency={displayFrequency}
                              onOpen={(startField) => setOpenSheet({ kind: "bill", id: String(row.item.id), startField })}
                            />
                          </div>
                        </div>
                      ) : (
                        <div key={`expense-${row.item.id}`} className="fund-row-in" style={rowStyle}>
                          <div
                            id={`expense-${row.item.id}`}
                            className={highlightKey === `expense-${row.item.id}` ? "row-highlight" : undefined}
                          >
                            <ExpenseCard
                              expense={row.item}
                              householdMembers={householdMembers}
                              displayFrequency={displayFrequency}
                              onOpen={() => setOpenSheet({ kind: "expense", id: String(row.item.id) })}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <BillDetailSheet
        isOpen={sheetBill !== undefined}
        onClose={closeSheet}
        bill={sheetBill ?? null}
        splits={sheetBill ? billSplits.filter((s) => s.bill_id === sheetBill.id) : []}
        householdMembers={householdMembers}
        startField={openSheet?.kind === "bill" ? openSheet.startField : undefined}
      />

      <ExpenseDetailSheet
        isOpen={sheetExpense !== undefined}
        onClose={closeSheet}
        expense={sheetExpense ?? null}
        householdMembers={householdMembers}
      />

      <Dialog
        open={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        title="Filter"
        placement="bottom"
        footer={
          <div className="flex w-full flex-col gap-2">
            <Button fullWidth onClick={applyDraft}>
              Apply
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" disabled={isDraftDefault(draft) && draftFrequency === "weekly"}
                onClick={() => {
                  setDraft(DEFAULT_DRAFT);
                  setDraftFrequency("weekly");
                }}
              >
                Reset
              </Button>
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => {
                  setIsFilterOpen(false);
                  setIsEditCategoryOrderOpen(true);
                }}
              >
                Edit order
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-subtle">Frequency</div>
            <div role="group" aria-label="Show amounts as" className="flex flex-wrap gap-2">
              {FREQUENCY_OPTIONS.map((o) => (
                <Chip key={o.value} selected={draftFrequency === o.value} onClick={() => setDraftFrequency(o.value)}>
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-subtle">Type</div>
            <div role="group" aria-label="Type" className="flex flex-wrap gap-2">
              {TYPE_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  selected={draft.type === o.value}
                  onClick={() => setDraft((d) => normaliseDraft({ ...d, type: o.value }))}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-subtle">Due</div>
            <div role="group" aria-label="Due" className="flex flex-wrap gap-2">
              {DUE_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  selected={draft.due === o.value}
                  disabled={isDueDateDisabled}
                  onClick={() => setDraft((d) => ({ ...d, due: o.value }))}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
            {isDueDateDisabled && (
              <p className="mt-2 text-[11px] text-muted font-body">Expenses have no due date</p>
            )}
          </div>
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider text-subtle">Category</div>
            <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
              {["All", ...allCategories].map((c) => (
                <Chip key={c} selected={draft.category === c} onClick={() => setDraft((d) => ({ ...d, category: c }))}>
                  {c}
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </Dialog>

      <ImpactCalculator
        open={isImpactOpen}
        onClose={() => setIsImpactOpen(false)}
        frequency={displayFrequency}
        currentTotal={householdTotal}
        onTurnIntoBill={(prefill) => {
          setAddPrefill(prefill);
          setIsAddOpen(true);
        }}
      />

      <AddFlow
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdded={handleAdded}
        prefill={addPrefill}
      />

      <EditCategoryOrderModal
        isOpen={isEditCategoryOrderOpen}
        onClose={() => setIsEditCategoryOrderOpen(false)}
        categories={allCategories}
        onSave={async (newOrder) => {
          if (!session?.user?.id) return false;
          await saveCategoryOrder(session.user.id, "bill_category_order", newOrder);
          setCategoryOrder(newOrder);
        }}
      />
    </div>
  );
}
