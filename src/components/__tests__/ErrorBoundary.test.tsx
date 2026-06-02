import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ErrorBoundary } from "../ErrorBoundary";

const Crash = ({ when }: { when: boolean }) => {
  if (when) throw new Error("kaboom");
  return <div>healthy</div>;
};

describe("ErrorBoundary", () => {
  it("renders children when no error is thrown", () => {
    render(
      <ErrorBoundary>
        <Crash when={false} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("healthy")).toBeInTheDocument();
  });

  it("renders the default fallback when a child throws, with the error message", () => {
    // React logs the error before the boundary catches it; silence it for the test.
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Crash when={true} />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/kaboom/i)).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it("the custom fallback receives the error and a reset callback", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fallback = vi.fn((err: Error, reset: () => void) => (
      <button onClick={reset}>retry — {err.message}</button>
    ));
    render(
      <ErrorBoundary fallback={fallback}>
        <Crash when={true} />
      </ErrorBoundary>,
    );
    expect(fallback).toHaveBeenCalled();
    const [errorArg, resetArg] = fallback.mock.calls[0];
    expect(errorArg).toBeInstanceOf(Error);
    expect(typeof resetArg).toBe("function");
    expect(screen.getByText(/kaboom/)).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  it("reset clears the error and re-renders the children", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    let shouldCrash = true;
    const TogglingChild = () => {
      if (shouldCrash) throw new Error("boom");
      return <div>recovered</div>;
    };
    render(
      <ErrorBoundary>
        <TogglingChild />
      </ErrorBoundary>,
    );
    // Stop crashing, then click Reset
    shouldCrash = false;
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));
    expect(screen.getByText("recovered")).toBeInTheDocument();
    errorSpy.mockRestore();
  });
});
