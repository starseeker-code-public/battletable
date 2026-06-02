import { NavLink, Outlet } from "react-router-dom";
import { PwaStatus } from "./PwaStatus";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-md text-sm transition-colors ${
    isActive
      ? "bg-slate-700 text-slate-100"
      : "text-slate-300 hover:bg-slate-800 hover:text-slate-100"
  }`;

export const AppLayout = () => {
  return (
    <div className="flex h-full flex-col bg-slate-950">
      <header className="flex items-center gap-4 border-b border-slate-800 bg-slate-900 px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 rounded-sm bg-amber-500" aria-hidden />
          <span className="text-sm font-semibold tracking-wide text-slate-100">
            BattleTable
          </span>
          <span className="rounded-sm bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
            Phase 1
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
      </header>
      <main className="flex min-h-0 flex-1">
        <Outlet />
      </main>
      <PwaStatus />
    </div>
  );
};
