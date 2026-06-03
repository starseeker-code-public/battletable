import { registerSW } from "virtual:pwa-register";

export const registerServiceWorker = (): void => {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;

  registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(
        new CustomEvent("tacticum:pwa-ready", { detail: { offlineReady: true } }),
      );
    },
    onNeedRefresh() {
      window.dispatchEvent(new CustomEvent("tacticum:pwa-update"));
    },
  });
};
