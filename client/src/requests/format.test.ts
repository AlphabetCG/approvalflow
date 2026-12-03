import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// T-08-18 (AC-08-11, D-43, #73): dates are shown in Asia/Bangkok whatever the
// time zone of the browser. The test process is set to UTC, so a formatter
// that follows the local zone shows the UTC time and fails.
describe("formatDateTime (F-08 v1.2)", () => {
  const original = process.env.TZ;
  let formatDateTime: (iso: string) => string;

  beforeAll(async () => {
    process.env.TZ = "UTC";
    vi.resetModules();
    ({ formatDateTime } = await import("./format"));
  });

  afterAll(() => {
    process.env.TZ = original;
  });

  it("T-08-18: shows a time after 17:00 UTC on the next Bangkok day", () => {
    expect(formatDateTime("2026-12-04T17:30:00Z")).toBe("5 Dec 2026, 00:30");
  });

  it("T-08-18: shows the last Bangkok minute of a day on that day", () => {
    expect(formatDateTime("2026-11-30T16:59:00Z")).toBe("30 Nov 2026, 23:59");
  });
});
