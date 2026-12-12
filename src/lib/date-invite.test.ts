import { describe, expect, it } from "vitest";

import { storyContent } from "@/content/story";
import { buildDateInvite, escapeIcs, toIcsDate, type DatePlan } from "@/lib/date-invite";

const plan: DatePlan = {
  title: "Dinner, fries; and us",
  location: "A little place\\by the sea",
  startsAt: "2027-02-13T19:00:00Z",
  durationMinutes: 150,
  note: "Line one\nLine two; with commas, too",
};

const now = new Date("2026-12-13T10:00:00Z");

describe("date invite calendar file", () => {
  it("formats timestamps the way iCalendar expects", () => {
    expect(toIcsDate(now)).toBe("20261213T100000Z");
  });

  it("escapes field text so calendar apps read it as one value", () => {
    expect(escapeIcs(plan.note)).toBe("Line one\\nLine two\\; with commas\\, too");
    expect(escapeIcs(plan.location)).toBe("A little place\\\\by the sea");
  });

  it("builds a deterministic VEVENT with start, end, and details", () => {
    const ics = buildDateInvite(plan, { now, uid: "test-uid" });

    expect(ics.split("\r\n")).toEqual([
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//A Story Written in Grey//Date Invite//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:test-uid",
      "DTSTAMP:20261213T100000Z",
      "DTSTART:20270213T190000Z",
      "DTEND:20270213T213000Z",
      "SUMMARY:Dinner\\, fries\\; and us",
      "LOCATION:A little place\\\\by the sea",
      "DESCRIPTION:Line one\\nLine two\\; with commas\\, too",
      "END:VEVENT",
      "END:VCALENDAR",
    ]);
  });

  it("turns the story's saved date plan into a shareable invite", () => {
    const { datePlan } = storyContent.invitation;
    const ics = buildDateInvite(datePlan, { now, uid: "story" });

    expect(ics).toContain(`SUMMARY:${datePlan.title}`);
    expect(ics).toContain(`LOCATION:${datePlan.location}`);
    expect(ics).toContain(`DTSTART:${toIcsDate(new Date(datePlan.startsAt))}`);
  });
});
