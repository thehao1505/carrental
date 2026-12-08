// Timed, day-by-day itinerary for the booking wizard's detailed plan.
//
// Each stop belongs to a day. Within a day the car leaves at that day's start
// time (day 1: the pick-up time), drives each leg and waits at each stop. The
// car spends the night wherever a day's last stop is, and the next day starts
// from there. A visitor can override any arrival time.
//
// Drive times come from the router's per-leg durations, padded because the
// router assumes free-flowing traffic and no breaks; on Tây Nguyên roads a car
// with passengers takes noticeably longer (see the travel times on the
// Tây Nguyên page, routes-data.ts).

/** Minutes the car waits at a stop. */
export const STAY_OPTIONS = [0, 15, 30, 60, 90, 120, 180, 240, 360] as const;

/** Default start time for days after the first. */
export const MORNING = "08:00";

/** Router free-flow time → realistic time with passengers and short breaks. */
const DRIVE_FACTOR = 1.25;

export type Leg = { km: number; minutes: number };

export type StopPlan = {
  /** 1-based day of the trip. */
  day: number;
  /** Visitor's own arrival time (HH:MM), overriding the computed one. */
  arrive?: string;
  stay: number;
};

export type ScheduleRow = {
  day: number;
  /** HH:MM */
  arrive: string;
  /** HH:MM, or null for a day's last stop (the car waits there overnight / the trip ends). */
  depart: string | null;
  /** Whether `arrive` is the visitor's own time rather than computed. */
  fixed: boolean;
  /** First stop of a day after day 1: the drive starts from last night's stop. */
  startsDay: boolean;
};

/** How full a day is: driving time and when the last drive ends. */
export type DayLoad = {
  day: number;
  driveMinutes: number;
  /** Minutes since that day's midnight; 1440 or more runs past midnight. */
  endMinutes: number;
  level: Density;
};

export type Density = "ok" | "busy" | "impossible";

export type Schedule = {
  rows: ScheduleRow[];
  /** Arrival back at the pick-up point on a return trip. */
  back: { day: number; time: string } | null;
  /** One entry per day that has any driving. */
  load: DayLoad[];
};

/**
 * Limits for one day with a driver. Busy: still doable but tiring, so the
 * visitor is told. Impossible: past midnight or more driving than a driver
 * can safely do in a day, so the step won't continue.
 */
// Drive times here already include rest stops (DRIVE_FACTOR), so 9.5 h
// padded is roughly the 10 h/day legal limit for a driver; 8 h covers the
// longest published route (Buôn Ma Thuột – TP. Hồ Chí Minh) without a warning.
export const LIMITS = {
  busyDrive: 8 * 60,
  maxDrive: 9.5 * 60,
  busyEnd: 21 * 60,
  maxEnd: 24 * 60,
};

export function densityOf(driveMinutes: number, endMinutes: number): Density {
  if (driveMinutes > LIMITS.maxDrive || endMinutes >= LIMITS.maxEnd) return "impossible";
  if (driveMinutes > LIMITS.busyDrive || endMinutes > LIMITS.busyEnd) return "busy";
  return "ok";
}

export function parseTime(t: string | undefined): number | null {
  const m = t ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t) : null;
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

const clock = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Router seconds → padded minutes, rounded to 5. */
export function driveMinutes(seconds: number): number {
  return Math.max(5, Math.round(((seconds / 60) * DRIVE_FACTOR) / 5) * 5);
}

/** Start time of `day` (1-based): the visitor's, else 08:00. */
export function dayStart(dayStarts: string[], day: number): number {
  return parseTime(dayStarts[day - 1]) ?? parseTime(MORNING)!;
}

/**
 * Times for every stop. `stops` must already be ordered by day. `legs[i]` is
 * the drive from stop i to stop i+1 (and, on a return trip, the last leg back
 * to the pick-up). Without legs, drive time counts as zero.
 *
 * On a return trip the drive home happens on the trip's last day: if the last
 * stop is on an earlier day, the group stays there (free days) and the car
 * leaves at the last day's start time.
 */
