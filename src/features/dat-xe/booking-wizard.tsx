"use client";

import { FormEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  Car,
  Check,
  CircleCheck,
  Info,
  Maximize2,
  MapPin,
  MessageCircle,
  Minimize2,
  Minus,
  Phone,
  Plus,
  UserRound,
  X,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";
import { intlLocale, type Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";
import { interpolate } from "@/lib/i18n/interpolate";
import { vehicleIds, type VehicleId } from "@/lib/i18n/routes";
import {
  daysBetween,
  estimate,
  haversineKm,
  suggestVehicle,
  vehicleCapacity,
  type Estimate,
  type Service,
  type TripType,
} from "./estimate";
import { contactProblem, MAX_POINTS } from "./validate";
import type { MapPoint } from "./route-map";
import PlanBoard, { type Stop } from "./plan-board";
import RouteSlots from "./route-slots";
import PlacePicker, { type PickedPlace, type PlaceGroup } from "./place-picker";
import { byDay, MORNING, schedule, simpleDensity, type Density, type Leg } from "./itinerary";

// Leaflet needs `window`; the map is client-only and loads after the form.
const RouteMap = dynamic(() => import("./route-map"), {
  ssr: false,
  loading: () => <div className="h-[170px] w-full animate-pulse rounded-2xl bg-forest-50" />,
});

type QuickPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: "pickup" | "sight" | "province";
  stay: number;
};

type Props = {
  dict: Dictionary["booking"];
  locale: Locale;
  places: QuickPlace[];
  privacyHref: string;
};

type RouteInfo = {
  km: number;
  hours: number;
  line: [number, number][] | null;
  legs: Leg[] | null;
  approximate: boolean;
};

/** What the place picker or a map tap is choosing. */
type Target = { kind: "pickup" } | { kind: "dest" } | { kind: "day"; day: number };

type FieldKey = "start" | "end" | "points" | "dense" | "vehicle" | "name" | "phone" | "email";

const PHONE = "0941437070";
const STEP_KEYS = ["trip", "route", "vehicle", "contact"] as const;
const DRAFT_KEY = "dat-xe-draft-v1";

/** Element each field error moves focus to. */
const FIELD_IDS: Record<FieldKey, string> = {
  start: "bk-start",
  end: "bk-end",
  points: "bk-route",
  dense: "bk-dense",
  vehicle: "bk-vehicle",
  name: "bk-name",
  phone: "bk-phone",
  email: "bk-email",
};

/** Today in Vietnam, as YYYY-MM-DD. */
const vnToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

const inputBase =
  "min-h-12 w-full rounded-xl border bg-white px-4 text-[17px] text-gray-900 placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-forest-400";
const inputClass = (invalid?: boolean) =>
  `${inputBase} ${invalid ? "border-red-600 ring-1 ring-red-600" : "border-gray-300"}`;
const labelClass = "mb-2 block text-base font-semibold text-gray-900";

export default function BookingWizard({ dict, locale, places, privacyHref }: Props) {
  const [step, setStep] = useState(0);
  const [tried, setTried] = useState<boolean[]>([false, false, false, false]);
  const [done, setDone] = useState(false);

  // Step 1: trip
  const [today, setToday] = useState("");
  const [tripType, setTripType] = useState<TripType>("roundTrip");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [endDate, setEndDate] = useState("");
  const [passengers, setPassengers] = useState(2);

  // Step 2: route
  const [points, setPoints] = useState<Stop[]>([]);
  const [route, setRoute] = useState<RouteInfo | null>(null);
  const [routing, setRouting] = useState(false);
  const [notice, setNotice] = useState("");
  const nextId = useRef(0);
  const [mode, setMode] = useState<"simple" | "detailed">("simple");
  const [service, setService] = useState<Service>("withCar");
  const [returnTime, setReturnTime] = useState("");
  /** Start times of day 2, 3…; day 1 starts at the pick-up time. */
  const [laterStarts, setLaterStarts] = useState<Record<number, string>>({});
  const [picker, setPicker] = useState<Target | null>(null);
  const [mapPick, setMapPick] = useState<Target | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  // Step 3: vehicle
  const [vehicle, setVehicle] = useState<VehicleId | null>(null);

  // Step 4: contact
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const topRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const restored = useRef(false);

  // ---------- draft: survive a reload or a killed tab ----------

  useEffect(() => {
    setToday(vnToday());
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d.tripType) setTripType(d.tripType);
        if (d.startDate) setStartDate(d.startDate);
        if (d.startTime) setStartTime(d.startTime);
        if (d.endDate) setEndDate(d.endDate);
        if (d.passengers) setPassengers(d.passengers);
        if (Array.isArray(d.points)) {
          setPoints(d.points);
          nextId.current = d.points.reduce((m: number, p: Stop) => Math.max(m, Number(p.id.slice(1)) + 1 || 0), 0);
        }
        if (d.mode) setMode(d.mode);
        if (d.service) setService(d.service);
        if (d.returnTime) setReturnTime(d.returnTime);
        if (d.laterStarts) setLaterStarts(d.laterStarts);
        if (d.vehicle) setVehicle(d.vehicle);
        if (d.name) setName(d.name);
        if (d.phone) setPhone(d.phone);
        if (d.email) setEmail(d.email);
        if (d.note) setNote(d.note);
        if (typeof d.step === "number") setStep(d.step);
      }
    } catch {
      // A broken draft is not worth an error; start fresh.
    }
    restored.current = true;
  }, []);

  useEffect(() => {
    if (!restored.current) return;
    if (done) {
      sessionStorage.removeItem(DRAFT_KEY);
      return;
    }
    const draft = {
      step, tripType, startDate, startTime, endDate, passengers, points, mode, service,
      returnTime, laterStarts, vehicle, name, phone, email, note,
    };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Private mode or full storage: the wizard still works without a draft.
    }
  }, [step, tripType, startDate, startTime, endDate, passengers, points, mode, service, returnTime, laterStarts, vehicle, name, phone, email, note, done]);

  // Move to the new step: scroll the stepper under the sticky header and put
  // focus on the step heading for keyboard and screen-reader users.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    headingRef.current?.focus({ preventScroll: true });
  }, [step, done]);

  const roundTrip = tripType === "roundTrip";
  const days = roundTrip && startDate ? daysBetween(startDate, endDate || startDate) : 1;
  const detailed = mode === "detailed";

  // Stops in travel order. On the board that is by day (days beyond the
  // chosen dates fold into the last day); in simple mode, the list order.
  const ordered = useMemo(
    () => (detailed ? byDay(points.map((p) => (p.day > days ? { ...p, day: days } : p))) : points),
    [detailed, points, days],
  );
  const dayStarts = useMemo(
    () => Array.from({ length: days }, (_, k) => (k === 0 ? startTime : (laterStarts[k + 1] ?? MORNING))),
    [days, startTime, laterStarts],
  );
  const activeService: Service = !detailed && roundTrip && days > 1 ? service : "withCar";

  // ---------- routing ----------

  // Only coordinates matter for routing; editing a note or a time must not refetch.
  const coordKey = ordered.map((p) => `${p.lat},${p.lng}`).join("|");
  const coords = useMemo(
    () => (coordKey ? coordKey.split("|").map((c) => c.split(",").map(Number) as [number, number]) : []),
    [coordKey],
  );
  const mapKey = `${coordKey}#${ordered.map((p) => p.name).join("|")}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on mapKey on purpose
  const mapPoints: MapPoint[] = useMemo(() => ordered.map(({ id, name, lat, lng }) => ({ id, name, lat, lng })), [mapKey]);

  useEffect(() => {
    const pts = coords.map(([lat, lng]) => ({ lat, lng }));
    if (pts.length < 2) {
      setRoute(null);
      setRouting(false);
      return;
    }
    const ctrl = new AbortController();
    setRouting(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/booking/directions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ points: pts.map((p) => [p.lat, p.lng]), roundTrip }),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { km: number; hours: number; line: [number, number][]; legs: Leg[] };
        setRoute({ km: data.km, hours: data.hours, line: data.line, legs: data.legs, approximate: false });
      } catch {
        if (ctrl.signal.aborted) return;
        const legs = roundTrip ? [...pts, pts[0]] : pts;
        const guess: Leg[] = [];
        for (let i = 1; i < legs.length; i++) {
          const legKm = haversineKm([legs[i - 1].lat, legs[i - 1].lng], [legs[i].lat, legs[i].lng]) * 1.3;
          // About 40 km/h on these roads, rounded to 5 minutes.
          guess.push({ km: Math.round(legKm * 10) / 10, minutes: Math.max(5, Math.round((legKm / 40) * 12) * 5) });
        }
        const km = guess.reduce((a, l) => a + l.km, 0);
        setRoute({ km: Math.round(km), hours: Math.round((km / 45) * 10) / 10, line: null, legs: guess, approximate: true });
      } finally {
        if (!ctrl.signal.aborted) setRouting(false);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [coords, roundTrip]);

  const estimates = useMemo(() => {
    if (!route) return null;
    return Object.fromEntries(
      vehicleIds.map((id) => [id, estimate({ vehicle: id, km: route.km, days, tripType, service: activeService })]),
    ) as Record<VehicleId, Estimate>;
  }, [route, days, tripType, activeService]);

  const plan = useMemo(
    () => schedule(dayStarts, ordered, route?.legs ?? null, roundTrip, days),
    [dayStarts, ordered, route, roundTrip, days],
  );

  // Is the route doable in the days booked? Board: the fullest day decides.
  const simpleLoad = simpleDensity(route?.legs ?? null, Math.max(0, ordered.length - 1), days, startTime);
  const density: Density =
    ordered.length < 2 || !route || routing
      ? "ok"
      : detailed
        ? plan.load.some((l) => l.level === "impossible")
          ? "impossible"
          : plan.load.some((l) => l.level === "busy")
            ? "busy"
            : "ok"
        : simpleLoad.level;
  const duration = (min: number) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return [h ? interpolate(dict.route.plan.hours, { h }) : "", m ? interpolate(dict.route.plan.minutes, { m }) : ""]
      .filter(Boolean)
      .join(" ");
  };
  const densityText =
    density === "ok"
      ? ""
      : detailed
        ? density === "impossible"
          ? dict.route.dense.boardImpossible
          : ""
        : interpolate(density === "impossible" ? dict.route.dense.simpleImpossible : dict.route.dense.simpleBusy, {
            drive: duration(simpleLoad.driveMinutes),
            busy: duration(simpleLoad.busyMinutes),
            days,
          });
  const addDay = () => {
    const base = new Date(`${endDate || startDate}T00:00:00Z`);
    base.setUTCDate(base.getUTCDate() + 1);
    setEndDate(base.toISOString().slice(0, 10));
  };

  const suggested = suggestVehicle(passengers);
  /** The vehicle the estimate is for: the visitor's choice, else the suggested one. */
  const priced = vehicle ?? suggested;
  const chosen = estimates && !routing ? estimates[priced] : null;

  const money = (n: number) => interpolate(dict.priceFormat, { amount: formatNumber(n, locale) });
  const moneyRange = (e: Estimate) => `${money(e.low)} – ${money(e.high)}`;
  /** "4,3 – 5,3 triệu": fits a phone row on one line. */
  const moneyShort = (e: Estimate) =>
    interpolate(dict.priceRangeShort, {
      low: formatNumber(Math.round(e.low / 10_000) / 100, locale),
      high: formatNumber(Math.round(e.high / 10_000) / 100, locale),
    });
  const shortDate = (iso: string) =>
    new Intl.DateTimeFormat(intlLocale[locale], { weekday: "short", day: "numeric", month: "numeric" }).format(
      new Date(`${iso}T00:00:00`),
    );

  // ---------- points ----------

  const newStop = (p: PickedPlace, day: number, stay: number): Stop => ({
    id: `p${nextId.current++}`,
    name: p.name,
    lat: p.lat,
    lng: p.lng,
    day,
    stay,
    arrive: "",
    note: "",
  });

  /** Puts a place where `target` says; returns the new stop's id. */
  const place = useCallback(
    (p: PickedPlace, target: Target): string | null => {
      if (target.kind === "pickup" && points.length > 0) {
        const id = points[0].id;
        setPoints((prev) => prev.map((s, i) => (i === 0 ? { ...s, name: p.name, lat: p.lat, lng: p.lng } : s)));
        return id;
      }
      if (points.length >= MAX_POINTS) {
        setNotice(dict.route.maxPoints);
        return null;
      }
      const day = target.kind === "day" ? target.day : 1;
      const stop = newStop(p, day, points.length === 0 ? 0 : (p.stay ?? 60));
      setPoints((prev) => [...prev, stop]);
      setNotice("");
      return stop.id;
    },
    [points, dict.route.maxPoints],
  );

  const insertAfter = (afterId: string, p: Omit<Stop, "id">) => {
    if (points.length >= MAX_POINTS) {
      setNotice(dict.route.maxPoints);
      return;
    }
    const stop = newStop(p, p.day, p.stay);
    setPoints((prev) => {
      const next = [...prev];
      next.splice(next.findIndex((s) => s.id === afterId) + 1, 0, stop);
      return next;
    });
  };

  const updatePoint = (id: string, patch: Partial<Stop>) =>
    setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const movePoint = (i: number, dir: -1 | 1) =>
    setPoints((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const removePoint = (id: string) => {
    setPoints((prev) => prev.filter((p) => p.id !== id));
    setNotice("");
  };

  const onPicked = (p: PickedPlace) => {
    if (picker) place(p, picker);
    setPicker(null);
  };

  const startMapPick = () => {
    setMapPick(picker);
    setPicker(null);
    setMapOpen(true);
    setTimeout(() => mapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };

  // Taps on the map only add a point while the visitor is choosing one;
  // otherwise panning a small map on a phone would drop stray pins.
  const onMapTap = useCallback(
    async (lat: number, lng: number) => {
      if (!mapPick) return;
      const target = mapPick;
      setMapPick(null);
      const id = place({ name: dict.route.pinnedPoint, lat, lng }, target);
      if (!id) return;
      try {
        const res = await fetch(`/api/booking/geocode?lat=${lat}&lng=${lng}&lang=${locale}`);
        if (!res.ok) return;
        const data = (await res.json()) as { places: { name: string }[] };
        const found = data.places[0]?.name;
        if (found) setPoints((prev) => prev.map((p) => (p.id === id ? { ...p, name: found } : p)));
      } catch {
        // Keep the generic name; the coordinates are what matter.
      }
    },
    [mapPick, place, dict.route.pinnedPoint, locale],
  );

  const pickerGroups = (target: Target): PlaceGroup[] => {
    const g = (kind: QuickPlace["kind"]) => ({
      label: dict.route.quickGroups[kind],
      places: places.filter((p) => p.kind === kind),
    });
    return target.kind === "pickup" ? [g("pickup"), g("province")] : [g("sight"), g("province"), g("pickup")];
  };
  const pickerTitle = (target: Target | null) =>
    !target
      ? null
      : target.kind === "pickup"
        ? dict.route.picker.pickupTitle
        : target.kind === "dest"
          ? dict.route.picker.destTitle
          : interpolate(dict.route.picker.dayTitle, { day: interpolate(dict.route.plan.day, { n: target.day }) });

  // ---------- validation ----------

  const stepErrors = (s: number): Partial<Record<FieldKey, string>> => {
    const errs: Partial<Record<FieldKey, string>> = {};
    if (s === 0) {
      if (!startDate || (today && startDate < today)) errs.start = dict.trip.errorStartDate;
      if (roundTrip && endDate && endDate < startDate) errs.end = dict.trip.errorEndDate;
    }
    if (s === 1 && ordered.length < 2) errs.points = dict.route.errorPoints;
    if (s === 1 && density === "impossible") errs.dense = densityText;
    if (s === 2 && !vehicle) errs.vehicle = dict.vehicle.errorVehicle;
    if (s === 3) {
      if (!name.trim()) errs.name = dict.contact.errorName;
      const problem = contactProblem(phone, email);
      if (problem === "missing") errs.phone = dict.contact.errorMissing;
      if (problem === "phone") errs.phone = dict.contact.errorPhone;
      if (problem === "email") errs.email = dict.contact.errorEmail;
    }
    return errs;
  };

  const errors = tried[step] ? stepErrors(step) : {};
  const err = (k: FieldKey) => errors[k];
  const described = (k: FieldKey) =>
    errors[k] ? { "aria-invalid": true as const, "aria-describedby": `${FIELD_IDS[k]}-msg` } : {};

  /** Puts the visitor on the first problem instead of leaving it below the fold. */
  const focusFirst = (errs: Partial<Record<FieldKey, string>>) => {
    const first = (Object.keys(FIELD_IDS) as FieldKey[]).find((k) => errs[k]);
    if (!first) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(FIELD_IDS[first]);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.focus({ preventScroll: true });
    });
  };

  const canLeaveRoute = step !== 1 || (!routing && route !== null);

  const goNext = () => {
    setTried((t) => t.map((v, i) => (i === step ? true : v)));
    const errs = stepErrors(step);
    if (Object.keys(errs).length > 0) {
      focusFirst(errs);
      return;
    }
    if (!canLeaveRoute) return;
    if (step === 1 && !vehicle) setVehicle(suggested);
    setStep((s) => Math.min(3, s + 1));
  };

  const goBack = () => setStep((s) => Math.max(0, s - 1));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried((t) => t.map((v, i) => (i === 3 ? true : v)));
    const errs = stepErrors(3);
    if (Object.keys(errs).length > 0) {
      focusFirst(errs);
      return;
    }
    if (!vehicle || !route) return;
    setSending(true);
    setSendError("");
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          tripType,
          startDate,
          startTime,
          endDate: roundTrip ? endDate || startDate : startDate,
          passengers,
          mode,
          service: activeService,
          returnTime: !detailed && roundTrip && days > 1 ? returnTime : "",
          points: ordered.map((p, i) =>
            detailed
              ? {
                  name: p.name,
                  lat: p.lat,
                  lng: p.lng,
                  day: plan.rows[i]?.day,
                  arrive: plan.rows[i]?.arrive,
                  depart: plan.rows[i]?.depart ?? "",
                  stay: p.stay,
                  // The car waits overnight at a day's last stop, except the trip's
                  // very last when the drive home is that same day.
                  overnight:
                    (i < ordered.length - 1 && ordered[i + 1].day !== p.day) ||
                    (i === ordered.length - 1 && roundTrip && p.day < days),
                  note: p.note,
                }
              : { name: p.name, lat: p.lat, lng: p.lng },
          ),
          back: detailed ? plan.back : null,
          dense: density,
          km: route.km,
          approximate: route.approximate,
          vehicle,
          name,
          phone,
          email,
          note,
          website,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        const byCode: Record<string, string> = {
          contact_missing: dict.contact.errorMissing,
          contact_phone: dict.contact.errorPhone,
          contact_email: dict.contact.errorEmail,
          missing_name: dict.contact.errorName,
        };
        setSendError(byCode[data.message ?? ""] ?? dict.contact.errorSend);
        requestAnimationFrame(() =>
          document.getElementById("bk-send-error")?.scrollIntoView({ behavior: "smooth", block: "center" }),
        );
        return;
      }
      (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({
        event: "booking_request",
        vehicle,
        trip_type: tripType,
        estimate_low: estimates?.[vehicle].low,
      });
      setDone(true);
    } catch {
      setSendError(dict.contact.errorSend);
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setDone(false);
    setStep(0);
    setTried([false, false, false, false]);
    setPoints([]);
    setVehicle(null);
    setMode("simple");
    setNote("");
  };

  // ---------- pieces ----------

  const callLink = (compact: boolean) => (
    <a
      href={`tel:${PHONE}`}
      aria-label={compact ? dict.callCta : undefined}
      className={
        compact
          ? "flex size-12 shrink-0 items-center justify-center rounded-xl border border-gray-300 text-forest-500 hover:bg-forest-50"
          : "inline-flex min-h-11 items-center gap-2 rounded-full bg-forest-500 px-4 text-[15px] font-semibold text-white hover:bg-forest-600"
      }
    >
      <Phone size={compact ? 20 : 16} aria-hidden="true" /> {!compact && dict.callCta}
    </a>
  );
  const zaloLink = (compact: boolean) => (
    <a
      href={`https://zalo.me/${PHONE}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={compact ? dict.zaloCta : undefined}
      className={
        compact
          ? "flex size-12 shrink-0 items-center justify-center rounded-xl border border-gray-300 text-forest-500 hover:bg-forest-50"
          : "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-forest-500 px-4 text-[15px] font-semibold text-forest-500 hover:bg-forest-50"
      }
    >
      <MessageCircle size={compact ? 20 : 16} aria-hidden="true" /> {!compact && dict.zaloCta}
    </a>
  );

  const summary = (
    <aside aria-labelledby="booking-summary" className="rounded-2xl border border-forest-100 bg-pale-500 p-5 lg:p-6">
      <h2 id="booking-summary" className="mb-4 text-xl font-bold text-forest-500">
        {dict.summary.heading}
      </h2>
      <dl className="space-y-3 text-[15px]">
        <SummaryRow label={dict.summary.tripType} value={roundTrip ? dict.trip.roundTrip : dict.trip.oneWay} />
        <SummaryRow
          label={dict.summary.dates}
          value={
            startDate
              ? `${shortDate(startDate)}${startTime ? `, ${startTime}` : ""}${
                  roundTrip && days > 1 ? ` → ${shortDate(endDate)} (${interpolate(dict.summary.days, { days })})` : ""
                }`
              : dict.summary.notSet
          }
        />
        <SummaryRow label={dict.summary.passengers} value={String(passengers)} />
        <SummaryRow
          label={dict.summary.route}
          value={
            ordered.length > 0
              ? [...ordered.map((p) => p.name), ...(roundTrip && ordered.length > 1 ? [dict.route.backToPickup] : [])].join(" → ")
              : dict.summary.notSet
          }
        />
        {route && (
          <SummaryRow
            label={dict.summary.distance}
            value={`${formatNumber(route.km, locale)} km${route.approximate ? " (~)" : ""}`}
          />
        )}
        <SummaryRow label={dict.summary.vehicle} value={dict.vehicle.names[priced]} />
      </dl>

      <div className="mt-5 border-t border-forest-100 pt-5">
        <p className="text-[15px] font-semibold text-gray-700">
          {chosen ? interpolate(dict.summary.estimateFor, { vehicle: dict.vehicle.names[priced] }) : dict.summary.estimate}
        </p>
        <p className="mt-1 text-[28px] font-bold tabular-nums text-forest-500" aria-live="polite">
          {chosen ? moneyRange(chosen) : <span className="text-[17px] font-medium text-gray-600">{dict.summary.estimateEmpty}</span>}
        </p>
        <p className="mt-3 flex gap-2 text-sm leading-relaxed text-gray-700">
          <Info size={16} className="mt-0.5 shrink-0 text-forest-400" aria-hidden="true" />
          <span>
            {dict.summary.disclaimer} {dict.summary.includes}
          </span>
        </p>
      </div>
    </aside>
  );

  // ---------- success ----------

  if (done) {
    return (
      <section className="px-5 py-12 md:px-10 md:py-20 xl:px-30">
        <div className="mx-auto max-w-2xl text-center">
          <CircleCheck size={56} className="mx-auto text-forest-400" aria-hidden="true" />
          <h1 ref={headingRef} tabIndex={-1} className="mt-4 text-3xl font-bold text-forest-500 outline-none">
            {dict.success.heading}
          </h1>
          <p className="mt-3 text-gray-700">{dict.success.body}</p>
          {chosen && (
            <p className="mt-4 text-[15px] text-gray-700">
              {dict.summary.estimate}: <strong className="text-forest-500">{moneyRange(chosen)}</strong>
              <br />
              <span className="text-sm">{dict.summary.disclaimer}</span>
            </p>
          )}
          <p className="mb-3 mt-8 font-semibold text-gray-800">{dict.success.urgent}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {callLink(false)}
            {zaloLink(false)}
          </div>
          <button type="button" onClick={reset} className="mt-8 min-h-11 font-semibold text-forest-500 underline underline-offset-4">
            {dict.success.again}
          </button>
        </div>
      </section>
    );
  }

  // ---------- wizard ----------

  const stepIcons = [CalendarDays, MapPin, Car, UserRound];
  const wideBoard = step === 1 && detailed && days > 1;
  // Vehicle list: the suggested one, then the others that seat everyone, then
  // the ones too small for the group.
  const fitting = vehicleIds.filter((id) => id !== suggested && vehicleCapacity[id] >= passengers);
  const tooSmall = vehicleIds.filter((id) => id !== suggested && vehicleCapacity[id] < passengers);

  return (
    <section className="mx-auto max-w-[1180px] px-5 pb-10 pt-6 md:px-10 md:pb-14 md:pt-10">
      <header className="max-w-3xl">
        <h1 className="text-3xl font-bold text-forest-500 md:text-4xl">{dict.h1}</h1>
        <p className="mt-2 text-[17px] text-gray-700 md:text-lg">{dict.lead}</p>
        <p className="mt-3 hidden text-[15px] text-gray-700 sm:block">
          {dict.talkPrompt}{" "}
          <a href={`tel:${PHONE}`} className="font-semibold text-forest-500 underline underline-offset-4">
            {dict.callCta}
          </a>{" "}
          ·{" "}
          <a
            href={`https://zalo.me/${PHONE}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-forest-500 underline underline-offset-4"
          >
            {dict.zaloCta}
          </a>
        </p>
      </header>

      {/* Stepper */}
      <nav ref={topRef} aria-label={interpolate(dict.stepOf, { n: step + 1, total: 4 })} className="mt-6 scroll-mt-[100px]">
        <ol className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {STEP_KEYS.map((key, i) => {
            const Icon = stepIcons[i];
            const state = i < step ? "done" : i === step ? "current" : "todo";
            return (
              <li key={key}>
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => i < step && setStep(i)}
                  aria-current={state === "current" ? "step" : undefined}
                  className={`flex min-h-12 w-full flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-sm font-semibold transition-colors sm:flex-row sm:gap-2 sm:text-[15px] ${
                    state === "current"
                      ? "bg-forest-500 text-lemon-500"
                      : state === "done"
                        ? "bg-forest-50 text-forest-500 underline-offset-4 hover:bg-forest-100 hover:underline"
                        : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {state === "done" ? <Check size={17} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}
                  <span>{dict.steps[key]}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div
        className={`mt-5 grid grid-cols-[minmax(0,1fr)] gap-6 lg:items-start ${
          wideBoard ? "" : "lg:grid-cols-[minmax(0,1fr)_360px]"
        }`}
      >
        <form
          onSubmit={(e) => {
            if (step === 3) return submit(e);
            e.preventDefault();
            goNext();
          }}
          noValidate
          className="min-w-0 rounded-2xl border border-gray-200 bg-white"
        >
          <div className="p-5 md:p-8">
            {step === 0 && (
              <div>
                <h2 ref={headingRef} tabIndex={-1} className="text-[28px] font-bold leading-tight text-balance text-forest-500 outline-none">
                  {dict.trip.heading}
                </h2>

                <fieldset className="mt-5 min-w-0">
                  <legend className={labelClass}>{dict.trip.typeLabel}</legend>
                  <div className="grid grid-cols-2 gap-1 rounded-2xl bg-gray-100 p-1">
                    {(["oneWay", "roundTrip"] as const).map((t) => (
                      <label
                        key={t}
                        className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl px-3 text-center font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest-400 ${
                          tripType === t ? "bg-white text-forest-500 shadow-[0_1px_3px_rgb(10_60_35/0.18)]" : "text-gray-700"
                        }`}
                      >
                        <input
                          type="radio"
                          name="tripType"
                          value={t}
                          checked={tripType === t}
                          onChange={() => setTripType(t)}
                          className="sr-only"
                        />
                        {dict.trip[t]}
                      </label>
                    ))}
                  </div>
                  <p className="mt-2 text-[15px] text-gray-600">{dict.trip[`${tripType}Hint`]}</p>
                </fieldset>

                <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 sm:gap-4">
                  <div>
                    <label htmlFor="bk-start" className={labelClass}>
                      {dict.trip.startDate} <span aria-hidden="true" className="text-red-600">*</span>
                    </label>
                    <input
                      id="bk-start"
                      type="date"
                      required
                      min={today || undefined}
                      value={startDate}
                      onChange={(e) => {
                        setStartDate(e.target.value);
                        if (endDate && endDate < e.target.value) setEndDate(e.target.value);
                      }}
                      className={inputClass(!!err("start"))}
                      {...described("start")}
                    />
                  </div>
                  <div>
                    <label htmlFor="bk-time" className={labelClass}>
                      {dict.trip.startTime}
                    </label>
                    <input
                      id="bk-time"
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className={`${inputClass()} w-[7.5rem]`}
                    />
                  </div>
                  {err("start") && <FieldError id="bk-start" text={err("start")!} className="col-span-2 -mt-1" />}
                </div>

                {roundTrip && (
                  <div className="mt-4">
                    <label htmlFor="bk-end" className={labelClass}>
                      {dict.trip.endDate}
                    </label>
                    <input
                      id="bk-end"
                      type="date"
                      min={startDate || today || undefined}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className={inputClass(!!err("end"))}
                      {...described("end")}
                    />
                    {err("end") && <FieldError id="bk-end" text={err("end")!} />}
                  </div>
                )}

                <div className="mt-4">
                  <span id="bk-pax-label" className={labelClass}>
                    {dict.trip.passengers}
                  </span>
                  <div role="group" aria-labelledby="bk-pax-label" className="inline-flex items-center rounded-xl border border-gray-300">
                    <button
                      type="button"
                      onClick={() => setPassengers((n) => Math.max(1, n - 1))}
                      disabled={passengers <= 1}
                      aria-label={dict.trip.paxLess}
                      className="flex size-12 items-center justify-center text-forest-500 disabled:text-gray-300"
                    >
                      <Minus size={18} aria-hidden="true" />
                    </button>
                    <input
                      id="bk-pax"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={100}
                      aria-labelledby="bk-pax-label"
                      value={passengers}
                      onChange={(e) => setPassengers(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                      className="h-12 w-14 border-x border-gray-300 text-center text-xl font-semibold tabular-nums text-gray-900 [appearance:textfield] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-forest-400 [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      onClick={() => setPassengers((n) => Math.min(100, n + 1))}
                      aria-label={dict.trip.paxMore}
                      className="flex size-12 items-center justify-center text-forest-500"
                    >
                      <Plus size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>

              </div>
            )}

            {step === 1 && (
              <div>
                <h2 ref={headingRef} tabIndex={-1} className="text-[28px] font-bold leading-tight text-balance text-forest-500 outline-none">
                  {dict.route.heading}
                </h2>
                <p className="mt-2 text-[17px] leading-relaxed text-pretty text-gray-700">{dict.route.lead}</p>

                {detailed ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setMode("simple")}
                      className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-forest-500 underline-offset-4 hover:underline"
                    >
                      <ArrowLeft size={18} aria-hidden="true" /> {dict.route.slots.simpleCta}
                    </button>
                    <div id="bk-route" tabIndex={-1} className="outline-none">
                      <PlanBoard
                        dict={dict.route}
                        locale={locale}
                        stops={ordered}
                        days={days}
                        startDate={startDate}
                        dayStarts={dayStarts}
                        plan={plan}
                        legs={route?.legs ?? null}
                        roundTrip={roundTrip}
                        routing={routing}
                        onDayStart={(d, t) => (d === 1 ? setStartTime(t) : setLaterStarts((prev) => ({ ...prev, [d]: t })))}
                        onAddToDay={(d) => setPicker({ kind: "day", day: d })}
                        onReorder={setPoints}
                        onChange={updatePoint}
                        onRemove={removePoint}
                        onInsertAfter={insertAfter}
                      />
                    </div>
                    {err("points") && <FieldError id="bk-route" text={err("points")!} />}
                  </>
                ) : (
                  <RouteSlots
                    dict={dict.route}
                    stops={ordered}
                    roundTrip={roundTrip}
                    days={days}
                    leaveText={
                      startDate ? interpolate(dict.route.slots.leave, { date: shortDate(startDate), time: startTime }) : ""
                    }
                    service={service}
                    onService={setService}
                    returnTime={returnTime}
                    onReturnTime={setReturnTime}
                    onPickPickup={() => setPicker({ kind: "pickup" })}
                    onAddDest={() => setPicker({ kind: "dest" })}
                    onMove={movePoint}
                    onRemove={removePoint}
                    onDetailed={() => setMode("detailed")}
                    error={err("points")}
                    errorId="bk-route"
                  />
                )}

                {densityText && (
                  <div
                    id="bk-dense"
                    tabIndex={-1}
                    role={density === "impossible" ? "alert" : "status"}
                    className={`mt-5 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-3 rounded-2xl border p-4 text-base leading-relaxed outline-none ${
                      density === "impossible"
                        ? "border-red-300 bg-red-50 text-red-800"
                        : "border-lemon-600 bg-lemon-50 text-gray-900"
                    }`}
                  >
                    <Info size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                    <p>{densityText}</p>
                    {roundTrip && startDate && (
                      <button
                        type="button"
                        onClick={addDay}
                        className="col-start-2 min-h-11 justify-self-start rounded-xl bg-white px-4 font-semibold text-forest-500 shadow-[0_1px_3px_rgb(10_60_35/0.18)] hover:bg-forest-50"
                      >
                        + {dict.route.dense.addDay}
                      </button>
                    )}
                  </div>
                )}

                <div ref={mapRef} className="mt-6 scroll-mt-28">
                  {mapPick && (
                    <div className="mb-2 flex items-center gap-3 rounded-xl bg-lemon-100 px-4 py-2.5 text-[15px] font-semibold text-forest-500" role="status">
                      <MapPin size={18} className="shrink-0" aria-hidden="true" />
                      <span className="flex-1">
                        {mapPick.kind === "pickup" ? dict.route.picker.onMapPickup : dict.route.picker.onMapDest}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMapPick(null)}
                        className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 hover:bg-lemon-200"
                      >
                        <X size={16} aria-hidden="true" /> {dict.route.picker.cancel}
                      </button>
                    </div>
                  )}
                  <div className="relative">
                    <RouteMap
                      points={mapPoints}
                      line={route?.line ?? null}
                      roundTrip={roundTrip}
                      onPick={onMapTap}
                      label={dict.route.mapLabel}
                      expanded={mapOpen}
                      picking={!!mapPick}
                    />
                    <button
                      type="button"
                      onClick={() => setMapOpen((o) => !o)}
                      className="absolute bottom-2 right-2 z-[500] inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-white/95 px-3 text-[15px] font-semibold text-forest-500 shadow-[0_2px_6px_rgb(10_60_35/0.2)]"
                    >
                      {mapOpen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
                      {mapOpen ? dict.route.mapCollapse : dict.route.mapExpand}
                    </button>
                  </div>
                </div>

                <div aria-live="polite" className="mt-3 text-[15px]">
                  {notice && <p className="text-amber-800">{notice}</p>}
                  {routing && <p className="text-gray-600">{dict.route.calculating}</p>}
                  {!routing && route && (
                    <p className="font-semibold text-forest-500">
                      {interpolate(dict.route.distance, {
                        km: formatNumber(route.km, locale),
                        hours: formatNumber(route.hours, locale),
                      })}
                    </p>
                  )}
                  {!routing && route?.approximate && <p className="mt-1 text-amber-800">{dict.route.approximate}</p>}
                  {chosen && <p className="mt-1 text-sm text-gray-600">{dict.summary.disclaimerShort}</p>}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 ref={headingRef} tabIndex={-1} className="text-[28px] font-bold leading-tight text-balance text-forest-500 outline-none">
                  {dict.vehicle.heading}
                </h2>
                <p className="mt-2 text-[17px] leading-relaxed text-pretty text-gray-700">{dict.vehicle.lead}</p>
                <fieldset id="bk-vehicle" tabIndex={-1} className="mt-5 min-w-0 outline-none" {...described("vehicle")}>
                  <legend className="sr-only">{dict.vehicle.heading}</legend>
                  <ul className="grid gap-2.5">
                    {[suggested, ...fitting, ...tooSmall].map((id, k) => (
                      <li key={id}>
                        {k === 1 + fitting.length && tooSmall.length > 0 && (
                          <p className="mb-2.5 mt-4 text-[15px] font-semibold text-gray-700">
                            {interpolate(dict.vehicle.smaller, { n: passengers })}
                          </p>
                        )}
                        <VehicleRow
                          id={id}
                          dict={dict}
                          selected={vehicle === id}
                          fits={vehicleCapacity[id] >= passengers}
                          badge={id === suggested ? dict.vehicle.suggested : undefined}
                          price={estimates ? moneyRange(estimates[id]) : ""}
                          priceShort={estimates ? moneyShort(estimates[id]) : ""}
                          onSelect={() => setVehicle(id)}
                        />
                      </li>
                    ))}
                  </ul>
                </fieldset>
                {err("vehicle") && <FieldError id="bk-vehicle" text={err("vehicle")!} />}
                <p className="mt-4 flex gap-2 text-[15px] text-gray-700">
                  <Info size={18} className="shrink-0 text-forest-400" aria-hidden="true" />
                  {dict.summary.disclaimerShort}
                </p>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 ref={headingRef} tabIndex={-1} className="text-[28px] font-bold leading-tight text-balance text-forest-500 outline-none">
                  {dict.contact.heading}
                </h2>
                <p className="mt-2 text-[17px] leading-relaxed text-pretty text-gray-700">{dict.contact.lead}</p>
                <div className="mt-5 grid gap-4">
                  <div>
                    <label htmlFor="bk-name" className={labelClass}>
                      {dict.contact.nameLabel} <span aria-hidden="true" className="text-red-600">*</span>
                    </label>
                    <input
                      id="bk-name"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={dict.contact.namePlaceholder}
                      className={inputClass(!!err("name"))}
                      {...described("name")}
                    />
                    {err("name") && <FieldError id="bk-name" text={err("name")!} />}
                  </div>
                  <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2">
                    <legend className="mb-2 text-[15px] text-gray-700">
                      <span aria-hidden="true" className="text-red-600">* </span>
                      {dict.contact.oneOfHint}
                    </legend>
                    <div>
                      <label htmlFor="bk-phone" className={labelClass}>
                        {dict.contact.phoneLabel}
                      </label>
                      <input
                        id="bk-phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={dict.contact.phonePlaceholder}
                        className={inputClass(!!err("phone"))}
                        {...described("phone")}
                      />
                      {err("phone") && <FieldError id="bk-phone" text={err("phone")!} />}
                    </div>
                    <div>
                      <label htmlFor="bk-email" className={labelClass}>
                        {dict.contact.emailLabel}
                      </label>
                      <input
                        id="bk-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={dict.contact.emailPlaceholder}
                        className={inputClass(!!err("email"))}
                        {...described("email")}
                      />
                      {err("email") && <FieldError id="bk-email" text={err("email")!} />}
                    </div>
                  </fieldset>
                  <div>
                    <label htmlFor="bk-note" className={labelClass}>
                      {dict.contact.noteLabel}
                    </label>
                    <textarea
                      id="bk-note"
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder={dict.contact.notePlaceholder}
                      className={`${inputClass()} py-3`}
                    />
                  </div>
                  {/* Honeypot: hidden from people, filled by bots. */}
                  <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
                    <label>
                      Website
                      <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                    </label>
                  </div>
                  <p className="text-sm text-gray-600">
                    {dict.contact.consent}{" "}
                    <Link href={privacyHref} className="text-forest-500 underline">
                      {dict.contact.consentLink}
                    </Link>
                    .
                  </p>
                </div>
              </div>
            )}

            {sendError && (
              <p id="bk-send-error" role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-[15px] font-medium text-red-800">
                {sendError}
              </p>
            )}
          </div>

          {/* One bottom bar: the estimate, Call/Zalo and the way forward, always in thumb reach. */}
          <div className="sticky bottom-0 z-[600] rounded-b-2xl border-t border-gray-200 bg-white/95 px-4 py-3 backdrop-blur md:px-8">
            {step > 0 && (
              <p className={`mb-2 flex items-baseline justify-between gap-3 text-[15px] ${wideBoard ? "" : "lg:hidden"}`} aria-hidden="true">
                {chosen ? (
                  <>
                    <span className="min-w-0 truncate text-gray-600">
                      <span className="sm:hidden">{dict.summary.estimate}</span>
                      <span className="hidden sm:inline">{interpolate(dict.summary.estimateFor, { vehicle: dict.vehicle.names[priced] })}</span>
                    </span>
                    <strong className="shrink-0 tabular-nums text-forest-500">{moneyRange(chosen)}</strong>
                  </>
                ) : (
                  <span className="text-gray-600">{routing ? dict.route.calculating : dict.summary.estimateEmpty}</span>
                )}
              </p>
            )}
            <div className="flex items-center gap-2">
              {step > 0 && (
                <button
                  type="button"
                  onClick={goBack}
                  className="min-h-12 shrink-0 rounded-xl border border-gray-300 px-4 font-semibold text-gray-800 hover:bg-gray-50"
                >
                  {dict.back}
                </button>
              )}
              {callLink(true)}
              {zaloLink(true)}
              <button
                type="submit"
                disabled={sending || (step === 1 && ordered.length >= 2 && !canLeaveRoute)}
                className="min-h-12 min-w-0 flex-1 rounded-xl bg-forest-500 px-4 py-2 font-bold leading-tight text-white hover:bg-forest-600 disabled:opacity-60 sm:ml-auto sm:min-w-44 sm:flex-none"
              >
                {step === 3 ? (sending ? dict.contact.submitting : dict.contact.submit) : dict.next}
              </button>
            </div>
          </div>
        </form>

        {/* On phones the bottom bar carries the estimate; the full summary shows for the final review. */}
        <div className={`lg:sticky lg:top-[110px] ${step === 3 ? "" : "hidden lg:block"} ${wideBoard ? "lg:hidden" : ""}`}>
          {summary}
        </div>
      </div>

      {/* Outside the wizard <form>: the picker has a search form of its own. */}
      <PlacePicker
        dict={dict.route}
        locale={locale}
        title={pickerTitle(picker)}
        groups={picker ? pickerGroups(picker) : []}
        chosen={ordered}
        onPick={onPicked}
        onPickOnMap={startMapPick}
        onClose={() => setPicker(null)}
      />
    </section>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-3">
      <dt className="text-gray-600">{label}</dt>
      <dd className="break-words font-medium text-gray-900">{value}</dd>
    </div>
  );
}

function FieldError({ id, text, className = "" }: { id: string; text: string; className?: string }) {
  return (
    <p id={`${id}-msg`} className={`mt-1.5 text-[15px] font-medium text-red-700 ${className}`}>
      {text}
    </p>
  );
}

/**
 * One vehicle as a row: name and seats, price. Rows line up like a
 * price list, so comparing vehicles is a glance down one column.
 */
function VehicleRow({
  id,
  dict,
  selected,
  fits,
  badge,
  price,
  priceShort,
  onSelect,
}: {
  id: VehicleId;
  dict: Dictionary["booking"];
  selected: boolean;
  fits: boolean;
  badge?: string;
  price: string;
  priceShort: string;
  onSelect: () => void;
}): ReactNode {
  return (
    <label
      className={`flex min-h-[76px] cursor-pointer items-center gap-4 rounded-2xl border-2 px-3 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest-400 sm:gap-5 sm:px-5 ${
        selected ? "border-forest-500 bg-forest-50" : "border-gray-200 bg-white hover:border-forest-300"
      } ${fits ? "" : "opacity-75"}`}
    >
      <input type="radio" name="vehicle" value={id} checked={selected} onChange={onSelect} className="sr-only" />
      <span
        aria-hidden="true"
        className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-forest-500 bg-forest-500 text-white" : "border-gray-300 bg-white"
        }`}
      >
        {selected && <Check size={14} strokeWidth={3} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-lg font-bold leading-tight text-gray-900">{dict.vehicle.names[id]}</span>
          {badge && (
            <span className="rounded-full bg-lemon-500 px-2.5 py-0.5 text-sm font-semibold text-forest-500">{badge}</span>
          )}
        </span>
        <span className="mt-0.5 block text-[15px] text-gray-700">
          {interpolate(dict.vehicle.capacity, { n: vehicleCapacity[id] })}
        </span>
        <span className="mt-1 block text-[17px] font-bold tabular-nums text-forest-500 sm:hidden" aria-label={price}>
          {priceShort}
        </span>
      </span>
      <span className="hidden shrink-0 text-right text-lg font-bold tabular-nums text-forest-500 sm:block">{price}</span>
    </label>
  );
}
