import { describe, expect, it } from "vitest";

import {
  formatCategory,
  formatEventDate,
  formatPrice,
  multiplyPrice,
} from "./format";

describe("formatPrice", () => {
  it("formats a decimal string as rupees", () => {
    expect(formatPrice("1499.5")).toBe("₹1,499.50");
  });

  it("drops the paise from whole amounts", () => {
    expect(formatPrice("499")).toBe("₹499");
  });

  it("shows zero as Free", () => {
    expect(formatPrice("0")).toBe("Free");
  });
});

describe("formatEventDate", () => {
  it("shows the date and time in the viewer's time zone", () => {
    // 2027-06-15 18:30 local, whatever zone the test runs in.
    const iso = new Date(2027, 5, 15, 18, 30).toISOString();

    const text = formatEventDate(iso);

    expect(text).toMatch(/Tue, 15 June?,? 2027/);
    expect(text).toMatch(/6:30\s?pm/i);
  });
});

describe("formatCategory", () => {
  it("turns the API value into a label", () => {
    expect(formatCategory("THEATRE")).toBe("Theatre");
  });
});

describe("multiplyPrice", () => {
  it.each([
    ["499", 2, "998"],
    ["0", 5, "0"],
    ["499.99", 3, "1499.97"],
    ["0.1", 3, "0.3"],
    ["1250.50", 4, "5002"],
  ])("multiplies %s by %i to give %s", (price, quantity, total) => {
    expect(multiplyPrice(price, quantity)).toBe(total);
  });
});