export function schedule(
  dayStarts: string[],
  stops: StopPlan[],
  legs: Leg[] | null,
  roundTrip: boolean,
  totalDays = 1,
): Schedule {
  const rows: ScheduleRow[] = [];
  let cursor = 0; // minutes since midnight of the current stop's day
  const loads = new Map<number, { drive: number; end: number }>();
  const addLoad = (day: number, drive: number, end: number) => {
    const l = loads.get(day) ?? { drive: 0, end: 0 };
    loads.set(day, { drive: l.drive + drive, end: Math.max(l.end, end) });
  };

  stops.forEach((stop, i) => {
    const prev = stops[i - 1];
    const startsDay = i > 0 && prev.day !== stop.day;
    let arrive: number;
    if (i === 0) {
      arrive = dayStart(dayStarts, stop.day);
    } else {
      const drive = legs?.[i - 1]?.minutes ?? 0;
      arrive = (startsDay ? dayStart(dayStarts, stop.day) : cursor) + drive;
    }
    const own = i > 0 ? parseTime(stop.arrive) : null;
    if (own !== null) arrive = own;
    if (i > 0) addLoad(stop.day, legs?.[i - 1]?.minutes ?? 0, arrive);

    const isLast = i === stops.length - 1;
    const lastOfDay = isLast || stops[i + 1].day !== stop.day;
    const homeSameDay = isLast && roundTrip && stop.day >= totalDays;
    const depart = arrive + Math.max(0, stop.stay);
    cursor = depart;
    if (homeSameDay || !lastOfDay) addLoad(stop.day, 0, depart);
    rows.push({
      day: stop.day,
      arrive: clock(arrive),
      // A departure shows only when the car moves on the same day: to the next
      // stop, or home from the last stop of a return trip's final day.
      depart: (lastOfDay && !homeSameDay) ? null : clock(depart),
      fixed: own !== null,
      startsDay,
    });
  });

  let back: Schedule["back"] = null;
  if (roundTrip && stops.length > 1) {
    const last = stops[stops.length - 1];
    const leg = legs?.[stops.length - 1];
    const drive = leg ? leg.minutes : 0;
    const day = Math.max(last.day, totalDays);
    const end = (last.day >= totalDays ? cursor : dayStart(dayStarts, totalDays)) + drive;
    addLoad(day, drive, end);
    back = { day, time: clock(end) };
  }
  const load = [...loads.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, l]) => ({ day, driveMinutes: l.drive, endMinutes: l.end, level: densityOf(l.drive, l.end) }));
  return { rows, back, load };
}

/** Stops ordered by day, keeping their relative order within a day. */
export function byDay<T extends { day: number }>(stops: T[]): T[] {
  return stops
    .map((s, i) => [s, i] as const)
    .sort((a, b) => a[0].day - b[0].day || a[1] - b[1])
    .map(([s]) => s);
}

/** Typical time at each destination when the visitor hasn't planned times. */
const SIMPLE_VISIT = 45;

/**
 * How full a simple (untimed) route is for the days booked: all the driving
 * plus a short visit at each destination, against the per-day limits.
 */
export function simpleDensity(
  legs: Leg[] | null,
  destinations: number,
  days: number,
  startTime: string,
): { level: Density; driveMinutes: number; busyMinutes: number } {
  const driveMinutes = (legs ?? []).reduce((a, l) => a + l.minutes, 0);
  const busyMinutes = driveMinutes + SIMPLE_VISIT * destinations;
  const start = parseTime(startTime) ?? parseTime(MORNING)!;
  const oneDayEnd = days === 1 ? start + busyMinutes : 0;
  let level: Density = "ok";
  if (driveMinutes > days * LIMITS.maxDrive || oneDayEnd >= LIMITS.maxEnd) level = "impossible";
  else if (driveMinutes > days * LIMITS.busyDrive || oneDayEnd > LIMITS.busyEnd || busyMinutes > days * 10 * 60)
    level = "busy";
  return { level, driveMinutes, busyMinutes };
}

/** "21:30", or "00:30" with a next-day marker when past midnight. */
export function endClock(minutes: number): { time: string; nextDay: boolean } {
  return { time: clock(minutes), nextDay: minutes >= 24 * 60 };
}
