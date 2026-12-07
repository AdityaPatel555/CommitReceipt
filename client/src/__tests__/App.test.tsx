import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../App";

describe("App routing smoke test", () => {
  it("renders HomePage on /", () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect(
      screen.getByRole("heading", { name: /print your github suffering/i })
    ).toBeInTheDocument();
  });

  it("renders LabsPage on /labs", () => {
    window.history.pushState({}, "", "/labs");
    render(<App />);
    expect(screen.getByRole("heading", { name: /labs/i })).toBeInTheDocument();
  });
});
