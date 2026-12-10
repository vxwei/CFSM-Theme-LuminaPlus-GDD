import { describe, expect, it } from "vitest";
import { computeTrafficUsed, formatRemainingReset, resolveTrafficReset, resolveTrafficUsage, trafficTypeLabel } from "@/utils/traffic";

describe("computeTrafficUsed", () => {
  it("reduces up/down per type", () => {
    expect(computeTrafficUsed("sum", 30, 70)).toBe(100);
    expect(computeTrafficUsed("up", 30, 70)).toBe(30);
    expect(computeTrafficUsed("down", 30, 70)).toBe(70);
    expect(computeTrafficUsed("max", 30, 70)).toBe(70);
    expect(computeTrafficUsed("min", 30, 70)).toBe(30);
  });

  it("defaults to max for empty/unknown (backend gorm default)", () => {
    expect(computeTrafficUsed("", 30, 70)).toBe(70);
    expect(computeTrafficUsed(undefined, 80, 20)).toBe(80);
    expect(computeTrafficUsed(null, 80, 20)).toBe(80);
    expect(computeTrafficUsed("weird", 80, 20)).toBe(80);
  });

  it("is case- and whitespace-insensitive", () => {
    expect(computeTrafficUsed(" SUM ", 30, 70)).toBe(100);
    expect(computeTrafficUsed("Up", 30, 70)).toBe(30);
  });

  it("guards NaN/negative inputs to 0", () => {
    expect(computeTrafficUsed("sum", Number.NaN, 70)).toBe(70);
    expect(computeTrafficUsed("sum", -5, 70)).toBe(70);
    expect(computeTrafficUsed("min", -5, 70)).toBe(0);
  });
});

describe("resolveTrafficUsage", () => {
  it("derives used/remaining/fraction from a limit", () => {
    const usage = resolveTrafficUsage("sum", 30, 70, 200);
    expect(usage.used).toBe(100);
    expect(usage.limit).toBe(200);
    expect(usage.unlimited).toBe(false);
    expect(usage.remaining).toBe(100);
    expect(usage.fraction).toBe(0.5);
  });

  it("reduces by type before measuring against the limit", () => {
    expect(resolveTrafficUsage("max", 30, 70, 200).used).toBe(70);
    expect(resolveTrafficUsage("up", 30, 70, 200).used).toBe(30);
  });

  it("treats limit <= 0 as unlimited", () => {
    const usage = resolveTrafficUsage("sum", 30, 70, 0);
    expect(usage.unlimited).toBe(true);
    expect(usage.remaining).toBe(0);
    expect(usage.fraction).toBe(0);
  });

  it("clamps fraction and remaining when over the limit", () => {
    const usage = resolveTrafficUsage("sum", 150, 100, 200);
    expect(usage.used).toBe(250);
    expect(usage.fraction).toBe(1);
    expect(usage.remaining).toBe(0);
  });
});

describe("trafficTypeLabel", () => {
  it("labels each known type", () => {
    expect(trafficTypeLabel("up")).toBe("仅上行");
    expect(trafficTypeLabel("down")).toBe("仅下行");
    expect(trafficTypeLabel("sum")).toBe("上行+下行");
    expect(trafficTypeLabel("min")).toBe("上下取小");
    expect(trafficTypeLabel("max")).toBe("上下取大");
  });

  it("falls back to max label for empty/unknown", () => {
    expect(trafficTypeLabel("")).toBe("上下取大");
    expect(trafficTypeLabel(undefined)).toBe("上下取大");
  });
});

describe("resolveTrafficReset", () => {
  // 全部用 UTC 固定时间，口径：每月 reset_day 的 UTC 00:00（北京时间 08:00）清零。
  it("counts whole days up to the next reset (ceil)", () => {
    const now = new Date("2026-12-10T02:14:00Z");
    expect(resolveTrafficReset(22, now)).toMatchObject({
      daysLeft: 12,
      label: "剩余 12 天",
      daysLabel: "12 天",
    });
    expect(resolveTrafficReset(17, now)).toMatchObject({
      daysLeft: 7,
      label: "剩余 7 天",
      daysLabel: "7 天",
    });
    expect(resolveTrafficReset(22, now).nextReset?.toISOString()).toBe(
      "2026-12-22T00:00:00.000Z",
    );
  });

  it("is 1 day on reset day before the 08:00 Beijing flip", () => {
    expect(
      resolveTrafficReset(22, new Date("2026-12-21T23:00:00Z")),
    ).toMatchObject({ daysLeft: 1, label: "剩余 1 天", daysLabel: "1 天" });
  });

  it("rolls to next month once the reset moment has passed", () => {
    const result = resolveTrafficReset(22, new Date("2026-12-22T01:00:00Z"));
    expect(result.daysLeft).toBe(31);
    expect(result.nextReset?.toISOString()).toBe("2027-01-22T00:00:00.000Z");
  });

  it("rolls over the year boundary", () => {
    expect(resolveTrafficReset(1, new Date("2026-12-31T00:00:00Z"))).toMatchObject({
      daysLeft: 1,
      label: "剩余 1 天",
    });
    expect(resolveTrafficReset(5, new Date("2026-12-30T00:00:00Z"))).toMatchObject({
      daysLeft: 6,
      label: "剩余 6 天",
    });
  });

  it("clamps day 31 to the last day of a short month", () => {
    // 2026 年 2 月只有 28 天。
    expect(resolveTrafficReset(31, new Date("2026-02-10T00:00:00Z"))).toMatchObject({
      daysLeft: 18,
      label: "剩余 18 天",
    });
  });

  it("returns empty when there is no reset day", () => {
    for (const resetDay of [0, undefined, null, 32]) {
      expect(resolveTrafficReset(resetDay, new Date("2026-12-10T00:00:00Z"))).toEqual({
        nextReset: null,
        daysLeft: null,
        label: "",
        daysLabel: "",
      });
    }
  });
});

describe("formatRemainingReset", () => {
  it("writes remaining + days the way every view shows it", () => {
    expect(formatRemainingReset("410 GB", "26 天")).toBe("剩余 410 GB · 26 天");
  });

  it("drops the days part when there is no reset day", () => {
    expect(formatRemainingReset("410 GB", "")).toBe("剩余 410 GB");
  });

  it("keeps the unlimited marker", () => {
    expect(formatRemainingReset("∞", "26 天")).toBe("剩余 ∞ · 26 天");
  });
});
