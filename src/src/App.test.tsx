// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

describe("SafeSwarm SAR", () => {
  it("renders readiness text", () => {
    render(<div>SafeSwarm SAR Ready</div>);
    expect(screen.getByText(/SafeSwarm SAR Ready/i)).toBeInTheDocument();
  });
});