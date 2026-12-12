import type { EventCategory } from "../services/event.service";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function formatPrice(price: string): string {
  const amount = Number(price);

  if (amount === 0) {
    return "Free";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  }).format(amount);
}

/** Formats a UTC timestamp in the viewer's local time zone. */
export function formatEventDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatCategory(category: EventCategory): string {
  return category.charAt(0) + category.slice(1).toLowerCase();
}

/**
 * Multiplies a decimal price string by a whole quantity, in paise so that
 * floating-point error cannot change the amount. Returns a decimal string.
 */
export function multiplyPrice(price: string, quantity: number): string {
  const paise = Math.round(Number(price) * 100) * quantity;

  return String(paise / 100);
}
