import { useEffect, useState } from "react";

/**
 * Hook that returns true when the user has expressed a preference for
 * reduced motion (OS-level setting → CSS `prefers-reduced-motion: reduce`).
 *
 * SSR-safe: returns `false` until the first effect runs, so the initial
 * paint always matches the server.
 */
export const useReducedMotion = (): boolean => {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mql.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    // Some older browsers only expose addListener / removeListener.
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    }
    mql.addListener(onChange);
    return () => mql.removeListener(onChange);
  }, []);

  return reduced;
};
