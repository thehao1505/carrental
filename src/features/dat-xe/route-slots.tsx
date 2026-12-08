"use client";

import type { ReactNode } from "react";
import { ArrowDown, ArrowUp, CalendarRange, ChevronRight, Flag, MapPin, Plus, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/types";
import type { Service } from "./estimate";
import type { Stop } from "./plan-board";

type Props = {
  dict: Dictionary["booking"]["route"];
  stops: Stop[];
  roundTrip: boolean;
  days: number;
  leaveText: string;
  service: Service;
  onService: (s: Service) => void;
  returnTime: string;
  onReturnTime: (t: string) => void;
  onPickPickup: () => void;
  onAddDest: () => void;
  onMove: (index: number, dir: -1 | 1) => void;
  onRemove: (id: string) => void;
  onDetailed: () => void;
  /** Field error shown under the slots, and the id the wizard focuses on it. */
  error?: string;
  errorId: string;
};

/**
 * The two questions of the route step, answered in place: where from, where
 * to. Tapping a slot opens the place picker; the answer lands in the slot the
 * visitor tapped, so the result is always where they are looking.
 */
export default function RouteSlots(props: Props) {
  const { dict, stops, roundTrip, days, error, errorId } = props;
  const s = dict.slots;
  const pickup = stops[0];
  const dests = stops.slice(1);

  return (
    <div className="mt-5 space-y-5">
      <div>
        <p className="mb-2 text-lg font-bold text-gray-900">{s.pickupLabel}</p>
        <button
          type="button"
          id={!pickup ? errorId : undefined}
          onClick={props.onPickPickup}
          aria-invalid={!pickup && error ? true : undefined}
          aria-describedby={!pickup && error ? `${errorId}-msg` : undefined}
          className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-colors ${
            pickup
              ? "border-forest-500 bg-forest-50"
              : error
                ? "border-red-600 bg-red-50/40"
                : "border-dashed border-forest-300 bg-white hover:border-forest-500 hover:bg-forest-50"
          }`}
        >
          <Badge first>A</Badge>
          <span className="min-w-0 flex-1">
            {pickup ? (
              <>
                <span className="block font-semibold text-gray-900">{pickup.name}</span>
                {props.leaveText && <span className="block text-[15px] text-forest-500">{props.leaveText}</span>}
              </>
            ) : (
              <span className="block font-semibold text-forest-500">{s.pickupEmpty}</span>
            )}
          </span>
          <span className="shrink-0 text-[15px] font-semibold text-forest-500">
            {pickup ? s.change : <ChevronRight size={20} aria-hidden="true" />}
          </span>
        </button>
      </div>

      <div>
        <p className="mb-2 text-lg font-bold text-gray-900">{s.destLabel}</p>
        {dests.length > 0 && (
          <ol className="mb-2 space-y-2">
            {dests.map((stop, k) => {
              const i = k + 1;
              return (
                <li
                  key={stop.id}
                  className="flex items-center gap-3 rounded-2xl border-2 border-forest-500 bg-forest-50 py-2 pl-4 pr-1.5"
                >
                  <Badge>{i}</Badge>
                  <span className="min-w-0 flex-1 font-semibold text-gray-900">{stop.name}</span>
                  <span className="flex shrink-0">
                    {dests.length > 1 && (
                      <>
                        <IconButton label={dict.moveUp} disabled={i === 1} onClick={() => props.onMove(i, -1)}>
                          <ArrowUp size={18} />
                        </IconButton>
                        <IconButton label={dict.moveDown} disabled={i === stops.length - 1} onClick={() => props.onMove(i, 1)}>
                          <ArrowDown size={18} />
                        </IconButton>
                      </>
                    )}
                    <IconButton label={dict.remove} onClick={() => props.onRemove(stop.id)}>
                      <X size={18} />
                    </IconButton>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        <button
          type="button"
          id={pickup && dests.length === 0 ? errorId : undefined}
          onClick={props.onAddDest}
          aria-invalid={pickup && dests.length === 0 && error ? true : undefined}
          aria-describedby={pickup && dests.length === 0 && error ? `${errorId}-msg` : undefined}
          className={`flex w-full items-center gap-3 rounded-2xl border-2 border-dashed px-4 text-left font-semibold text-forest-500 transition-colors hover:border-forest-500 hover:bg-forest-50 ${
            dests.length === 0 ? "min-h-16" : "min-h-12"
          } ${pickup && dests.length === 0 && error ? "border-red-600 bg-red-50/40" : "border-forest-300"}`}
        >
          {dests.length === 0 ? <MapPin size={20} aria-hidden="true" /> : <Plus size={20} aria-hidden="true" />}
          {dests.length === 0 ? s.destEmpty : s.addAnother}
        </button>
        {roundTrip && dests.length > 0 && (
          <p className="mt-2 flex items-center gap-2 px-1 text-[15px] text-gray-700">
            <Flag size={15} className="text-forest-400" aria-hidden="true" /> {dict.backToPickup}
          </p>
        )}
        {error && (
          <p id={`${errorId}-msg`} className="mt-2 text-[15px] font-medium text-red-700">
            {error}
          </p>
        )}
      </div>

      {roundTrip && days > 1 && dests.length > 0 && (
        <fieldset className="min-w-0">
          <legend className="mb-2 text-lg font-bold text-gray-900">{s.serviceLabel}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(["withCar", "dropPick"] as const).map((v) => (
              <label
                key={v}
                className={`flex cursor-pointer gap-3 rounded-2xl border-2 p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-forest-400 ${
                  props.service === v ? "border-forest-500 bg-forest-50" : "border-gray-200 hover:border-forest-200"
                }`}
              >
                <input
                  type="radio"
                  name="service"
                  checked={props.service === v}
                  onChange={() => props.onService(v)}
                  className="mt-1 size-4 accent-forest-500"
                />
                <span>
                  <span className="block font-semibold text-gray-900">{s[v]}</span>
                  <span className="block text-[15px] text-gray-600">{s[`${v}Hint`]}</span>
                </span>
              </label>
            ))}
          </div>
          <label className="mt-3 flex flex-wrap items-center gap-3 text-[15px] font-medium text-gray-800">
            {s.returnTime}
            <input
              type="time"
              value={props.returnTime}
              onChange={(e) => props.onReturnTime(e.target.value)}
              className="min-h-11 rounded-xl border border-gray-300 bg-white px-3 text-[17px]"
            />
          </label>
        </fieldset>
      )}

      {stops.length >= 2 && (
        <button
          type="button"
          onClick={props.onDetailed}
          className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-pale-500 px-4 text-left hover:bg-forest-50"
        >
          <CalendarRange size={20} className="shrink-0 text-forest-500" aria-hidden="true" />
          <span className="flex-1">
            <span className="block text-[15px] text-gray-700">{s.detailedPrompt}</span>
            <span className="block font-semibold text-forest-500">{s.detailedCta}</span>
          </span>
          <ChevronRight size={20} className="text-forest-500" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function Badge({ first, children }: { first?: boolean; children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={`flex size-8 shrink-0 items-center justify-center rounded-full text-[15px] font-bold ${
        first ? "bg-forest-500 text-lemon-500" : "bg-lemon-500 text-forest-500"
      }`}
    >
      {children}
    </span>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-xl text-gray-600 hover:bg-white hover:text-forest-500 disabled:opacity-30"
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
