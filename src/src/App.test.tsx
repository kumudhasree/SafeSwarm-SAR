// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";

function SmokeCheck() {
  return <div>SafeSwarm SAR Readiness Check</div>;
}

describe("SafeSwarm SAR test suite", () => {
  it("runs vitest and testing-library cleanly", () => {
    render(<SmokeCheck />);
    expect(screen.getByText(/SafeSwarm SAR Readiness Check/i)).toBeInTheDocument();
  });
});