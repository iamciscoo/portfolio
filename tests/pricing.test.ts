import { describe, expect, it } from "vitest";
import {
  formatPrice,
  formatPackagePrice,
  formatUsdPrice,
  formatUpdateRange,
  whatsappMonthlyUsd,
  pricingPackages,
} from "@/content/pricing";

describe("pricing estimates", () => {
  it("preserves the owner's four TZS build prices", () => {
    expect(pricingPackages.map(({ tzs }) => tzs)).toEqual([
      550000, 750000, 1000000, 1600000,
    ]);
    expect(formatPrice(550000, "sw")).toMatch(/TZS\s*550,000/);
  });

  it("converts the same base price and monthly budget for each locale", () => {
    expect(formatPrice(550000, "en")).toMatch(/\$208/);
    expect(formatPrice(550000, "ru")).toMatch(/16,800\s*₽/);
    expect(formatPrice(550000, "fr")).toMatch(/\$208/);
    expect(formatPrice(550000, "es")).toMatch(/\$208/);
    expect(formatUsdPrice(20, "sw")).toMatch(/TZS\s*53,000/);
    expect(formatUsdPrice(20, "en")).toMatch(/\$20/);
    expect(formatUsdPrice(20, "ru")).toMatch(/1,600\s*₽/);
  });

  it("rounds USD package estimates to the nearest hundred", () => {
    expect(
      pricingPackages.map(({ tzs }) => formatPackagePrice(tzs, "en")),
    ).toEqual(["$200", "$300", "$400", "$600"]);
    expect(formatPackagePrice(550000, "fr")).toBe("$200");
    expect(formatPackagePrice(550000, "es")).toBe("$200");
    expect(formatPackagePrice(550000, "sw")).toEqual(formatPrice(550000, "sw"));
    expect(formatPrice(25000, "en")).toMatch(/\$9/);
    expect(formatUsdPrice(20, "en")).toMatch(/\$20/);
  });

  it("rounds ruble package estimates to thousands and groups digits with commas", () => {
    expect(
      pricingPackages.map(({ tzs }) => formatPackagePrice(tzs, "ru")),
    ).toEqual([
      "17,000\u00a0₽",
      "23,000\u00a0₽",
      "30,000\u00a0₽",
      "49,000\u00a0₽",
    ]);
    expect(formatPrice(1499, "sw")).toBe("TZS 1,000");
    expect(formatPrice(1500, "sw")).toBe("TZS 2,000");
    expect(formatUpdateRange("ru")).toBe("800\u00a0₽ – 6,100\u00a0₽");
    expect(formatUsdPrice(whatsappMonthlyUsd, "ru")).toBe("1,200\u00a0₽");
  });

  it("quotes updates at USD 10–80 and the WhatsApp add-on at USD 15/month", () => {
    for (const locale of ["en", "fr", "es"] as const) {
      expect(formatUpdateRange(locale)).toMatch(/10/);
      expect(formatUpdateRange(locale)).toMatch(/80/);
      expect(formatUpdateRange(locale)).toContain("$");
    }
    expect(formatUpdateRange("sw")).toMatch(/25,000.*200,000/);
    expect(formatUsdPrice(whatsappMonthlyUsd, "en")).toMatch(/\$15/);
    expect(formatUsdPrice(whatsappMonthlyUsd, "sw")).toMatch(/TZS\s*40,000/);
  });
});
