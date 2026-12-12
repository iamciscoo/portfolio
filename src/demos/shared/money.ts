import type { Locale } from "@/i18n/routing";
export function shillings(amount: number, locale: Locale) {
  return "TZS " + amount.toLocaleString(locale === "en" ? "en-GB" : locale);
}
