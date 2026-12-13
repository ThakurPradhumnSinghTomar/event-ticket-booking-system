import { render, screen } from "@testing-library/react";
import { CalendarX } from "lucide-react";
import { describe, expect, it } from "vitest";

import EmptyState from "./empty-state";

describe("EmptyState", () => {
  it("announces its message as a status", () => {
    render(<EmptyState icon={CalendarX} message="Nothing here." />);

    expect(screen.getByRole("status")).toHaveTextContent("Nothing here.");
  });

  it("hides its decorative icon from assistive technology", () => {
    const { container } = render(
      <EmptyState icon={CalendarX} message="Nothing here." />,
    );

    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("shows an action under the message", () => {
    render(
      <EmptyState icon={CalendarX} message="Nothing here.">
        <a href="/">Go back</a>
      </EmptyState>,
    );

    expect(screen.getByRole("link", { name: "Go back" })).toBeInTheDocument();
  });
});
