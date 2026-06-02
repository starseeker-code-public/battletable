import { useEffect, useId, useRef, type ReactNode } from "react";

const BODY_REF_ATTR = "data-dialog-body";

interface Props {
  open: boolean;
  onClose: () => void;
  /** Visible title; used as the accessible name via aria-labelledby. */
  title: string;
  /** Right-side adornment shown next to the close button (status badges, tabs). */
  headerEnd?: ReactNode;
  /** Tailwind size class applied to the dialog panel. */
  widthClassName?: string;
  /** When true (default) clicking the backdrop closes the dialog. */
  closeOnBackdrop?: boolean;
  children: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Shared accessible dialog shell used by every BattleTable modal.
 *
 * Provides:
 *   - aria-modal + aria-labelledby for screen readers
 *   - focus trap (Tab and Shift+Tab loop inside the dialog)
 *   - Escape key closes the dialog
 *   - Auto-focus the first focusable element on open
 *   - Returns focus to whatever was focused before open, on close
 *   - Backdrop click closes (opt-out via closeOnBackdrop=false)
 *
 * Callers are responsible for the body content; the shell renders the header
 * (title + close button) and the backdrop.
 */
export const Dialog = ({
  open,
  onClose,
  title,
  headerEnd,
  widthClassName = "w-[520px]",
  closeOnBackdrop = true,
  children,
}: Props) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Capture the trigger element so we can restore focus on close.
  useEffect(() => {
    if (open) {
      previouslyFocused.current = document.activeElement as HTMLElement | null;
    }
    return () => {
      if (open && previouslyFocused.current) {
        try {
          previouslyFocused.current.focus();
        } catch {
          // Element may have unmounted; ignore.
        }
      }
    };
  }, [open]);

  // Focus the first focusable element when the dialog opens. Prefer body
  // content over the header close button — opening a Save dialog should put
  // the user's cursor in the name field, not on Close.
  useEffect(() => {
    if (!open) return;
    const id = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const body = panel.querySelector<HTMLElement>(`[${BODY_REF_ATTR}]`);
      const inBody = body?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      const fallback = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (inBody ?? fallback ?? panel).focus();
    }, 0);
    return () => window.clearTimeout(id);
  }, [open]);

  // Escape to close + focus trap.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (e.shiftKey && current === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={(e) => {
        if (!closeOnBackdrop) return;
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={[
          "flex max-h-[85vh] flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-xl outline-none",
          widthClassName,
        ].join(" ")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
          <h2 id={titleId} className="text-sm font-semibold text-slate-100">
            {title}
          </h2>
          <div className="flex items-center gap-2">
            {headerEnd}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="text-slate-400 hover:text-slate-200"
            >
              ✕
            </button>
          </div>
        </div>
        <div {...{ [BODY_REF_ATTR]: "" }} className="flex min-h-0 flex-1 flex-col">
          {children}
        </div>
      </div>
    </div>
  );
};
