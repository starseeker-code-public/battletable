import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BoardsPage } from "../BoardsPage";
import { BattleTableDb, __setDbForTests, putBoard } from "@/lib/boardDb";
import { initSavedBoardsStore, useSavedBoardsStore } from "@/store/savedBoardsStore";
import { useSettingsStore } from "@/store/settingsStore";
import type { SavedBoard } from "@/types/board";

const makeBoard = (id: string, name: string, updatedAt: number): SavedBoard => ({
  id,
  name,
  config: {
    id: `cfg-${id}`,
    name,
    size: "60x44",
    widthIn: 60,
    heightIn: 44,
    pxPerInch: 14,
    gridInches: 6,
    rulesEdition: "10ed",
    createdAt: updatedAt,
    updatedAt,
  },
  tokens: [],
  terrain: [],
  createdAt: updatedAt,
  updatedAt,
});

describe("BoardsPage bulk selection", () => {
  beforeEach(async () => {
    globalThis.indexedDB = new IDBFactory();
    __setDbForTests(new BattleTableDb(`boards-page-${Math.random()}`));
    localStorage.clear();
    useSavedBoardsStore.setState({
      boards: [],
      ready: false,
      error: null,
      migratedCount: 0,
    });
    useSettingsStore.setState({ boardsSortKey: "recent" });
    await putBoard(makeBoard("a", "Alpha", 100));
    await putBoard(makeBoard("b", "Beta", 200));
    await putBoard(makeBoard("c", "Gamma", 300));
    await initSavedBoardsStore();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("the bulk-action bar appears only after the first checkbox is ticked", () => {
    render(
      <MemoryRouter>
        <BoardsPage />
      </MemoryRouter>,
    );
    expect(screen.queryByTestId("boards-bulk-actions")).toBeNull();
    fireEvent.click(screen.getByLabelText("Select Alpha"));
    expect(screen.getByTestId("boards-bulk-actions")).toBeInTheDocument();
    expect(screen.getByTestId("boards-bulk-actions")).toHaveTextContent("1 selected");
  });

  it("Select all visible adds every visible card to the selection", () => {
    render(
      <MemoryRouter>
        <BoardsPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText("Select Alpha"));
    fireEvent.click(screen.getByRole("button", { name: "Select all visible" }));
    expect(screen.getByTestId("boards-bulk-actions")).toHaveTextContent("3 selected");
  });

  it("Clear empties the selection", () => {
    render(
      <MemoryRouter>
        <BoardsPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText("Select Alpha"));
    fireEvent.click(screen.getByLabelText("Select Beta"));
    expect(screen.getByTestId("boards-bulk-actions")).toHaveTextContent("2 selected");
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.queryByTestId("boards-bulk-actions")).toBeNull();
  });

  it("Delete N prompts and removes every selected board", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(
      <MemoryRouter>
        <BoardsPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText("Select Alpha"));
    fireEvent.click(screen.getByLabelText("Select Beta"));
    fireEvent.click(screen.getByRole("button", { name: "Delete 2" }));
    expect(confirmSpy).toHaveBeenCalledWith("Delete 2 boards?");
    // Wait for the async deletes to flush.
    await new Promise((r) => setTimeout(r, 50));
    expect(useSavedBoardsStore.getState().boards.map((b) => b.id)).toEqual(["c"]);
    confirmSpy.mockRestore();
  });

  it("Cancelling the confirm does NOT delete and preserves selection", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <MemoryRouter>
        <BoardsPage />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByLabelText("Select Alpha"));
    fireEvent.click(screen.getByRole("button", { name: "Delete 1" }));
    await new Promise((r) => setTimeout(r, 20));
    expect(useSavedBoardsStore.getState().boards).toHaveLength(3);
    expect(screen.getByTestId("boards-bulk-actions")).toHaveTextContent("1 selected");
    confirmSpy.mockRestore();
  });
});
