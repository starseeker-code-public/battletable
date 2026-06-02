import { Suspense, lazy, useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { PwaStatus } from "./PwaStatus";
import { useSettingsStore } from "@/store/settingsStore";

const OnboardingDialog = lazy(() =>
  import("./OnboardingDialog").then((m) => ({ default: m.OnboardingDialog })),
);

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-md text-sm transition-colors ${
    isActive
      ? "bg-slate-700 text-slate-100"
      : "text-slate-300 hover:bg-slate-800 hover:text-slate-100"
  }`;

export const AppLayout = () => {
  const onboardingDismissed = useSettingsStore((s) => s.onboardingDismissed);
  const setOnboardingDismissed = useSettingsStore((s) => s.setOnboardingDismissed);
  const [open, setOpen] = useState(false);

  // First-launch: auto-open the onboarding overlay until the user dismisses it.
  useEffect(() => {
    if (!onboardingDismissed) setOpen(true);
  }, [onboardingDismissed]);

  const handleClose = () => {
    setOpen(false);
    if (!onboardingDismissed) setOnboardingDismissed(true);
  };

  return (
    <div className="flex h-full flex-col bg-slate-950">
      <header className="flex items-center gap-4 border-b border-slate-800 bg-slate-900 px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-sm bg-amber-500" aria-hidden />
          <span className="text-sm font-semibold tracking-wide text-slate-100">
            BattleTable
          </span>
        </div>
        <nav className="flex items-center gap-1">
          <NavLink to="/board" className={linkClass}>
            Board
          </NavLink>
          <NavLink to="/boards" className={linkClass}>
            Saved
          </NavLink>
          <NavLink to="/settings" className={linkClass}>
            Settings
          </NavLink>
        </nav>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Show onboarding help"
          title="Help (tools + shortcuts)"
          className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-sm text-slate-300 hover:bg-slate-700"
        >
          ?
        </button>
      </header>
      <main className="flex min-h-0 flex-1">
        <Outlet />
      </main>
      <PwaStatus />
      <Suspense fallback={null}>
        {open ? <OnboardingDialog open={open} onClose={handleClose} /> : null}
      </Suspense>
    </div>
  );
};
