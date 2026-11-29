// F-05: the BR-05 edit guard (contract docs/sprints/sprint-2/F-05.md v2).
import { describe, expect, it } from "vitest";
import { canEdit } from "../src/requests/submit";

describe("canEdit (F-05, BR-05)", () => {
  // T-05-01 (AC-05-4); F-06 adds RETURNED -> true (D-32).
  it.each([
    ["DRAFT", true],
    ["SUBMITTED", false],
    ["APPROVED", false],
    ["REJECTED", false],
    ["RETURNED", true],
  ] as const)("%s -> %s", (status, expected) => {
    expect(canEdit(status)).toBe(expected);
  });
});
