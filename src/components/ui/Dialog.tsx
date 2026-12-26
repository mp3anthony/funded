"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { trapTarget } from "@/lib/dialogFocus";
import { buttonClasses } from "./Button";
import CloseCircle from "./CloseCircle";

/* ─────────────────────────────────────────────────────────────
   Dialog — the single "1d" popup template every modal/sheet uses.

   One shell (editorial turn-3 spec): 28px-radius card (`rounded-sheet`) with a
   lime gradient top-edge, header (title + X, hairline under), scrollable
   body, optional footer (hairline over). Destructive flows only swap the
   solid button colour.

   R05 (#392) props: `placement` ("center" default; "bottom" floats at the
   bottom with a gap and four round corners; "confirm" is a small centred
   card); `busy` (close X, Escape and backdrop tap do nothing while saving);
   `error` (red line above the footer buttons, or at the end of the body when
   there is no footer); `header` (replaces the title row; a node, or a
   function that receives the title id for aria-labelledby); `role`.
   The footer stays the card's LAST child (mobile CSS targets
   `> div:last-child`). Prefer the shells built on this: ConfirmDialog,
   SingleCard, DetailSheet.

   Two behaviours this MUST preserve to fit the existing app:
   • The backdrop carries the `modal-backdrop` class — AppShell's
     MutationObserver toggles body scroll-lock on its presence, and
     globals.css applies the mobile centered-card treatment to it.
   • Keyboard focus: Tab stays inside the top pop-up, the card takes focus
     unless something inside already has it, and focus returns to the opener
     on close. The focusing is a layout effect on purpose: it runs inside a
     caller's flushSync, before the caller focuses its input, so the iOS
     keyboard still opens.
   • It portals to document.body — a nested position:fixed inside the
     AppShell overflow-hidden wrapper is reclassified to absolute on iOS
     WebKit (see SPEC.md Part A, Layout: fixed-position/overflow, and the pre-existing household
     modals that already portal for this reason).

   The card's height cap is `max-h-full`, NOT a dvh value. The backdrop is
   full-screen but pads itself down to the keyboard-free area (see the
   .modal-backdrop comment in globals.css), so 100% of its content box IS
   the visible area. dvh tracks the layout viewport, which iOS does not
   shrink for the keyboard, so a dvh cap let tall forms spill out top and
   bottom with the body below never scrolling.

   The lime top-edge is an inner clipped bar (not a CSS border-top): the
   mobile globals.css rule forces `border: 1px … !important` on the card,
   which would otherwise overwrite a real border-top. An inner bar lives
   inside the card's overflow-hidden and survives that override.
   ───────────────────────────────────────────────────────────── */

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** Optional icon shown before the title (lucide element). */
  icon?: React.ReactNode;
  /** Body content. */
  children: React.ReactNode;
  /** Optional non-scrolling region between the header and the scrollable body; the consumer styles its own content (no border/padding baked in). */
  subheader?: React.ReactNode;
  /** Footer content — pass DialogButton(s); wrapped in the standard bar. */
  footer?: React.ReactNode;
  /** Panel max width. Defaults to max-w-md (matches app + globals.css cap). */
  maxWidthClass?: string;
  /** Hide the header close button (rare). */
  hideClose?: boolean;
  /** Where the card sits on mobile. Defaults to "center". */
  placement?: "center" | "bottom" | "confirm";
  /** Saving lock: close X, Escape and backdrop tap do nothing while true. */
  busy?: boolean;
  /** Inline error line (red), above the footer buttons or at the end of the body without a footer. */
  error?: React.ReactNode;
  /** Replaces the default title row. A function receives the title id for aria-labelledby. */
  header?: React.ReactNode | ((titleId: string) => React.ReactNode);
  /** Use "alertdialog" for confirmations. */
  role?: "dialog" | "alertdialog";
}

/** What had focus when the pop-up opened, and whether it showed the focus ring. */
interface Opener {
  el: HTMLElement;
  ring: boolean;
}

function readOpener(): Opener | null {
  if (typeof document === "undefined") return null;
  const el = document.activeElement;
  if (!(el instanceof HTMLElement)) return null;
  return { el, ring: el.matches(":focus-visible") };
}

/**
 * Hands focus back on close, unless something else (a new pop-up, a caller's
 * input) has taken it. It decides after the commit, when everything closing
 * with this pop-up has left the page, such as a confirm box and the sheet under
 * it. A card still on the page is not closing (dev Strict Mode re-runs effects).
 */
function restoreFocus(card: HTMLElement, opener: Opener | null) {
  if (!opener) return;
  queueMicrotask(() => {
    const { el, ring } = opener;
    if (card.isConnected || !el.isConnected || el === document.body) return;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    // Opened by a tap: focus goes back without drawing the ring.
    if (!ring) {
      el.setAttribute("data-quiet-focus", "");
      el.addEventListener("blur", () => el.removeAttribute("data-quiet-focus"), { once: true });
    }
    el.focus({ preventScroll: true });
  });
}

const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";

function tabbableItems(card: HTMLElement): HTMLElement[] {
  return Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(":disabled") &&
      !el.closest("[inert]") &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== "hidden"
  );
}

