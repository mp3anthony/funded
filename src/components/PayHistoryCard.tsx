"use client";

import React, { useState } from "react";
import { Trash2, Calendar, FileText, NotebookPen, Sparkles, Check } from "lucide-react";
import { useApp, type PayHistory } from "@/context/AppContext";
import IconCircle from "@/components/ui/IconCircle";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import SeriesMark from "@/components/SeriesMark";
import type { SeriesShape } from "@/lib/payChart";

interface PayHistoryCardProps {
  history: PayHistory;
  onConfirmPending?: (history: PayHistory) => void;
  /** Opens the Pay note pop-up for this row (one pop-up for the whole list, F12 #476). */
  onOpenNote?: (history: PayHistory) => void;
  hideMemberInfo?: boolean;
  /** The member's line colour and point shape on the history chart (R22): a mark before their name. */
  mark?: { colour: string; shape: SeriesShape };
}

export default function PayHistoryCard({ history, onConfirmPending, onOpenNote, hideMemberInfo, mark }: PayHistoryCardProps) {
  const { householdMembers, deletePayHistory, funds, contributionRules } = useApp();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const isPending = history.status === "pending";
  const isBonus = history.is_bonus === true;
  const hasNote = Boolean(history.notes && history.notes.trim() !== "");

  // Find member name
  const member = householdMembers.find((m) => String(m.id) === String(history.member_id));
  const memberName = member ? member.name : "Unknown Member";

  // Find rule allocation details
  const rule = history.rule_id
    ? contributionRules.find((r) => String(r.id) === String(history.rule_id))
    : null;

  let allocationTargetName = "contribution";
  let allocationAmount = 0;
  if (rule) {
    if (rule.amount_type === "percentage") {
      const surplus = Number(history.amount) - Number(rule.threshold_amount);
      allocationAmount = surplus > 0 ? surplus * (Number(rule.amount_to_add) / 100) : 0;
    } else {
      allocationAmount = Number(rule.amount_to_add);
    }
    if (rule.action_type === "goal") {
      const goal = funds.find((g) => String(g.id) === String(rule.action_target_id));
      allocationTargetName = goal ? goal.name : "goal";
    }
  }

  // Format date
  let formattedDate = history.pay_date;
  try {
    const d = new Date(history.pay_date + "T00:00:00");
    if (!isNaN(d.getTime())) {
      formattedDate = d.toLocaleDateString("en-US", {
        month: "long",
        day: "2-digit",
        year: "numeric",
      });
    }
  } catch (e) {
    console.error("Failed to format pay date:", history.pay_date);
  }

  // What the row's buttons say aloud, so VoiceOver can tell rows apart.
  const payDay = new Date(history.pay_date + "T00:00:00");
  const day = isNaN(payDay.getTime())
    ? history.pay_date
    : payDay.toLocaleDateString("en-NZ", { day: "numeric", month: "long" });
  const spoken = `${memberName}, ${day}`;

  // Format amount. A Pending pay can have no amount yet (R19, #406).
  const hasAmount = history.amount !== null && history.amount !== undefined;
  const formattedAmount = Number(history.amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const amountLabel = hasAmount ? `$${formattedAmount}` : "Amount needed";
  const amountClass = hasAmount ? "text-primary-ink" : "text-muted";

  const question = isBonus
    ? `Delete this bonus of $${formattedAmount} from ${formattedDate}?`
    : hasAmount
    ? `Delete this payment of $${formattedAmount} logged on ${formattedDate}? The next pay date won't change.`
    : `Delete this pending pay from ${formattedDate}? The next pay date won't change.`;

  const handleConfirm = () => {
    if (onConfirmPending) {
      onConfirmPending(history);
    }
  };

  return (
    <div
      className={`flex items-start justify-between gap-2 py-3 border-t ${
        isPending ? "border-accent/40" : "border-border"
      }`}
    >
      <div className="flex-1 min-w-0 space-y-1.5">
        {/* Top Row: Member & Amount */}
        {!hideMemberInfo ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {mark && <SeriesMark {...mark} />}
              <span className="truncate font-body font-semibold text-[15px] text-foreground">{memberName}</span>
              {isBonus && <BonusTag />}
            </div>
            <span className={`font-bold ${amountClass} text-base whitespace-nowrap`}>
              {amountLabel}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className={`font-bold ${amountClass} text-lg whitespace-nowrap`}>{amountLabel}</span>
            {isBonus && <BonusTag />}
          </div>
        )}

        {/* Date & Status / automation-rule allocation row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-muted uppercase tracking-wider">
            <Calendar size={12} className="shrink-0" />
            <span>{formattedDate}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isPending && (
              <span className="text-[10px] text-accent-ink uppercase font-bold tracking-wider">
                Pending
              </span>
            )}

            {history.rule_id && rule && (
              <span className="flex items-center gap-1 text-[10px] text-primary-ink uppercase font-bold tracking-wider shrink-0">
                <Sparkles size={10} className="shrink-0 text-primary-ink" />
                +${allocationAmount.toFixed(2)} to {allocationTargetName}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="-mr-1 flex shrink-0 items-center">
        {/* The note lives in a pop-up (F12, #476): a filled icon when there is one, a quieter one to add. */}
        <IconCircle
          label={`${hasNote ? "View note" : "Add note"}, ${spoken}`}
          onClick={() => onOpenNote?.(history)}
          className={hasNote ? undefined : "opacity-60"}
        >
          {hasNote ? <FileText size={16} aria-hidden="true" /> : <NotebookPen size={16} aria-hidden="true" />}
        </IconCircle>
        {isPending && (
          <IconCircle label={`Confirm pay, ${spoken}`} onClick={handleConfirm}>
            <Check size={16} aria-hidden="true" />
          </IconCircle>
        )}
        <IconCircle label={`${isBonus ? "Delete bonus" : "Delete pay"}, ${spoken}`} onClick={() => setIsDeleteOpen(true)}>
          <Trash2 size={16} aria-hidden="true" />
        </IconCircle>
      </div>

      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete pay?"
        message={question}
        confirmLabel={isBonus ? "Delete bonus" : "Delete pay"}
        busyLabel="Deleting…"
        successToast="Pay deleted"
        errorMessage="Couldn't delete that pay. Try again."
        onConfirm={() => deletePayHistory(history.id)}
        onCancel={() => setIsDeleteOpen(false)}
      />
    </div>
  );
}

/** Small tag on a bonus payment row (F13, #477). */
function BonusTag() {
  return (
    <span className="shrink-0 rounded-full border border-primary/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary-ink">
      Bonus
    </span>
  );
}
