// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import App from "./App";

describe("SafeSwarm SAR Dashboard", () => {
  it("renders the SafeSwarm SAR title and demo scenarios", () => {
    render(<App />);
    expect(screen.getByText(/SafeSwarm SAR/i)).toBeInTheDocument();
    expect(screen.getByText(/River Flood/i)).toBeInTheDocument();
    expect(screen.getByText(/Cyclone/i)).toBeInTheDocument()
  it("displays triage priority levels", () => {
    render(<App />);
    expect(screen.getByText(/P0/i)).toBeInTheDocument();
    expect(screen.getByText(/P1/i)).toBeInTheDocument();
    expect(screen.getByText(/P2/i)).toBeInTheDocument();
  });
});