import { type ReactNode } from "react";

interface Props {
  active?: boolean;
  onClick: () => void;
  title: string;
  children: ReactNode;
  disabled?: boolean;
}

export const ToolButton = ({ active, onClick, title, children, disabled }: Props) => {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={[
        "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-sm transition-colors",
        active
          ? "bg-amber-500 text-slate-950"
          : "bg-slate-800 text-slate-200 hover:bg-slate-700",
        disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
      ].join(" ")}
    >
      {children}
    </button>
  );
};
