import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Dialog } from "../Dialog";

describe("Dialog shell", () => {
  it("renders nothing when closed", () => {
    render(
      <Dialog open={false} onClose={() => {}} title="Hidden">
        <p>body</p>
      </Dialog>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("body")).toBeNull();
  });

  it("renders an aria-labelled dialog when open", () => {
    render(
      <Dialog open onClose={() => {}} title="Visible">
        <p>body</p>
      </Dialog>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    // aria-labelledby points at the heading
    const labelId = dialog.getAttribute("aria-labelledby");
    expect(labelId).toBeTruthy();
    expect(document.getElementById(labelId!)).toHaveTextContent("Visible");
    expect(screen.getByText("body")).toBeInTheDocument();
  });

  it("Escape key calls onClose", async () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Esc">
        <input aria-label="field" />
      </Dialog>,
    );
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("clicking the backdrop closes by default", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Backdrop">
        <p>body</p>
      </Dialog>,
    );
    const backdrop = screen.getByRole("dialog");
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closeOnBackdrop=false suppresses the backdrop close", () => {
    const onClose = vi.fn();
    render(
      <Dialog open onClose={onClose} title="Sticky" closeOnBackdrop={false}>
        <p>body</p>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole("dialog"));
    expect(onClose).not.toHaveBeenCalled();
  });

  it("the close button has an accessible label", () => {
    render(
      <Dialog open onClose={() => {}} title="Has close">
        <p>body</p>
      </Dialog>,
    );
    expect(screen.getByRole("button", { name: /close dialog/i })).toBeInTheDocument();
  });

  it("renders headerEnd content next to the close button", () => {
    render(
      <Dialog
        open
        onClose={() => {}}
        title="Has badge"
        headerEnd={<span>STATUS</span>}
      >
        <p>body</p>
      </Dialog>,
    );
    expect(screen.getByText("STATUS")).toBeInTheDocument();
  });

  it("auto-focuses the first focusable element on open", async () => {
    render(
      <Dialog open onClose={() => {}} title="Focus me">
        <input aria-label="first" />
        <input aria-label="second" />
      </Dialog>,
    );
    // setTimeout(0) inside the effect — wait a tick
    await new Promise((r) => setTimeout(r, 5));
    expect(document.activeElement).toBe(screen.getByLabelText("first"));
  });

  it("traps focus on Tab from the last element", async () => {
    render(
      <Dialog open onClose={() => {}} title="Trap">
        <input aria-label="a" />
        <input aria-label="b" />
      </Dialog>,
    );
    await new Promise((r) => setTimeout(r, 5));
    // Focus the close button (last focusable), then Tab should wrap to first
    const closeBtn = screen.getByRole("button", { name: /close dialog/i });
    closeBtn.focus();
    expect(document.activeElement).toBe(closeBtn);
    await userEvent.tab();
    expect(document.activeElement).toBe(screen.getByLabelText("a"));
  });
});