export default function Dialog({
  open,
  onClose,
  title,
  icon,
  children,
  subheader,
  footer,
  maxWidthClass = "max-w-md",
  hideClose = false,
  placement = "center",
  busy = false,
  error,
  header,
  role = "dialog",
}: DialogProps) {
  const titleId = useId();
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Read in render, before any autofocus inside the card moves focus.
  const [opener, setOpener] = useState<Opener | null>(() => (open ? readOpener() : null));
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setOpener(readOpener());
  }

  // `opener` only changes together with `open`.
  useLayoutEffect(() => {
    if (!open) return;
    const card = cardRef.current;
    if (!card) return;
    if (!card.contains(document.activeElement)) card.focus({ preventScroll: true });
    return () => restoreFocus(card, opener);
  }, [open, opener]);

  // Keep Tab inside the top pop-up.
  useEffect(() => {
    if (!open) return;
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const card = cardRef.current;
      const backdrops = document.querySelectorAll(".modal-backdrop");
      if (!card || backdrops[backdrops.length - 1] !== backdropRef.current) return;
      const items = tabbableItems(card);
      if (items.length === 0) {
        e.preventDefault();
        card.focus({ preventScroll: true });
        return;
      }
      const active = document.activeElement;
      const index = items.indexOf(active as HTMLElement);
      // On an untabbable element inside the card (a step card): the browser
      // moves on from there, as long as an item lies that way.
      if (index === -1 && active && active !== card && card.contains(active)) {
        const side = e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
        if (items.some((item) => active.compareDocumentPosition(item) & side)) return;
      }
      const target = trapTarget(items.length, index, e.shiftKey);
      if (target === null) return;
      e.preventDefault();
      items[target].focus();
    };
    window.addEventListener("keydown", onTab);
    return () => window.removeEventListener("keydown", onTab);
  }, [open]);

  // Close on Escape (ignored while busy).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, busy]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={backdropRef}
      className={cn(
        "fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4 dialog-backdrop-animate",
        placement === "bottom" && "modal-backdrop--bottom",
        placement === "confirm" && "modal-backdrop--confirm"
      )}
      onClick={busy ? undefined : onClose}
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
    >
      {/* Dim + blur layer, split from the opacity-animated wrapper above.
          Safari doesn't animate `backdrop-filter` smoothly when opacity is
          transitioning on the SAME element — it composites the blur once
          the animation settles instead of fading it in, which read as "no
          entrance animation" on-device (#99 regression). Keeping the static
          dim/blur here and letting the wrapper's opacity carry the fade
          works around it: this div's own opacity never changes, so its
          backdrop-filter always composites normally, and it still visually
          fades in/out as part of the ancestor's animated opacity. */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" aria-hidden="true" />
      <div
        ref={cardRef}
        tabIndex={-1}
        className={cn(
          "relative bg-surface border border-border-strong rounded-sheet w-full max-h-full flex flex-col shadow-2xl overflow-hidden",
          placement === "bottom" ? "sheet-card-animate" : "dialog-card-animate",
          maxWidthClass
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Lime gradient top-edge (inner bar — see file header note) */}
        <div
          className="absolute inset-x-0 top-0 h-[2px] pointer-events-none z-10"
          style={{
            background:
              "linear-gradient(90deg, var(--color-primary), transparent)",
          }}
        />

        {/* Header */}
        {header !== undefined ? (
          typeof header === "function" ? header(titleId) : header
        ) : (
          <div className="flex items-center justify-between p-5 border-b border-border shrink-0">
            <h3
              id={titleId}
              className="text-[17px] font-bold text-foreground flex items-center gap-2 min-w-0"
            >
              {icon}
              <span className="truncate">{title}</span>
            </h3>
            {!hideClose && (
              <CloseCircle
                onClick={onClose}
                disabled={busy}
                className="-mr-2 -my-1"
              />
            )}
          </div>
        )}

        {/* Subheader — non-scrolling region (consumer styles content) */}
        {subheader && <div className="shrink-0">{subheader}</div>}

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-5">
          {children}
          {error && !footer && (
            <p role="alert" className="mt-3 text-sm text-destructive-ink">
              {error}
            </p>
          )}
        </div>

        {/* Footer (keep it the card's last child) */}
        {footer && (
          <div
            className={cn(
              "p-5 border-t border-border shrink-0",
              error ? "flex flex-col gap-3" : "flex items-center gap-3"
            )}
          >
            {error ? (
              <>
                <p role="alert" className="text-sm text-destructive-ink">
                  {error}
                </p>
                <div className="flex items-center gap-3">{footer}</div>
              </>
            ) : (
              footer
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/* ── Footer button — ghost / primary / destructive ──────────────
   Ghost is the left cancel; the solid (primary or destructive) sits on
   the right. This is the only part of the shell that varies per dialog. */

type DialogButtonVariant = "ghost" | "primary" | "destructive";

interface DialogButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: DialogButtonVariant;
}

export function DialogButton({
  variant = "ghost",
  className,
  children,
  ...props
}: DialogButtonProps) {
  return (
    <button
      className={cn(buttonClasses({ variant }), "flex-1 px-4", className)}
      {...props}
    >
      {children}
    </button>
  );
}

/* ── DialogSection — label + lime fade-rule ────────────────
   The editorial section header used inside modal bodies. Matches the
   shipped page pattern (bold label + h-0.5 lime→transparent
   rule): a label, an optional count, the fade-rule, and an
   optional trailing node (e.g. an "Add" affordance). */

interface DialogSectionProps {
  label: React.ReactNode;
  /** Optional count shown after the label, e.g. member count. */
  count?: React.ReactNode;
  /** Optional trailing content pinned to the right of the rule. */
  trailing?: React.ReactNode;
  className?: string;
}

export function DialogSection({
  label,
  count,
  trailing,
  className,
}: DialogSectionProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="font-bold text-[15px] text-foreground shrink-0">
        {label}
      </span>
      {count != null && (
        <span className="text-[11px] font-semibold text-subtle shrink-0">
          {count}
        </span>
      )}
      <span
        className="h-0.5 flex-1 rounded-sm"
        style={{
          background:
            "linear-gradient(90deg, var(--color-primary), transparent)",
        }}
      />
      {trailing}
    </div>
  );
}
