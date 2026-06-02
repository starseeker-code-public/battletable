import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { BoardCard } from "../BoardCard";
import type { SavedBoard } from "@/types/board";

const sample = (overrides: Partial<SavedBoard> = {}): SavedBoard => ({
  id: "sample-id",
  name: "Hellblastered Hills",
  config: {
    id: "cfg",
    name: "Hellblastered Hills",
    size: "60x44",
    widthIn: 60,
    heightIn: 44,
    pxPerInch: 14,
    gridInches: 6,
    rulesEdition: "10ed",
    createdAt: 0,
    updatedAt: 0,
  },
  tokens: [],
  terrain: [],
  createdAt: 0,
  updatedAt: 0,
  ...overrides,
});

const renderCard = (props: {
  onRename?: (n: string) => void;
  onOpen?: () => void;
  onDelete?: () => void;
  board?: SavedBoard;
}) =>
  render(
    <MemoryRouter>
      <ul>
        <BoardCard
          board={props.board ?? sample()}
          onOpen={props.onOpen ?? (() => {})}
          onDelete={props.onDelete ?? (() => {})}
          onRename={props.onRename ?? (() => {})}
        />
      </ul>
    </MemoryRouter>,
  );

describe("BoardCard rename", () => {
  it("renders the board name as a clickable label by default", () => {
    renderCard({});
    const card = screen.getByTestId("board-card");
    expect(within(card).getByRole("button", { name: /Rename Hellblastered Hills/ })).toBeInTheDocument();
  });

  it("clicking the name swaps to an input pre-filled with the current name", () => {
    renderCard({});
    fireEvent.click(screen.getByRole("button", { name: /Rename Hellblastered Hills/ }));
    const input = screen.getByLabelText(/Rename Hellblastered Hills/) as HTMLInputElement;
    expect(input.value).toBe("Hellblastered Hills");
  });

  it("Enter commits the trimmed name via onRename", async () => {
    const onRename = vi.fn();
    renderCard({ onRename });
    fireEvent.click(screen.getByRole("button", { name: /Rename/ }));
    const input = screen.getByLabelText(/Rename/);
    await userEvent.clear(input);
    await userEvent.type(input, "  Sector Mechanicus  ");
    await userEvent.keyboard("{Enter}");
    expect(onRename).toHaveBeenCalledWith("Sector Mechanicus");
  });

  it("Escape cancels without calling onRename", async () => {
    const onRename = vi.fn();
    renderCard({ onRename });
    fireEvent.click(screen.getByRole("button", { name: /Rename/ }));
    const input = screen.getByLabelText(/Rename/);
    await userEvent.clear(input);
    await userEvent.type(input, "something else");
    await userEvent.keyboard("{Escape}");
    expect(onRename).not.toHaveBeenCalled();
  });

  it("Blur commits the new name", async () => {
    const onRename = vi.fn();
    renderCard({ onRename });
    fireEvent.click(screen.getByRole("button", { name: /Rename/ }));
    const input = screen.getByLabelText(/Rename/);
    await userEvent.clear(input);
    await userEvent.type(input, "Crucible");
    fireEvent.blur(input);
    expect(onRename).toHaveBeenCalledWith("Crucible");
  });

  it("Skipping rename (no change or whitespace-only) does not fire onRename", async () => {
    const onRename = vi.fn();
    renderCard({ onRename });
    fireEvent.click(screen.getByRole("button", { name: /Rename/ }));
    const input = screen.getByLabelText(/Rename/);
    await userEvent.clear(input);
    await userEvent.type(input, "   ");
    await userEvent.keyboard("{Enter}");
    expect(onRename).not.toHaveBeenCalled();
  });

  it("Open and Delete callbacks fire", () => {
    const onOpen = vi.fn();
    const onDelete = vi.fn();
    renderCard({ onOpen, onDelete });
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });
});
