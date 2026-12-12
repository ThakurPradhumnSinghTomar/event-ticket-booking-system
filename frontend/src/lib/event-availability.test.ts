import { describe, expect, it } from "vitest";

import { getBookingBlock, hasStarted } from "./event-availability";
import { makeEvent } from "../test/event-factory";

const NOW = new Date("2027-06-15T12:00:00.000Z").getTime();
const FUTURE = "2027-06-15T13:00:00.000Z";
const PAST = "2027-06-15T11:00:00.000Z";

describe("hasStarted", () => {
  it("is false before the start time", () => {
    expect(hasStarted(FUTURE, NOW)).toBe(false);
  });

  it("is true at and after the start time", () => {
    expect(hasStarted("2027-06-15T12:00:00.000Z", NOW)).toBe(true);
    expect(hasStarted(PAST, NOW)).toBe(true);
  });
});

describe("getBookingBlock", () => {
  it("allows an active, upcoming event with seats", () => {
    expect(getBookingBlock(makeEvent({ startsAt: FUTURE }), NOW)).toBeNull();
  });

  it("blocks a cancelled event", () => {
    const event = makeEvent({ status: "CANCELLED", startsAt: FUTURE });

    expect(getBookingBlock(event, NOW)).toBe("CANCELLED");
  });

  it("blocks an event that has started", () => {
    expect(getBookingBlock(makeEvent({ startsAt: PAST }), NOW)).toBe("STARTED");
  });

  it("blocks a sold-out event", () => {
    const event = makeEvent({ startsAt: FUTURE, seatsAvailable: 0 });

    expect(getBookingBlock(event, NOW)).toBe("SOLD_OUT");
  });

  it("reports the most important reason when several apply", () => {
    const event = makeEvent({
      status: "CANCELLED",
      startsAt: PAST,
      seatsAvailable: 0,
    });

    expect(getBookingBlock(event, NOW)).toBe("CANCELLED");
    expect(
      getBookingBlock({ ...event, status: "ACTIVE" }, NOW),
    ).toBe("STARTED");
  });
});
