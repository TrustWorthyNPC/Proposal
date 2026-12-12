export type DatePlan = {
  title: string;
  location: string;
  startsAt: string;
  durationMinutes: number;
  note: string;
};

export function toIcsDate(date: Date) {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

export function escapeIcs(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function buildDateInvite(plan: DatePlan, options: { uid?: string; now?: Date } = {}) {
  const start = new Date(plan.startsAt);
  const end = new Date(start.getTime() + plan.durationMinutes * 60_000);
  const stamp = options.now ?? new Date();
  const uid = options.uid ?? `${Date.now()}@story-written-in-grey`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//A Story Written in Grey//Date Invite//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${toIcsDate(stamp)}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeIcs(plan.title)}`,
    `LOCATION:${escapeIcs(plan.location)}`,
    `DESCRIPTION:${escapeIcs(plan.note)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
