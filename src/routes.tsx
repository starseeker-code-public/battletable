import { createHashRouter, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/AppLayout";
import { BoardPage } from "@/pages/BoardPage";
import { BoardsPage } from "@/pages/BoardsPage";
import { SettingsPage } from "@/pages/SettingsPage";

export const router = createHashRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/board" replace /> },
      { path: "board", element: <BoardPage /> },
      { path: "boards", element: <BoardsPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
