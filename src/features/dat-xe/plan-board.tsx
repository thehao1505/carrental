"use client";

import { Fragment, type ReactNode, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CarFront, Clock, Flag, GripVertical, Info, Moon, Pencil, Plus, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";
import { intlLocale, type Locale } from "@/lib/i18n/config";
import { formatNumber } from "@/lib/i18n/format";
import { interpolate } from "@/lib/i18n/interpolate";
import { endClock, STAY_OPTIONS, type Leg, type Schedule } from "./itinerary";
import NearbyPanel, { NEARBY_STAY } from "./nearby-panel";

export type Stop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** 1-based day of the trip. */
  day: number;
  /** Minutes at this stop. */
  stay: number;
  /** Visitor's own arrival time, HH:MM, or "". */
  arrive: string;
  note: string;
};

type Columns = Record<number, string[]>;

type Props = {
  dict: Dictionary["booking"]["route"];
  locale: Locale;
  /** Ordered by day. */
  stops: Stop[];
  days: number;
  startDate: string;
  dayStarts: string[];
  plan: Schedule;
  legs: Leg[] | null;
  roundTrip: boolean;
  routing: boolean;
  onDayStart: (day: number, time: string) => void;
  /** Opens the place picker for a day. */
  onAddToDay: (day: number) => void;
  /** New order, with each stop's `day` updated. */
  onReorder: (stops: Stop[]) => void;
  onChange: (id: string, patch: Partial<Stop>) => void;
  onRemove: (id: string) => void;
  onInsertAfter: (afterId: string, place: Omit<Stop, "id">) => void;
};

const columnId = (day: number) => `day-${day}`;
const dayFromColumnId = (id: UniqueIdentifier) => {
  const m = /^day-(\d+)$/.exec(String(id));
  return m ? Number(m[1]) : null;
};

function toColumns(stops: Stop[], days: number): Columns {
  const cols: Columns = {};
  for (let d = 1; d <= days; d++) cols[d] = [];
  for (const s of stops) (cols[Math.min(Math.max(1, s.day), days)] ??= []).push(s.id);
  return cols;
}

const inputClass =
  "w-full px-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-forest-400 text-gray-900 text-[15px] bg-white placeholder:text-gray-600";

