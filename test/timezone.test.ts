import { describe, it, expect } from "vitest";
import {
  DEFAULT_TIMEZONE,
  resolveTimezone,
  getTemporalContext,
} from "../src/timezone";

describe("timezone helper", () => {
  it("defaults to Asia/Manila when unset or invalid", () => {
    expect(resolveTimezone(undefined)).toBe(DEFAULT_TIMEZONE);
    expect(resolveTimezone("")).toBe(DEFAULT_TIMEZONE);
    expect(resolveTimezone("   ")).toBe(DEFAULT_TIMEZONE);
    expect(resolveTimezone("Not/A_Real_Zone")).toBe(DEFAULT_TIMEZONE);
  });

  it("accepts valid IANA timezones", () => {
    expect(resolveTimezone("America/New_York")).toBe("America/New_York");
    expect(resolveTimezone("Europe/London")).toBe("Europe/London");
    expect(resolveTimezone("UTC")).toBe("UTC");
  });

  it("formats Asia/Manila (UTC+8) accurately including midnight wrap", () => {
    // 2026-07-15T16:30:45Z -> 2026-07-16 00:30:45 Thursday in Asia/Manila
    const ctx = getTemporalContext(new Date("2026-07-15T16:30:45.000Z"), "Asia/Manila");
    expect(ctx.timestamp).toBe("2026-07-15T16:30:45.000Z");
    expect(ctx.date).toBe("2026-07-16");
    expect(ctx.time).toBe("00:30:45");
    expect(ctx.timezone).toBe("Asia/Manila");
    expect(ctx.day_of_week).toBe("Thursday");
    expect(ctx.hour_24).toBe(0);
    expect(ctx.is_work_hours).toBe(false);
    expect(ctx.is_late_night).toBe(true);
  });

  it("handles DST transitions automatically for America/New_York", () => {
    // Winter (EST = UTC-5): 2026-01-15T15:00:00Z -> 10:00:00
    const winter = getTemporalContext(new Date("2026-01-15T15:00:00.000Z"), "America/New_York");
    expect(winter.date).toBe("2026-01-15");
    expect(winter.time).toBe("10:00:00");
    expect(winter.hour_24).toBe(10);
    expect(winter.is_work_hours).toBe(true);
    expect(winter.is_late_night).toBe(false);

    // Summer (EDT = UTC-4): 2026-07-15T15:00:00Z -> 11:00:00
    const summer = getTemporalContext(new Date("2026-07-15T15:00:00.000Z"), "America/New_York");
    expect(summer.date).toBe("2026-07-15");
    expect(summer.time).toBe("11:00:00");
    expect(summer.hour_24).toBe(11);
    expect(summer.is_work_hours).toBe(true);
    expect(summer.is_late_night).toBe(false);
  });
});
