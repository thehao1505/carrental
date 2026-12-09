/**
 * The staff email for a booking request, Vietnamese in every locale (the
 * inbox is read in Vietnamese; English bookings get a banner).
 *
 * Built for mail clients, not browsers: table layout, inline styles, a
 * web-safe font stack and no images, so Gmail, Outlook and phone mail apps
 * render it the same. Ordered by what staff do with it: see who and what at a
 * glance, call back in one tap, check the price, then read the route.
 * Every visitor-typed value is escaped before it reaches here.
 */

export type EmailStop = {
  name: string;
  day: number | null;
  arrive: string;
  depart: string;
  stay: number;
  overnight: boolean;
  note: string;
};

export type BookingEmail = {
  isEnglish: boolean;
  name: string;
  phone: string;
  email: string;
  roundTrip: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  days: number;
  passengers: number;
  vehicle: string;
  km: number;
  approximate: boolean;
  detailed: boolean;
  /** Simple multi-day return: does the car stay with the group? */
  service: "withCar" | "dropPick" | null;
  returnTime: string;
  dense: boolean;
  priceLow: number;
  priceHigh: number;
  stops: EmailStop[];
  back: { day: number | null; time: string } | null;
  mapsUrl: string;
  note: string;
  receivedAt: string;
  /** The lead in /admin, when it was saved. */
  adminUrl?: string;
};

const C = {
  forest: "#0a3c23",
  forestSoft: "#e6f3ec",
  lemon: "#e6ff55",
  page: "#efeae2",
  ink: "#1f2a24",
  muted: "#5b6660",
  line: "#e3e7e4",
  amberBg: "#fff6db",
  amberInk: "#7a4b00",
};
const FONT = "Arial,Helvetica,sans-serif";

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const vnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)}đ`;

export const viDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

function stayText(min: number): string {
  if (min <= 0) return "";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `dừng ${[h ? `${h} giờ` : "", m ? `${m} phút` : ""].filter(Boolean).join(" ")}`;
}

/** "+84 912 345 678" → "0912345678", for tel: and zalo.me links. */
const localDigits = (phone: string) => phone.replace(/[^\d+]/g, "").replace(/^\+?84/, "0");

function button(href: string, label: string, primary: boolean): string {
  const bg = primary ? C.lemon : "#ffffff";
  const border = primary ? C.lemon : C.forest;
  return `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 18px;border-radius:10px;border:2px solid ${border};background:${bg};color:${C.forest};font:700 15px/1.2 ${FONT};text-decoration:none">${label}</a>`;
}

function detailRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:10px 0;border-bottom:1px solid ${C.line};width:38%;padding-right:12px;vertical-align:top;color:${C.muted};font:14px/1.45 ${FONT}">${label}</td>
    <td style="padding:10px 0;border-bottom:1px solid ${C.line};vertical-align:top;color:${C.ink};font:600 15px/1.45 ${FONT}">${value}</td>
  </tr>`;
}

function stopRow(time: string, badge: string, title: string, meta: string, first: boolean): string {
  const dotBg = first ? C.forest : C.lemon;
  const dotInk = first ? C.lemon : C.forest;
  return `<tr>
    <td style="width:58px;padding:10px 10px 10px 0;vertical-align:top;color:${C.forest};font:700 15px/1.4 ${FONT};white-space:nowrap">${time}</td>
    <td style="width:30px;padding:8px 10px 8px 0;vertical-align:top">
      <div style="width:26px;height:26px;border-radius:13px;background:${dotBg};color:${dotInk};font:700 13px/26px ${FONT};text-align:center">${badge}</div>
    </td>
    <td style="padding:10px 0;vertical-align:top;border-bottom:1px solid ${C.line}">
      <div style="color:${C.ink};font:600 16px/1.4 ${FONT}">${title}</div>
      ${meta ? `<div style="margin-top:2px;color:${C.muted};font:14px/1.45 ${FONT}">${meta}</div>` : ""}
    </td>
  </tr>`;
}

function dayRow(label: string): string {
  return `<tr><td colspan="3" style="padding:16px 0 4px;color:${C.forest};font:700 13px/1.4 ${FONT};letter-spacing:.06em;text-transform:uppercase">${label}</td></tr>`;
}

function routeRows(d: BookingEmail): string {
  const rows: string[] = [];
  let lastDay: number | null = null;
  const multiDay = d.detailed && d.stops.some((s) => s.day && s.day > 1);

  d.stops.forEach((s, i) => {
    if (multiDay && s.day && s.day !== lastDay) {
      rows.push(dayRow(`Ngày ${s.day}`));
      lastDay = s.day;
    }
    const meta = d.detailed
      ? [
          s.overnight ? "Nghỉ đêm tại đây" : i === 0 && s.stay === 0 ? "" : [stayText(s.stay), s.depart ? `rời ${s.depart}` : ""].filter(Boolean).join(", "),
          s.note ? `Ghi chú: ${escapeHtml(s.note)}` : "",
        ]
          .filter(Boolean)
          .join("<br>")
      : "";
    rows.push(
      stopRow(
        d.detailed ? s.arrive : i === 0 ? d.startTime : "",
        i === 0 ? "A" : String(i),
        `${i === 0 ? "Đón tại " : ""}${escapeHtml(s.name)}`,
        meta,
        i === 0,
      ),
    );
  });

  if (d.roundTrip) {
    if (multiDay && d.back?.day && d.back.day !== lastDay) rows.push(dayRow(`Ngày ${d.back.day}`));
    const time = d.detailed ? (d.back?.time ?? "") : d.service === "dropPick" && d.returnTime ? d.returnTime : "";
    const title =
      d.service === "dropPick" && !d.detailed
        ? `Đón khách về lại điểm đón, ngày ${viDate(d.endDate)}`
        : "Về lại điểm đón";
    rows.push(stopRow(time, "A", title, "", true));
  }
  return rows.join("");
}

export function bookingEmailHtml(d: BookingEmail): string {
  const name = escapeHtml(d.name);
  const digits = localDigits(d.phone);
  const dates = d.roundTrip
    ? `${viDate(d.startDate)} → ${viDate(d.endDate)} (${d.days} ngày)`
    : `${viDate(d.startDate)}${d.startTime ? ` lúc ${d.startTime}` : ""}`;

  const actions = [
    d.phone ? button(`tel:${digits}`, `Gọi ${escapeHtml(d.phone)}`, true) : "",
    d.phone ? button(`https://zalo.me/${digits}`, "Nhắn Zalo", false) : "",
    d.email ? button(`mailto:${escapeHtml(d.email)}`, "Trả lời email", false) : "",
    d.adminUrl ? button(d.adminUrl, "Mở trong quản trị", false) : "",
  ].join("");

  const details = [
    detailRow("Liên hệ", [d.phone && escapeHtml(d.phone), d.email && escapeHtml(d.email)].filter(Boolean).join("<br>")),
    detailRow("Loại chuyến", d.roundTrip ? "Khứ hồi" : "Một chiều"),
    detailRow("Ngày đi", `${viDate(d.startDate)}${d.startTime ? ` lúc ${d.startTime}` : ""}`),
    d.roundTrip ? detailRow("Ngày về", `${viDate(d.endDate)} (${d.days} ngày)`) : "",
    detailRow("Số khách", String(d.passengers)),
    detailRow("Loại xe", d.vehicle),
    detailRow("Quãng đường", `${d.km.toLocaleString("vi-VN")} km${d.approximate ? " (ước lượng, bản đồ chỉ đường lỗi)" : ""}`),
    detailRow("Cách lên lịch", d.detailed ? "Chi tiết từng ngày" : "Đơn giản, chưa có lịch cụ thể"),
    d.service ? detailRow("Những ngày ở đó", d.service === "dropPick" ? "Chỉ đưa đến, hẹn ngày đón về" : "Xe và tài xế ở lại cùng đoàn") : "",
  ].join("");

  return `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yêu cầu đặt xe</title></head>
<body style="margin:0;padding:0;background:${C.page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page}">
<tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">

  <tr><td style="background:${C.forest};padding:26px 28px">
    <div style="color:#ffffff;font:700 24px/1.3 ${FONT}">${name} đặt ${escapeHtml(d.vehicle)}</div>
    <div style="margin-top:6px;color:#cfe6d9;font:15px/1.5 ${FONT}">${dates} · ${d.passengers} khách · ${d.km.toLocaleString("vi-VN")} km</div>
  </td></tr>

  ${d.isEnglish ? `<tr><td style="background:${C.amberBg};padding:14px 28px;color:${C.amberInk};font:700 15px/1.45 ${FONT}">Khách đặt từ trang tiếng Anh. Vui lòng gọi hoặc trả lời bằng tiếng Anh.</td></tr>` : ""}

  <tr><td style="padding:24px 28px 8px">${actions}</td></tr>

  <tr><td style="padding:8px 28px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.forestSoft};border-radius:12px">
      <tr><td style="padding:18px 20px">
        <div style="color:${C.muted};font:14px/1.4 ${FONT}">Giá ước tính đã báo khách</div>
        <div style="margin-top:4px;color:${C.forest};font:700 26px/1.25 ${FONT}">${vnd(d.priceLow)} – ${vnd(d.priceHigh)}</div>
        <div style="margin-top:6px;color:${C.muted};font:13px/1.45 ${FONT}">Khách đã được báo đây chỉ là giá ước tính, cần gọi lại để chốt giá.</div>
      </td></tr>
    </table>
  </td></tr>

  ${d.dense ? `<tr><td style="padding:12px 28px 0"><div style="background:${C.amberBg};border-radius:12px;padding:14px 18px;color:${C.amberInk};font:600 15px/1.45 ${FONT}">Lịch trình khá dày so với số ngày. Khách đã được cảnh báo; nên tư vấn thêm ngày hoặc bớt điểm.</div></td></tr>` : ""}

  <tr><td style="padding:22px 28px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${details}</table>
  </td></tr>

  <tr><td style="padding:26px 28px 0">
    <div style="color:${C.ink};font:700 18px/1.3 ${FONT}">Lộ trình</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px">${routeRows(d)}</table>
    ${d.detailed ? `<div style="margin-top:10px;color:${C.muted};font:13px/1.45 ${FONT}">Giờ do website tự tính từ thời gian lái xe (đã cộng giờ nghỉ dọc đường); khách có thể đã tự chỉnh. Xe nghỉ đêm ở điểm cuối mỗi ngày.</div>` : ""}
    <div style="margin-top:16px">${button(d.mapsUrl, "Mở lộ trình trên Google Maps", false)}</div>
  </td></tr>

  ${d.note ? `<tr><td style="padding:18px 28px 0">
    <div style="color:${C.ink};font:700 18px/1.3 ${FONT}">Khách ghi chú</div>
    <div style="margin-top:8px;background:#f6f7f6;border-radius:12px;padding:14px 18px;color:${C.ink};font:15px/1.55 ${FONT}">${escapeHtml(d.note).replace(/\n/g, "<br>")}</div>
  </td></tr>` : ""}

  <tr><td style="padding:26px 28px 28px">
    <div style="border-top:1px solid ${C.line};padding-top:16px;color:${C.muted};font:13px/1.55 ${FONT}">
      Nhận lúc ${d.receivedAt} từ form đặt xe trên dvdldaiduong.com.${d.email ? " Bấm Trả lời để trả lời thẳng cho khách." : ""}
    </div>
  </td></tr>

</table>
</td></tr>
</table>
</body></html>`;
}

