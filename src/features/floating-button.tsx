"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { trackContact } from "@/features/visit-beacon";
import type { Dictionary } from "@/lib/i18n/types";
import { interpolate } from "@/lib/i18n/interpolate";
import { isBookingPath } from "@/lib/i18n/routes";

interface FloatingContactButtonsProps {
  dict: Dictionary["floating"];
  phoneNumber?: string;
  zaloNumber?: string;
}

export default function FloatingContactButtons({
  dict,
  phoneNumber = "0941437070",
  zaloNumber = "0941437070",
}: FloatingContactButtonsProps) {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // A desktop has nothing to dial a tel: link with, so its pill copies the number.
  const copy = async () => {
    trackContact("copy", "floating");
    try {
      await navigator.clipboard.writeText(phoneNumber);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  };

  // The booking wizard carries Call and Zalo in its own bottom bar; floating
  // buttons there would sit on top of the form's controls.
  if (isBookingPath(pathname)) return null;
  return (
    <div data-track="floating" className="fixed bottom-24 right-5 flex flex-col items-end gap-3 z-50">
      {/* Phone Button */}
      <div className="group flex items-center gap-3">
        {/* Copy pill — desktop only; hidden on mobile to avoid overlapping body text */}
        <button
          type="button"
          data-copy-phone
          onClick={copy}
          aria-label={interpolate(dict.copyAria, { phone: phoneNumber })}
          className={`hidden md:block pointer-events-none group-hover:pointer-events-auto focus-visible:pointer-events-auto group-hover:opacity-100 group-hover:translate-x-0 focus-visible:opacity-100 focus-visible:translate-x-0 transition-all duration-200 ease-out ${copied ? "opacity-100 translate-x-0" : "opacity-0 motion-safe:translate-x-2"}`}
        >
          <span className="relative block bg-gray-900/90 hover:bg-gray-900 text-white text-sm font-medium px-3 py-1.5 rounded-lg whitespace-nowrap shadow-lg text-left">
            <span aria-live="polite">{copied ? `✓ ${dict.copied}` : phoneNumber}</span>
            <span className="block text-[11px] font-normal text-white/70">{dict.copyHint}</span>
            <span className="absolute right-[-6px] top-1/2 -translate-y-1/2 border-4 border-transparent border-l-gray-900/90" />
          </span>
        </button>
        {/* Button */}
        <a
          href={`tel:${phoneNumber}`}
          aria-label={interpolate(dict.callAria, { phone: phoneNumber })}
          className="relative flex items-center justify-center w-14 h-14 bg-green-500 text-white rounded-full shadow-lg shadow-green-500/40 motion-safe:hover:scale-110 hover:shadow-green-500/60 transition-all duration-200"
        >
          <svg
            aria-hidden="true"
            className="w-6 h-6 relative z-10"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
          </svg>
          <span className="absolute inset-0 rounded-full bg-green-400 motion-safe:animate-ping opacity-50" />
        </a>
      </div>

      {/* Zalo Button */}
      <div className="group flex items-center gap-3">
        {/* Tooltip — desktop only; hidden on mobile to avoid overlapping body text */}
        <div className="hidden md:block pointer-events-none opacity-0 motion-safe:translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 ease-out">
          <div className="relative bg-gray-900/90 text-white text-sm font-medium px-3 py-1.5 rounded-lg whitespace-nowrap shadow-lg">
            {dict.zaloLabel}
            <div className="absolute right-[-6px] top-1/2 -translate-y-1/2 border-4 border-transparent border-l-gray-900/90" />
          </div>
        </div>
        {/* Button */}
        <a
          href={`https://zalo.me/${zaloNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={interpolate(dict.zaloAria, { phone: zaloNumber })}
          className="relative flex items-center justify-center w-14 h-14 bg-[#0068FF] text-white rounded-full shadow-lg shadow-blue-500/40 motion-safe:hover:scale-110 hover:shadow-blue-500/60 transition-all duration-200"
        >
          {/* Zalo "Z" icon */}
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            x="0px"
            y="0px"
            width="100"
            height="100"
            viewBox="0 0 48 48"
          >
            <path
              fill="#2962ff"
              d="M15,36V6.827l-1.211-0.811C8.64,8.083,5,13.112,5,19v10c0,7.732,6.268,14,14,14h10	c4.722,0,8.883-2.348,11.417-5.931V36H15z"
            ></path>
            <path
              fill="#eee"
              d="M29,5H19c-1.845,0-3.601,0.366-5.214,1.014C10.453,9.25,8,14.528,8,19	c0,6.771,0.936,10.735,3.712,14.607c0.216,0.301,0.357,0.653,0.376,1.022c0.043,0.835-0.129,2.365-1.634,3.742	c-0.162,0.148-0.059,0.419,0.16,0.428c0.942,0.041,2.843-0.014,4.797-0.877c0.557-0.246,1.191-0.203,1.729,0.083	C20.453,39.764,24.333,40,28,40c4.676,0,9.339-1.04,12.417-2.916C42.038,34.799,43,32.014,43,29V19C43,11.268,36.732,5,29,5z"
            ></path>
            <path
              fill="#2962ff"
              d="M36.75,27C34.683,27,33,25.317,33,23.25s1.683-3.75,3.75-3.75s3.75,1.683,3.75,3.75	S38.817,27,36.75,27z M36.75,21c-1.24,0-2.25,1.01-2.25,2.25s1.01,2.25,2.25,2.25S39,24.49,39,23.25S37.99,21,36.75,21z"
            ></path>
            <path
              fill="#2962ff"
              d="M31.5,27h-1c-0.276,0-0.5-0.224-0.5-0.5V18h1.5V27z"
            ></path>
            <path
              fill="#2962ff"
              d="M27,19.75v0.519c-0.629-0.476-1.403-0.769-2.25-0.769c-2.067,0-3.75,1.683-3.75,3.75	S22.683,27,24.75,27c0.847,0,1.621-0.293,2.25-0.769V26.5c0,0.276,0.224,0.5,0.5,0.5h1v-7.25H27z M24.75,25.5	c-1.24,0-2.25-1.01-2.25-2.25S23.51,21,24.75,21S27,22.01,27,23.25S25.99,25.5,24.75,25.5z"
            ></path>
            <path
              fill="#2962ff"
              d="M21.25,18h-8v1.5h5.321L13,26h0.026c-0.163,0.211-0.276,0.463-0.276,0.75V27h7.5	c0.276,0,0.5-0.224,0.5-0.5v-1h-5.321L21,19h-0.026c0.163-0.211,0.276-0.463,0.276-0.75V18z"
            ></path>
          </svg>
          <span className="absolute inset-0 rounded-full bg-blue-400 motion-safe:animate-ping opacity-40" />
        </a>
      </div>
    </div>
  );
}