export default function PlanBoard(props: Props) {
  const { dict, locale, stops, days, startDate, dayStarts, plan, legs, roundTrip, routing } = props;
  const p = dict.plan;
  const [dragCols, setDragCols] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);

  const byId = useMemo(() => new Map(stops.map((s) => [s.id, s])), [stops]);
  const indexOf = useMemo(() => new Map(stops.map((s, i) => [s.id, i])), [stops]);
  const columns = dragCols ?? toColumns(stops, days);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const dayLabel = (d: number) => interpolate(p.day, { n: d });
  const dateLabel = (d: number) => {
    if (!startDate) return "";
    const date = new Date(`${startDate}T00:00:00`);
    date.setDate(date.getDate() + d - 1);
    return new Intl.DateTimeFormat(intlLocale[locale], { weekday: "short", day: "numeric", month: "numeric" }).format(date);
  };
  const duration = (min: number) => {
    const h = Math.floor(min / 60);
    const m = min % 60;
    return [h ? interpolate(p.hours, { h }) : "", m ? interpolate(p.minutes, { m }) : ""].filter(Boolean).join(" ");
  };
  const legText = (leg: Leg | undefined | null, template: string) =>
    leg ? interpolate(template, { km: formatNumber(leg.km, locale), time: duration(leg.minutes) }) : "";

  const findColumn = (id: UniqueIdentifier, cols: Columns): number | null => {
    const asColumn = dayFromColumnId(id);
    if (asColumn !== null) return asColumn;
    for (const [d, ids] of Object.entries(cols)) if (ids.includes(String(id))) return Number(d);
    return null;
  };

  const commit = (cols: Columns) => {
    const next: Stop[] = [];
    for (let d = 1; d <= days; d++) for (const id of cols[d] ?? []) next.push({ ...byId.get(id)!, day: d });
    props.onReorder(next);
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id));
    setDragCols(toColumns(stops, days));
    setEditing(null);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over || !dragCols) return;
    const from = findColumn(active.id, dragCols);
    const to = findColumn(over.id, dragCols);
    if (from === null || to === null || from === to) return;
    const overIndex = dragCols[to].indexOf(String(over.id));
    const insertAt = overIndex >= 0 ? overIndex : dragCols[to].length;
    setDragCols({
      ...dragCols,
      [from]: dragCols[from].filter((id) => id !== active.id),
      [to]: [...dragCols[to].slice(0, insertAt), String(active.id), ...dragCols[to].slice(insertAt)],
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    let cols = dragCols ?? toColumns(stops, days);
    if (over) {
      const col = findColumn(active.id, cols);
      if (col !== null && findColumn(over.id, cols) === col) {
        const ids = cols[col];
        const from = ids.indexOf(String(active.id));
        const to = ids.indexOf(String(over.id));
        if (from >= 0 && to >= 0 && from !== to) cols = { ...cols, [col]: arrayMove(ids, from, to) };
      }
      commit(cols);
    }
    setDragCols(null);
    setActiveId(null);
  };

  const nameOf = (id: UniqueIdentifier) => byId.get(String(id))?.name ?? "";
  const dayOfOver = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return "";
    const d = findColumn(id, columns);
    return d ? dayLabel(d) : "";
  };

  const active = activeId ? byId.get(activeId) : null;
  const lastIndex = stops.length - 1;
  const singleColumn = days === 1;

  return (
    <div className="mt-5">
      <p className="mb-3 text-[15px] text-gray-700">{p.boardHint}</p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => {
          setDragCols(null);
          setActiveId(null);
        }}
        accessibility={{
          screenReaderInstructions: { draggable: p.dragInstructions },
          announcements: {
            onDragStart: ({ active: a }) => interpolate(p.dragStart, { name: nameOf(a.id) }),
            onDragOver: ({ active: a, over }) =>
              over ? interpolate(p.dragOver, { name: nameOf(a.id), day: dayOfOver(over.id) }) : undefined,
            onDragEnd: ({ active: a, over }) =>
              over ? interpolate(p.dragEnd, { name: nameOf(a.id), day: dayOfOver(over.id) }) : undefined,
            onDragCancel: ({ active: a }) => interpolate(p.dragCancel, { name: nameOf(a.id) }),
          },
        }}
      >
        <div
          className={
            singleColumn
              ? "grid"
              : "flex flex-col gap-4 md:flex-row md:gap-3 md:overflow-x-auto md:pb-3 md:snap-x"
          }
        >
          {Array.from({ length: days }, (_, k) => k + 1).map((d) => {
            const ids = columns[d] ?? [];
            return (
              <DayColumn
                key={d}
                day={d}
                ids={ids}
                wide={singleColumn}
                title={dayLabel(d)}
                date={dateLabel(d)}
                startLabel={p.startLabel}
                startValue={dayStarts[d - 1] ?? ""}
                onStart={(t) => props.onDayStart(d, t)}
                emptyText={p.emptyDay}
                addLabel={p.addToDay}
                alert={(() => {
                  const l = dragCols ? undefined : plan.load.find((x) => x.day === d);
                  if (!l || l.level === "ok") return null;
                  const end = endClock(l.endMinutes);
                  const endText = end.nextDay ? interpolate(dict.dense.nextDay, { time: end.time }) : end.time;
                  return {
                    severe: l.level === "impossible",
                    text: interpolate(l.level === "impossible" ? dict.dense.dayImpossible : dict.dense.dayBusy, {
                      drive: duration(l.driveMinutes),
                      end: endText,
                    }),
                  };
                })()}
                onAdd={() => props.onAddToDay(d)}
                tail={
                  // A return trip whose last stop is on an earlier day drives home on the last day.
                  !dragCols && roundTrip && d === days && stops.length > 1 && stops[lastIndex].day < days ? (
                    <>
                      {legs?.[lastIndex] && (
                        <LegLine text={routing ? "…" : legText(legs[lastIndex], p.fromOvernight)} />
                      )}
                      <EndMarker
                        icon="flag"
                        text={plan.back ? interpolate(p.backAt, { time: plan.back.time }) : dict.backToPickup}
                      />
                    </>
                  ) : null
                }
              >
                {ids.map((id, k) => {
                  const stop = byId.get(id);
                  if (!stop) return null;
                  const i = indexOf.get(id) ?? 0;
                  const row = dragCols ? undefined : plan.rows[i];
                  const isLast = i === lastIndex;
                  const lastOfDay = k === ids.length - 1;
                  return (
                    <Fragment key={id}>
                      {!dragCols && k === 0 && row?.startsDay && legs?.[i - 1] && (
                        <LegLine text={routing ? "…" : legText(legs[i - 1], p.fromOvernight)} />
                      )}
                      {!dragCols && k > 0 && legs?.[i - 1] && (
                        <LegLine text={routing ? "…" : legText(legs[i - 1], p.leg)} />
                      )}
                      <SortableStop
                        stop={stop}
                        index={i}
                        dict={dict}
                        locale={locale}
                        days={days}
                        dayLabel={dayLabel}
                        row={row}
                        editing={editing === id}
                        onEdit={() => setEditing(editing === id ? null : id)}
                        onChange={(patch) => props.onChange(id, patch)}
                        onRemove={() => props.onRemove(id)}
                        onAdd={(place, kind) =>
                          props.onInsertAfter(id, {
                            name: place.name,
                            lat: place.lat,
                            lng: place.lng,
                            day: stop.day,
                            stay: NEARBY_STAY[kind],
                            arrive: "",
                            note: "",
                          })
                        }
                        duration={duration}
                      />
                      {!dragCols && lastOfDay && (!isLast || (roundTrip && stop.day < days)) && (
                        <EndMarker icon="moon" text={p.overnightAt} />
                      )}
                      {!dragCols && isLast && roundTrip && stops.length > 1 && stop.day >= days && (
                        <>
                          {legs?.[i] && <LegLine text={routing ? "…" : legText(legs[i], p.leg)} />}
                          <EndMarker
                            icon="flag"
                            text={plan.back ? interpolate(p.backAt, { time: plan.back.time }) : dict.backToPickup}
                          />
                        </>
                      )}
                      {!dragCols && isLast && !roundTrip && stops.length > 1 && <EndMarker icon="flag" text={p.endsHere} />}
                    </Fragment>
                  );
                })}
              </DayColumn>
            );
          })}
        </div>
        <DragOverlay>
          {active ? (
            <div className="rotate-1 rounded-xl border-2 border-forest-500 bg-white p-3 shadow-xl">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-gray-900">
                <GripVertical size={16} className="text-forest-400" aria-hidden="true" />
                {active.name}
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      {stops.length > 1 && <p className="mt-2 text-sm text-gray-600">{p.timesNote}</p>}
    </div>
  );
}

