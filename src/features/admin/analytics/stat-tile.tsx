import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export type Delta = { text: string; direction: "up" | "down" | "flat"; good: boolean | null };

type Props = {
  label: string;
  value: string;
  /** Change vs the previous period, already signed; null hides it. */
  delta?: Delta | null;
  hint?: string;
};

/** label · value · delta, per the dataviz stat tile contract. */
export function StatTile({ label, value, delta, hint }: Props) {
  const Icon = delta?.direction === "up" ? ArrowUpRight : delta?.direction === "down" ? ArrowDownRight : null;
  const tone = delta?.good == null ? "text-gray-500" : delta.good ? "text-emerald-700" : "text-red-700";
  return (
    <div className="rounded-xl bg-white p-4 ring-1 ring-black/5">
      <p className="text-sm text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-gray-900 sm:text-3xl">{value}</p>
      {delta && (
        <p className={`mt-1 flex items-center gap-0.5 text-xs ${tone}`}>
          {Icon && <Icon className="size-3.5" aria-hidden="true" />}
          {delta.text}
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}
