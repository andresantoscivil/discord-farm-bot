export type ZonedClock = {
  dateKey: string;
  hour: number;
  minute: number;
};

export function getZonedClock(date: Date, timeZone: string): ZonedClock {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  return {
    dateKey: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    hour: pick('hour'),
    minute: pick('minute'),
  };
}

export function parseCheckTimeMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((x) => Number.parseInt(x, 10));
  return h * 60 + m;
}

export function isPastScheduledTime(clock: ZonedClock, hhmm: string): boolean {
  const scheduled = parseCheckTimeMinutes(hhmm);
  const now = clock.hour * 60 + clock.minute;
  return now >= scheduled;
}