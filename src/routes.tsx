import { lazy, Suspense, type ComponentType } from "react";
import { createHashRouter, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { BoardPage } from "@/pages/BoardPage";
import { RouteFallback } from "@/components/RouteFallback";

const BoardsPage = lazy(() =>
  import("@/pages/BoardsPage").then((m) => ({ default: m.BoardsPage })),
);
const SettingsPage = lazy(() =>
  import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);

const lazyRoute = (Component: ComponentType) => (
  <Suspense fallback={<RouteFallback />}>
    <Component />
  </Suspense>
);

export const router = createHashRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/board" replace /> },
      { path: "board", element: <BoardPage /> },
      { path: "boards", element: lazyRoute(BoardsPage) },
      { path: "settings", element: lazyRoute(SettingsPage) },
    ],
  },
]);