/** Plain-text twin: shown by text-only clients and helps deliverability. */
export function bookingEmailText(d: BookingEmail): string {
  const lines = [
    `YÊU CẦU ĐẶT XE MỚI${d.isEnglish ? " (khách tiếng Anh, trả lời bằng tiếng Anh)" : ""}`,
    "",
    `Khách: ${d.name}`,
    d.phone ? `Điện thoại: ${d.phone}` : "",
    d.email ? `Email: ${d.email}` : "",
    "",
    `Loại chuyến: ${d.roundTrip ? "Khứ hồi" : "Một chiều"}`,
    `Ngày đi: ${viDate(d.startDate)}${d.startTime ? ` lúc ${d.startTime}` : ""}`,
    d.roundTrip ? `Ngày về: ${viDate(d.endDate)} (${d.days} ngày)` : "",
    `Số khách: ${d.passengers}`,
    `Loại xe: ${d.vehicle}`,
    `Quãng đường: ${d.km.toLocaleString("vi-VN")} km`,
    `Giá ước tính: ${vnd(d.priceLow)} – ${vnd(d.priceHigh)} (đã báo khách là giá ước tính)`,
    d.dense ? "Lưu ý: lịch trình khá dày so với số ngày." : "",
    "",
    "Lộ trình:",
    ...d.stops.map(
      (s, i) =>
        `  ${d.detailed && s.day ? `Ngày ${s.day} ` : ""}${d.detailed ? s.arrive : ""} ${i === 0 ? "Đón tại " : ""}${s.name}${s.overnight ? " (nghỉ đêm)" : ""}${s.note ? ` – ${s.note}` : ""}`.replace(/\s+/g, " "),
    ),
    d.roundTrip ? `  ${d.back?.time ?? ""} Về lại điểm đón`.replace(/\s+/g, " ") : "",
    `Bản đồ: ${d.mapsUrl}`,
    d.note ? `\nGhi chú: ${d.note}` : "",
    "",
    `Nhận lúc ${d.receivedAt}`,
    d.adminUrl ? `Quản trị: ${d.adminUrl}` : "",
  ];
  return lines.filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}
