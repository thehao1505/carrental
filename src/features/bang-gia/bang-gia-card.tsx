import Image from "next/image";
import Link from "next/link";
import { formatNumber, interpolate, type Locale } from "@/lib/i18n";
import type { Dictionary } from "@/lib/i18n/types";
import { formatPriceCell, type PriceCell } from "./price-format";
import { priceTables } from "./price-tables";

type PriceTableCopy = Dictionary["pricing"]["tables"][number];

type PriceTableProps = {
  table: PriceTableCopy;
  prices: PriceCell[][];
  format: Dictionary["pricing"]["priceFormat"];
  locale: Locale;
};

function PriceTable({ table, prices, format, locale }: PriceTableProps) {
  // Labels and prices are kept in separate files; a row added to one and not
  // the other would shift every price below it onto the wrong route.
  if (prices.length !== table.rows.length) {
    throw new Error(
      `Price table "${table.h2}" has ${table.rows.length} label rows but ${prices.length} price rows`,
    );
  }
  const rows = table.rows.map((labels, i) => [
    ...labels,
    ...prices[i].map((cell) => formatPriceCell(cell, format, locale)),
  ]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-forest-600 mb-4">{table.h2}</h2>
      <div className="overflow-x-auto">
        <table className="w-full table-auto border border-gray-200 shadow-sm">
          <thead className="bg-moss-100 text-moss-700">
            <tr>
              {table.headers.map((header) => (
                <th key={header} className="py-2 px-3 text-center">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="text-gray-700">
            {rows.map((row, i) => (
              <tr key={i} className="border-t">
                {row.map((cell, j) => (
                  <td
                    key={j}
                    className="py-2 px-3 whitespace-nowrap text-center"
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-gray-600 mt-4 italic">{table.note}</p>
      </div>
    </div>
  );
}

/**
 * Values for the `{name}` tokens in `pricing.summary.body`, read from the same
 * price tables the page renders, so the summary can't drift from them.
 * Positions are [table, row, column]; see the table order in price-tables.ts.
 */
function summaryValues(
  format: Dictionary["pricing"]["priceFormat"],
  locale: Locale,
): Record<string, string> {
  const at = (t: number, r: number, c: number): PriceCell => {
    const cell = priceTables[t]?.[r]?.[c];
    if (cell === undefined) {
      throw new Error(`Price summary refers to a missing cell [${t}][${r}][${c}]`);
    }
    return cell;
  };
  const price = (t: number, r: number, c: number) =>
    formatPriceCell(at(t, r, c), format, locale);
  // The per-km table runs from the dearest rate (0-50km, one way; row 0) to
  // the cheapest (over 100km, return; row 5). The low end is shown as a bare
  // number so the range reads "7.000–13.000đ/km".
  const kmLow = (c: number) => {
    const cell = at(1, 5, c);
    if (typeof cell !== "object" || !("perKm" in cell)) {
      throw new Error(`Price summary expected a per-km rate at [1][5][${c}]`);
    }
    return formatNumber(cell.perKm, locale);
  };

  return {
    airport4: price(0, 0, 0),
    airport16: price(0, 0, 2),
    city4: price(2, 1, 0),
    city16: price(2, 1, 2),
    buonDon4: price(2, 4, 0),
    buonDon16: price(2, 4, 2),
    dalat4: price(2, 13, 0),
    dalat16: price(2, 13, 2),
    km4: kmLow(0),
    km4max: price(1, 0, 0),
    km16: kmLow(2),
    km16max: price(1, 0, 2),
    coach29: price(3, 2, 0),
    coach45: price(3, 2, 1),
  };
}

type BangGiaCardProps = {
  dict: Dictionary["pricing"];
  contactHref: string;
  locale: Locale;
};

export function BangGiaCard({ dict, contactHref, locale }: BangGiaCardProps) {
  if (dict.tables.length !== priceTables.length) {
    throw new Error(
      `Pricing has ${dict.tables.length} tables of copy but ${priceTables.length} of prices`,
    );
  }
  const tables = dict.tables.map((table, i) => (
    <PriceTable
      key={table.h2}
      table={table}
      prices={priceTables[i]}
      format={dict.priceFormat}
      locale={locale}
    />
  ));

  return (
    <div className="text-gray-800">
      {/* Hero */}
      <section className="relative h-[300px] w-full">
        <Image
          src="/images/daklak-museum.webp"
          alt={dict.hero.imageAlt}
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
          <h1 className="text-4xl md:text-5xl text-white font-bold text-center px-4">
            {dict.hero.h1}
          </h1>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-16 pt-12 mb-6">
        {/* Answer-first summary: the figures a searcher (or an AI answer)
            needs before the tables. */}
        <div
          className="bg-forest-50 border border-forest-100 rounded-2xl px-6 py-5 mb-10"
          data-testid="price-summary"
        >
          <p className="font-bold text-forest-700 text-base mb-1">
            {dict.summary.label}
          </p>
          <p className="text-gray-800 text-[15px] leading-relaxed">
            {interpolate(dict.summary.body, summaryValues(dict.priceFormat, locale))}
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-forest-600">
            {dict.intro.h2}
          </h2>
          <p className="text-gray-700 mb-3">{dict.intro.lead}</p>
          <ul className="list-disc pl-5 space-y-3 text-gray-700 mb-4">
            {dict.intro.factors.map((factor) => (
              <li key={factor}>{factor}</li>
            ))}
          </ul>
          <p className="mb-4">{dict.intro.example}</p>
          <p>{dict.intro.advice}</p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-16 space-y-16">
        {tables.slice(0, -1)}

        {/* The last table carries the quote CTA underneath it. */}
        <div>
          {tables[tables.length - 1]}
          <div className="mt-4">
            <Link
              href={contactHref}
              className="inline-block bg-forest-500 text-lemon-500 px-6 py-2.5 rounded-full text-base font-semibold hover:bg-forest-600 transition motion-safe:hover:scale-105"
            >
              {dict.quoteCta}
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-16 space-y-4">
        <h2 className="text-2xl font-bold text-forest-600 mb-4">
          {dict.drivers.h2}
        </h2>
        {dict.drivers.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-16 space-y-4">
        <h2 className="text-2xl font-bold text-forest-600 mb-4">
          {dict.fleet.h2}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <p>{dict.fleet.body}</p>
          </div>
          <div>
            <Image
              src="/images/hyundai-tucson.webp"
              alt={dict.fleet.imageAlt}
              width={500}
              height={300}
              className="rounded-xl shadow-md w-[500px] h-[200px] object-contain"
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="text-center pb-16">
        <h2 className="text-2xl font-bold text-forest-600 mb-3">
          {dict.cta.h2}
        </h2>
        <p className="mb-6 text-gray-600">{dict.cta.body}</p>
        <Link
          href={contactHref}
          className="inline-block bg-forest-500 text-lemon-500 px-8 py-3 rounded-full text-lg font-semibold hover:bg-forest-600 transition motion-safe:hover:scale-105"
        >
          {dict.cta.button}
        </Link>
      </section>
    </div>
  );
}
