import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import CardSkeletonGrid from "./card-skeleton-grid";

describe("CardSkeletonGrid", () => {
  it("announces the loading label as a status", () => {
    render(<CardSkeletonGrid label="Loading things..." />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading things...");
  });

  it("shows placeholder cards that assistive technology skips", () => {
    render(<CardSkeletonGrid label="Loading things..." count={4} />);

    const cards = screen.getAllByTestId("skeleton-card");

    expect(cards).toHaveLength(4);
    expect(cards[0].closest("[aria-hidden='true']")).not.toBeNull();
  });
});