function DayColumn({
  day,
  ids,
  wide,
  title,
  date,
  startLabel,
  startValue,
  onStart,
  emptyText,
  addLabel,
  onAdd,
  tail,
  alert,
  children,
}: {
  day: number;
  ids: string[];
  wide: boolean;
  title: string;
  date: string;
  startLabel: string;
  startValue: string;
  onStart: (t: string) => void;
  emptyText: string;
  addLabel: string;
  onAdd: () => void;
  tail: ReactNode;
  alert: { severe: boolean; text: string } | null;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: columnId(day) });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${title} ${date}`}
      className={`flex flex-col rounded-2xl border p-3 transition-colors ${
        wide ? "" : "md:w-[290px] md:shrink-0 md:snap-start"
      } ${isOver ? "border-forest-400 bg-forest-50" : alert?.severe ? "border-red-400 bg-red-50/40" : "border-gray-200 bg-gray-50/60"}`}
    >
      <header className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h3 className="whitespace-nowrap text-[15px] font-bold text-forest-500">
          {title} <span className="font-medium text-gray-600">· {date}</span>
        </h3>
        <label className="flex items-center gap-1.5 whitespace-nowrap text-sm text-gray-600">
          {startLabel}
          <input
            type="time"
            value={startValue}
            onChange={(e) => onStart(e.target.value)}
            className="min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-[15px] text-gray-900"
          />
        </label>
      </header>
      {alert && (
        <p
          className={`mb-2 flex gap-2 rounded-xl border p-2.5 text-[15px] leading-snug ${
            alert.severe ? "border-red-300 bg-red-50 text-red-800" : "border-lemon-600 bg-lemon-50 text-gray-900"
          }`}
        >
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          {alert.text}
        </p>
      )}
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className="flex min-h-20 flex-1 flex-col">
          {ids.length === 0 ? (
            <li className="flex flex-1 items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-4 text-center text-sm text-gray-600">
              {emptyText}
            </li>
          ) : (
            children
          )}
          {tail}
        </ol>
      </SortableContext>
      <button
        type="button"
        onClick={onAdd}
        className="mt-2 flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-dashed border-forest-300 text-[15px] font-semibold text-forest-500 hover:border-forest-500 hover:bg-white"
      >
        <Plus size={16} aria-hidden="true" /> {addLabel}
      </button>
    </section>
  );
}

function SortableStop({
  stop,
  index,
  dict,
  locale,
  days,
  dayLabel,
  row,
  editing,
  onEdit,
  onChange,
  onRemove,
  onAdd,
  duration,
}: {
  stop: Stop;
  index: number;
  dict: Dictionary["booking"]["route"];
  locale: Locale;
  days: number;
  dayLabel: (d: number) => string;
  row: Schedule["rows"][number] | undefined;
  editing: boolean;
  onEdit: () => void;
  onChange: (patch: Partial<Stop>) => void;
  onRemove: () => void;
  onAdd: Parameters<typeof NearbyPanel>[0]["onAdd"];
  duration: (min: number) => string;
}) {
  const p = dict.plan;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: stop.id,
  });
  const first = index === 0;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-xl border bg-white p-2.5 ${isDragging ? "opacity-40" : ""} ${
        first ? "border-forest-300" : "border-gray-200"
      }`}
    >
      <div className="flex items-start gap-1.5">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={interpolate(p.dragHandle, { name: stop.name })}
          className="-ml-1 flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-gray-400 hover:bg-gray-100 hover:text-forest-500 active:cursor-grabbing"
        >
          <GripVertical size={18} aria-hidden="true" />
        </button>
        <span
          aria-hidden="true"
          className={`mt-1.5 flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
            first ? "bg-forest-500 text-lemon-500" : "bg-lemon-500 text-forest-500"
          }`}
        >
          {first ? "A" : index}
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-gray-600">
            {first ? dict.pickup : interpolate(dict.stop, { n: index })}
          </p>
          <p className="text-base font-semibold leading-snug text-gray-900">{stop.name}</p>
          {days > 1 && !first && (
            <label className="mt-1 inline-flex items-center gap-1 text-sm text-gray-600">
              <span className="sr-only">{p.moveToDay}</span>
              <select
                value={stop.day}
                onChange={(e) => onChange({ day: Number(e.target.value) })}
                className="min-h-9 rounded-lg border border-gray-300 bg-white px-2 text-sm font-semibold text-forest-500"
              >
                {Array.from({ length: days }, (_, k) => k + 1).map((d) => (
                  <option key={d} value={d}>
                    {dayLabel(d)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {row && (
            <p className="mt-1 flex flex-wrap items-center gap-x-1 text-sm text-forest-500">
              <Clock size={12} aria-hidden="true" />
              <strong className="tabular-nums">
                {first ? interpolate(p.pickupAt, { time: row.arrive }) : interpolate(p.arriveAt, { time: row.arrive })}
              </strong>
              {row.fixed && <span className="text-gray-600">({p.ownTime})</span>}
              {!first && stop.stay > 0 && (
                <span className="text-gray-700">
                  · {duration(stop.stay)}
                  {row.depart ? `, ${interpolate(p.departAt, { time: row.depart })}` : ""}
                </span>
              )}
            </p>
          )}
          {stop.note && !editing && <p className="mt-1 text-sm text-gray-700">↳ {stop.note}</p>}
        </div>
        <div className="flex shrink-0 flex-col">
          <button
            type="button"
            aria-label={p.edit}
            title={p.edit}
            aria-expanded={editing}
            onClick={onEdit}
            className={`flex size-10 items-center justify-center rounded-lg ${
              editing ? "bg-forest-500 text-white" : "text-gray-600 hover:bg-gray-100 hover:text-forest-500"
            }`}
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={dict.remove}
            title={dict.remove}
            onClick={onRemove}
            className="flex size-10 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-red-700"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {editing && (
        <div className="mt-2 grid gap-2 border-t border-gray-100 pt-2">
          {!first && (
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-semibold text-gray-700">
                {p.arriveLabel}
                <input
                  type="time"
                  value={stop.arrive}
                  onChange={(e) => onChange({ arrive: e.target.value })}
                  className={`${inputClass} mt-1`}
                />
              </label>
              <label className="block text-sm font-semibold text-gray-700">
                {p.stayLabel}
                <select
                  value={stop.stay}
                  onChange={(e) => onChange({ stay: Number(e.target.value) })}
                  className={`${inputClass} mt-1`}
                >
                  {STAY_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {p.stayOptions[String(m)]}
                    </option>
                  ))}
                </select>
              </label>
              <p className="col-span-2 -mt-1 text-[13px] text-gray-600">{p.arriveHint}</p>
            </div>
          )}
          <label className="block text-sm font-semibold text-gray-700">
            {p.noteLabel}
            <input
              value={stop.note}
              maxLength={200}
              onChange={(e) => onChange({ note: e.target.value })}
              placeholder={p.notePlaceholder}
              className={`${inputClass} mt-1`}
            />
          </label>
          <NearbyPanel dict={dict.nearby} locale={locale} at={stop} onAdd={onAdd} />
          <button
            type="button"
            onClick={onEdit}
            className="mt-1 min-h-9 justify-self-start rounded-lg bg-forest-500 px-4 text-[15px] font-semibold text-white"
          >
            {p.done}
          </button>
        </div>
      )}
    </li>
  );
}

function LegLine({ text }: { text: string }) {
  if (!text) return null;
  return (
    <li aria-hidden="true" className="flex items-center gap-1.5 py-1 pl-9 text-[13px] text-gray-600">
      <span className="h-4 border-l-2 border-dashed border-forest-200" />
      <CarFront size={12} className="text-forest-400" />
      {text}
    </li>
  );
}

function EndMarker({ icon, text }: { icon: "moon" | "flag"; text: string }) {
  const Icon = icon === "moon" ? Moon : Flag;
  return (
    <li className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-white/70 px-2.5 py-1.5 text-sm font-medium text-gray-700">
      <Icon size={13} className="text-forest-400" aria-hidden="true" />
      {text}
    </li>
  );
}
