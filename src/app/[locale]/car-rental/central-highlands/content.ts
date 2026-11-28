// Central Highlands (Tây Nguyên) rental page copy, per locale.
//
// Layout is the shared travel layout (src/features/thue-xe/travel-page.tsx).
// Every figure in the tables comes from ./routes-data.ts, which derives it from
// the /bang-gia price tables; only the wording is written here.
//
// Province names follow the owner's rule (2026-11-27): the post-2025 province,
// with the old one in brackets where it changed.

import { formatNumber, path, type Locale } from "@/lib/i18n";
import type { TableBlock, TravelContent } from "@/features/thue-xe/travel-page";
import {
  airportTransfers,
  highlandsRoutes,
  highlandsTours,
  perDay,
  type AirportId,
  type RouteId,
  type TourId,
  type Triple,
} from "./routes-data";

type Copy = {
  money: (n: number) => string;
  hours: (h: [number, number]) => string;
  routeName: Record<RouteId, string>;
  routeNote: Record<RouteId, string>;
  airportName: Record<AirportId, string>;
  tourName: Record<TourId, string>;
  days: (n: number) => string;
  perDay: (s: string) => string;
};

const decimal = (n: number, locale: Locale) =>
  n.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");

const copy: Record<Locale, Copy> = {
  vi: {
    money: (n) => `${formatNumber(n, "vi")}đ`,
    hours: ([a, b]) => `${decimal(a, "vi")}–${decimal(b, "vi")} giờ`,
    routeName: {
      pleiku: "Buôn Ma Thuột – Pleiku (Gia Lai)",
      giaNghia: "Buôn Ma Thuột – Gia Nghĩa (Lâm Đồng, trước là Đắk Nông)",
      nhaTrang: "Buôn Ma Thuột – Nha Trang (Khánh Hòa)",
      daLat: "Buôn Ma Thuột – Đà Lạt (Lâm Đồng)",
      hcm: "Buôn Ma Thuột – TP. Hồ Chí Minh",
      mangDen: "Buôn Ma Thuột – Măng Đen (Quảng Ngãi, trước là Kon Tum)",
      quyNhon: "Buôn Ma Thuột – Quy Nhơn (Gia Lai, trước là Bình Định)",
      tuyHoa: "Buôn Ma Thuột – Tuy Hòa (Đắk Lắk, trước là Phú Yên)",
    },
    routeNote: {
      pleiku: "Biển Hồ, chùa Minh Thành, đồi chè Bàu Cạn",
      giaNghia: "Hồ Gia Nghĩa, thác Đắk G'lun, công viên địa chất",
      nhaTrang: "Qua đèo Phượng Hoàng ra biển Nha Trang",
      daLat: "Theo QL27 qua Hồ Lắk, Đam Rông lên Đà Lạt",
      hcm: "Theo QL14 qua Bình Phước, nên khởi hành sáng sớm",
      mangDen: "Qua Pleiku, Kon Tum lên cao nguyên Măng Đen",
      quyNhon: "Qua Pleiku, đèo An Khê xuống biển Quy Nhơn",
      tuyHoa: "Theo QL29 xuống Tuy Hòa, gần Gành Đá Đĩa",
    },
    airportName: {
      pleiku: "Sân bay Buôn Ma Thuột – Pleiku (Gia Lai)",
      giaNghia: "Sân bay Buôn Ma Thuột – Gia Nghĩa (Lâm Đồng, trước là Đắk Nông)",
      dakMil: "Sân bay Buôn Ma Thuột – Đắk Mil (Lâm Đồng, trước là Đắk Nông)",
    },
    tourName: {
      highlands3: "Tây Nguyên 3N2Đ: Buôn Ma Thuột – Pleiku – Kon Tum – Măng Đen – Buôn Ma Thuột",
      dalatNhaTrang4: "Cao nguyên – biển 4N3Đ: Buôn Ma Thuột – Đà Lạt – Nha Trang – Buôn Ma Thuột",
      coast4: "Tây Nguyên ra biển 4N3Đ: Buôn Ma Thuột – Pleiku – Quy Nhơn – Tuy Hòa – Buôn Ma Thuột",
    },
    days: (n) => `${n} ngày`,
    perDay: (s) => `≈ ${s}/ngày`,
  },
  en: {
    money: (n) => `${formatNumber(n, "en")}₫`,
    hours: ([a, b]) => `${decimal(a, "en")}–${decimal(b, "en")} hours`,
    routeName: {
      pleiku: "Buon Ma Thuot – Pleiku (Gia Lai)",
      giaNghia: "Buon Ma Thuot – Gia Nghia (Lam Dong, formerly Dak Nong)",
      nhaTrang: "Buon Ma Thuot – Nha Trang (Khanh Hoa)",
      daLat: "Buon Ma Thuot – Da Lat (Lam Dong)",
      hcm: "Buon Ma Thuot – Ho Chi Minh City",
      mangDen: "Buon Ma Thuot – Mang Den (Quang Ngai, formerly Kon Tum)",
      quyNhon: "Buon Ma Thuot – Quy Nhon (Gia Lai, formerly Binh Dinh)",
      tuyHoa: "Buon Ma Thuot – Tuy Hoa (Dak Lak, formerly Phu Yen)",
    },
    routeNote: {
      pleiku: "Bien Ho lake, Minh Thanh pagoda, Bau Can tea hills",
      giaNghia: "Gia Nghia lake, Dak G'lun falls, the geopark",
      nhaTrang: "Over Phuong Hoang pass down to the Nha Trang coast",
      daLat: "Highway 27 past Lak Lake and Dam Rong up to Da Lat",
      hcm: "Highway 14 through Binh Phuoc; best to leave early",
      mangDen: "Through Pleiku and Kon Tum up to the Mang Den plateau",
      quyNhon: "Through Pleiku and over An Khe pass to Quy Nhon",
      tuyHoa: "Highway 29 down to Tuy Hoa, near Ganh Da Dia",
    },
    airportName: {
      pleiku: "Buon Ma Thuot airport – Pleiku (Gia Lai)",
      giaNghia: "Buon Ma Thuot airport – Gia Nghia (Lam Dong, formerly Dak Nong)",
      dakMil: "Buon Ma Thuot airport – Dak Mil (Lam Dong, formerly Dak Nong)",
    },
    tourName: {
      highlands3: "Central Highlands, 3 days: Buon Ma Thuot – Pleiku – Kon Tum – Mang Den – Buon Ma Thuot",
      dalatNhaTrang4: "Highlands to the sea, 4 days: Buon Ma Thuot – Da Lat – Nha Trang – Buon Ma Thuot",
      coast4: "Highlands and coast, 4 days: Buon Ma Thuot – Pleiku – Quy Nhon – Tuy Hoa – Buon Ma Thuot",
    },
    days: (n) => (n === 1 ? "1 day" : `${n} days`),
    perDay: (s) => `≈ ${s}/day`,
  },
};

const NOTE: Record<Locale, string> = {
  vi: "* Giá tham khảo 2026, đã gồm tài xế và nhiên liệu; chưa gồm phí cầu đường, bến bãi và VAT. Giá thực tế có thể chênh lệch nhỏ tùy thời điểm (cuối tuần, lễ Tết), điểm đón trả, số điểm dừng tham quan và số ngày lưu lại. Xe 29–45 chỗ báo giá theo hành trình. Gọi 0941 437 070 để nhận giá chính xác.",
  en: "* Indicative 2026 prices, driver and fuel included; tolls, parking and VAT extra. The final price can differ slightly with the date (weekends, Tet), pick-up and drop-off points, the number of stops and the days you stay. 29–45 seat coaches are quoted per itinerary. Call +84 941 437 070 for an exact price.",
};

function routeTables(locale: Locale): { oneWay: TableBlock; returnTrip: TableBlock } {
  const c = copy[locale];
  const vi = locale === "vi";
  const cells = (t: Triple) => t.map(c.money);
  return {
    oneWay: {
      h3: vi ? "Giá thuê xe 1 chiều từ Buôn Ma Thuột" : "One-way prices from Buon Ma Thuot",
      headers: vi
        ? ["Tuyến", "Quãng đường", "Thời gian", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"]
        : ["Route", "Distance", "Time", "4-seat", "7-seat", "16-seat"],
      rows: highlandsRoutes.map((r) => [
        c.routeName[r.id],
        `~${r.km}km`,
        c.hours(r.hours),
        ...cells(r.oneWay),
      ]),
      note: vi
        ? `${NOTE.vi} Năm tuyến đầu theo bảng giá niêm yết; Măng Đen, Quy Nhơn, Tuy Hòa tính theo giá km trên 100km.`
        : `${NOTE.en} The first five routes are our published fares; Mang Den, Quy Nhon and Tuy Hoa use the over-100km rate.`,
    },
    returnTrip: {
      h3: vi ? "Giá thuê xe khứ hồi (tính theo ngày)" : "Return trips (priced per day)",
      headers: vi
        ? ["Tuyến", "Số ngày gợi ý", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"]
        : ["Route", "Suggested days", "4-seat", "7-seat", "16-seat"],
      rows: highlandsRoutes.map((r) => {
        const daily = perDay(r.returnTrip, r.returnDays);
        return [
          c.routeName[r.id],
          c.days(r.returnDays),
          ...r.returnTrip.map((t, i) =>
            r.returnDays > 1 ? `${c.money(t)} (${c.perDay(c.money(daily[i]))})` : c.money(t),
          ),
        ];
      }),
      note: vi
        ? `${NOTE.vi} Giá khứ hồi tính theo giá km 2 chiều trên 100km; đi về trong ngày vẫn tính cùng giá.`
        : `${NOTE.en} Return prices use the over-100km return rate; a same-day return costs the same.`,
    },
  };
}

function airportTable(locale: Locale): TableBlock {
  const c = copy[locale];
  const vi = locale === "vi";
  return {
    h3: vi ? "Đón thẳng từ sân bay Buôn Ma Thuột đi tỉnh" : "Straight from Buon Ma Thuot airport",
    headers: vi
      ? ["Tuyến", "Quãng đường", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"]
      : ["Route", "Distance", "4-seat", "7-seat", "16-seat"],
    rows: airportTransfers.map((a) => [c.airportName[a.id], `~${a.km}km`, ...a.price.map(c.money)]),
    note: vi
      ? `${NOTE.vi} Giá 1 lượt, tài xế đón tại sảnh đến.`
      : `${NOTE.en} One-way fare; the driver meets you in the arrivals hall.`,
  };
}

function tourTable(locale: Locale): TableBlock {
  const c = copy[locale];
  const vi = locale === "vi";
  return {
    h3: vi ? "Lịch trình Tây Nguyên nhiều ngày (xe riêng có tài xế)" : "Multi-day Highlands itineraries (private car with driver)",
    headers: vi
      ? ["Lịch trình", "Số ngày / quãng đường", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"]
      : ["Itinerary", "Days / distance", "4-seat", "7-seat", "16-seat"],
    rows: highlandsTours.map((t) => {
      const daily = perDay(t.total, t.days);
      return [
        c.tourName[t.id],
        `${c.days(t.days)} / ~${t.km}km`,
        ...t.total.map((v, i) => `${c.money(v)} (${c.perDay(c.money(daily[i]))})`),
      ];
    }),
    note: vi
      ? `${NOTE.vi} Giá trọn gói xe và tài xế cho cả lịch trình, chưa gồm khách sạn, vé tham quan và ăn uống của khách.`
      : `${NOTE.en} Price covers the car and driver for the whole itinerary; your hotels, tickets and meals are not included.`,
  };
}

const r = (id: RouteId) => highlandsRoutes.find((x) => x.id === id)!;
const t = (id: TourId) => highlandsTours.find((x) => x.id === id)!;

function build(locale: Locale): TravelContent {
  const c = copy[locale];
  const m = c.money;
  const tables = routeTables(locale);
  const cheapest = Math.min(...highlandsRoutes.map((x) => x.oneWay[0]));

  if (locale === "vi") {
    return {
      hero: {
        image: "/images/taynguyen.webp",
        imageAlt: "Thuê xe du lịch Tây Nguyên có tài xế – DVDL Đại Dương Ban Mê",
        h1: "Thuê Xe Du Lịch Tây Nguyên Có Tài Xế – Khởi Hành Từ Buôn Ma Thuột",
        subtitleHtml: `Đi Pleiku, Măng Đen, Đà Lạt, Nha Trang, Quy Nhơn. Giá 1 chiều từ <strong class="text-lemon-400">${m(cheapest)}</strong>, xe 4–16 chỗ đời mới, đặt xe 24/7.`,
        callCta: "Gọi ngay: 0941.437.070",
        quoteCta: "Nhận báo giá",
        quoteHref: path("contact", "vi")!,
      },
      tldr: {
        label: "Tóm tắt",
        body: `Thuê xe du lịch Tây Nguyên tại DVDL Đại Dương Ban Mê, khởi hành từ Buôn Ma Thuột, có tài xế, đã gồm xăng: đi Pleiku ${m(r("pleiku").oneWay[0])}, Nha Trang ${m(r("nhaTrang").oneWay[0])}, Đà Lạt ${m(r("daLat").oneWay[0])}, Măng Đen ${m(r("mangDen").oneWay[0])} (xe 4 chỗ, 1 chiều). Lịch trình Tây Nguyên 3 ngày 2 đêm từ ${m(t("highlands3").total[0])}. Chỉ cho thuê xe có tài xế, không cho thuê tự lái.`,
      },
      intro: {
        h2: "Dịch Vụ Thuê Xe Du Lịch Tây Nguyên Từ Buôn Ma Thuột",
        paragraphsHtml: [
          "<strong>DVDL Đại Dương Ban Mê</strong> nhận chở khách đi khắp Tây Nguyên và các tỉnh lân cận, xuất phát từ Buôn Ma Thuột, Đắk Lắk. Dịch vụ <strong>thuê xe du lịch Tây Nguyên</strong> phù hợp với gia đình, nhóm bạn và đoàn công ty muốn đi Pleiku, Kon Tum, Măng Đen, Đà Lạt hay ra biển Nha Trang, Quy Nhơn, Tuy Hòa mà không phải tự lái đường đèo.",
          "Sau đợt sáp nhập tỉnh năm 2025, nhiều địa danh đổi tỉnh: Măng Đen nay thuộc Quảng Ngãi (trước là Kon Tum), Quy Nhơn thuộc Gia Lai (trước là Bình Định), Gia Nghĩa thuộc Lâm Đồng (trước là Đắk Nông), Tuy Hòa thuộc Đắk Lắk (trước là Phú Yên). Tài xế của chúng tôi vẫn đi các cung đường này hằng tuần nên bạn không cần lo đổi tên đường hay địa giới.",
          "Mọi chuyến đều có <strong>tài xế người Ban Mê</strong>, rành các đèo Phượng Hoàng, An Khê và đường lên Măng Đen. Giá tính sẵn theo tuyến, gồm tài xế và nhiên liệu, xem chi tiết ngay bên dưới hoặc ở <a href=\"/bang-gia\" class=\"text-forest-600 underline\">bảng giá thuê xe</a>.",
        ],
        highlights: [
          { icon: "🗺️", label: "8 tuyến liên tỉnh", sub: "Pleiku, Đà Lạt, Nha Trang…" },
          { icon: "🧭", label: "3 lịch trình mẫu", sub: "3–4 ngày, tùy chỉnh" },
          { icon: "👨‍✈️", label: "Tài xế bản địa", sub: "Rành đèo Tây Nguyên" },
          { icon: "⏰", label: "Đặt xe 24/7", sub: "Kể cả lễ, Tết" },
        ],
      },
      destinations: {
        h2: "Các Tuyến Thuê Xe Liên Tỉnh Từ Buôn Ma Thuột",
        lead: "Quãng đường đo theo đường bộ, thời gian đã tính nghỉ dọc đường.",
        items: highlandsRoutes.map((x) => ({
          name: `Thuê xe ${c.routeName[x.id]}`,
          km: `~${x.km}km · ${c.hours(x.hours)}`,
          note: c.routeNote[x.id],
        })),
      },
      pricing: {
        h2: "Bảng Giá Thuê Xe Du Lịch Tây Nguyên 2026",
        kmTable: tables.oneWay,
        routeTable: tables.returnTrip,
        extraTables: [airportTable("vi"), tourTable("vi")],
        cta: {
          h3: "Muốn ghép tuyến hoặc đổi lịch trình?",
          body: "Gọi cho chúng tôi để nhận giá theo đúng hành trình của bạn, kể cả xe 29–45 chỗ cho đoàn lớn.",
          button: "Gọi ngay: 0941.437.070",
        },
      },
      whyUs: {
        h2: "Vì Sao Nên Thuê Xe Có Tài Xế Đi Tây Nguyên?",
        items: [
          { title: "Đường đèo dài, nhiều khúc cua", desc: "Các tuyến lên Măng Đen, qua đèo An Khê hay Phượng Hoàng cần người lái quen đường. Bạn chỉ việc ngắm cảnh và nghỉ ngơi." },
          { title: "Giá tính sẵn, không phát sinh ẩn", desc: "Giá theo tuyến đã gồm tài xế và nhiên liệu. Phí cầu đường, bến bãi được báo trước khi đi." },
          { title: "Đi theo lịch của bạn", desc: "Dừng chụp ảnh, ăn uống, ghé thêm điểm tham quan dọc đường. Lịch trình mẫu có thể đổi tùy ý." },
          { title: "Xe đời mới, có bảo hiểm", desc: "Xe 4–16 chỗ máy lạnh, bảo dưỡng định kỳ, có bảo hiểm dân sự và thân xe." },
        ],
      },
      faq: {
        h2: "Câu Hỏi Thường Gặp Về Thuê Xe Du Lịch Tây Nguyên",
        items: [
          { q: "Thuê xe Buôn Ma Thuột đi Đà Lạt giá bao nhiêu?", a: `Xe 4 chỗ ${m(r("daLat").oneWay[0])}, xe 7 chỗ ${m(r("daLat").oneWay[1])}, xe 16 chỗ ${m(r("daLat").oneWay[2])} một chiều, đã gồm tài xế và xăng. Quãng đường khoảng ${r("daLat").km}km theo QL27, đi mất ${c.hours(r("daLat").hours)}.` },
          { q: "Thuê xe Buôn Ma Thuột đi Nha Trang giá bao nhiêu?", a: `Một chiều từ ${m(r("nhaTrang").oneWay[0])} (xe 4 chỗ). Khứ hồi 2 ngày từ ${m(r("nhaTrang").returnTrip[0])}. Quãng đường khoảng ${r("nhaTrang").km}km qua đèo Phượng Hoàng.` },
          { q: "Thuê xe Buôn Ma Thuột đi Pleiku mất bao lâu?", a: `Khoảng ${c.hours(r("pleiku").hours)} cho quãng đường ~${r("pleiku").km}km theo QL14. Giá một chiều từ ${m(r("pleiku").oneWay[0])} (xe 4 chỗ).` },
          { q: "Đi Măng Đen từ Buôn Ma Thuột nên đi mấy ngày?", a: `Nên đi ít nhất 2 ngày vì quãng đường khoảng ${r("mangDen").km}km. Lịch trình Tây Nguyên 3 ngày 2 đêm (Pleiku – Kon Tum – Măng Đen) giá từ ${m(t("highlands3").total[0])} cho xe 4 chỗ.` },
          { q: "Giá thuê xe đi Tây Nguyên đã gồm những gì?", a: "Gồm xe, tài xế và nhiên liệu. Chưa gồm phí cầu đường, bến bãi, VAT, khách sạn và vé tham quan của khách. Giá có thể chênh lệch nhỏ tùy thời điểm và lịch trình thực tế." },
          { q: "Có cho thuê xe tự lái đi Tây Nguyên không?", a: "Không. DVDL Đại Dương Ban Mê chỉ cho thuê xe có tài xế. Tài xế là người địa phương, quen các cung đường đèo Tây Nguyên." },
        ],
      },
      references: {
        h2: "Nguồn tham khảo",
        lead: "Thông tin điểm đến được tham chiếu từ các cơ quan du lịch địa phương:",
        items: [
          { href: "https://svhttdldaklak.gov.vn/", text: "Sở Văn hóa, Thể thao và Du lịch Đắk Lắk", note: "– cơ quan quản lý du lịch tỉnh Đắk Lắk." },
          { href: "https://dulichdaklak.gov.vn/", text: "Cổng thông tin du lịch Đắk Lắk", note: "– điểm đến và lễ hội cà phê Buôn Ma Thuột." },
          { href: "https://www.openstreetmap.org/", text: "OpenStreetMap", note: "– dữ liệu bản đồ dùng để đo quãng đường các tuyến." },
        ],
      },
      finalCta: {
        h2: "Sẵn sàng đi Tây Nguyên cùng chúng tôi?",
        body: "Gọi hoặc nhắn Zalo để giữ xe và nhận giá theo hành trình. Phục vụ 24/7 kể cả lễ, Tết.",
        address: "📍 252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk",
        callButton: "Gọi ngay: 0941.437.070",
        quoteButton: "Gửi yêu cầu đặt xe",
        quoteHref: path("contact", "vi")!,
        links: [
          { href: path("carRentalTravel", "vi")!, text: "Thuê xe du lịch Đắk Lắk" },
          { href: path("tours", "vi")!, text: "Tour Đắk Lắk xe riêng" },
          { href: path("pricing", "vi")!, text: "Bảng giá chi tiết" },
        ],
      },
    };
  }

  return {
    hero: {
      image: "/images/taynguyen.webp",
      imageAlt: "Central Highlands car rental with driver – DVDL Dai Duong Ban Me",
      h1: "Central Highlands Car Rental With Driver – From Buon Ma Thuot",
      subtitleHtml: `To Pleiku, Mang Den, Da Lat, Nha Trang and Quy Nhon. One-way from <strong class="text-lemon-400">${m(cheapest)}</strong>, late-model 4–16 seat vehicles, bookings 24/7.`,
      callCta: "Call +84 941 437 070",
      quoteCta: "Get a quote",
      quoteHref: path("contact", "en")!,
    },
    tldr: {
      label: "At a glance",
      body: `Central Highlands car rental with a driver from DVDL Dai Duong Ban Me, starting in Buon Ma Thuot, fuel included: Pleiku ${m(r("pleiku").oneWay[0])}, Nha Trang ${m(r("nhaTrang").oneWay[0])}, Da Lat ${m(r("daLat").oneWay[0])}, Mang Den ${m(r("mangDen").oneWay[0])} (4-seat, one way). A 3-day Highlands itinerary from ${m(t("highlands3").total[0])}. Every rental comes with a driver; no self-drive.`,
    },
    intro: {
      h2: "Central Highlands Car Rental From Buon Ma Thuot",
      paragraphsHtml: [
        "<strong>DVDL Dai Duong Ban Me</strong> drives guests across the Central Highlands and neighbouring provinces, starting from Buon Ma Thuot, Dak Lak. It suits families, groups of friends and company trips heading to Pleiku, Kon Tum, Mang Den or Da Lat, or down to the coast at Nha Trang, Quy Nhon and Tuy Hoa, without driving the mountain passes yourself.",
        "Vietnam merged provinces in 2025, so several places changed province: Mang Den is now in Quang Ngai (formerly Kon Tum), Quy Nhon in Gia Lai (formerly Binh Dinh), Gia Nghia in Lam Dong (formerly Dak Nong) and Tuy Hoa in Dak Lak (formerly Phu Yen). Our drivers cover these roads every week.",
        "Every trip comes with a <strong>local Ban Me driver</strong> who knows the Phuong Hoang and An Khe passes and the road up to Mang Den. Prices are set per route, driver and fuel included; see them below or on our <a href=\"/en/pricing\" class=\"text-forest-600 underline\">price list</a>.",
      ],
      highlights: [
        { icon: "🗺️", label: "8 routes", sub: "Pleiku, Da Lat, Nha Trang…" },
        { icon: "🧭", label: "3 sample itineraries", sub: "3–4 days, adjustable" },
        { icon: "👨‍✈️", label: "Local drivers", sub: "Know the passes" },
        { icon: "⏰", label: "Bookings 24/7", sub: "Including Tet" },
      ],
    },
    destinations: {
      h2: "Routes From Buon Ma Thuot",
      lead: "Road distances; times include rest stops.",
      items: highlandsRoutes.map((x) => ({
        name: c.routeName[x.id],
        km: `~${x.km}km · ${c.hours(x.hours)}`,
        note: c.routeNote[x.id],
      })),
    },
    pricing: {
      h2: "Central Highlands Car Rental Prices 2026",
      kmTable: tables.oneWay,
      routeTable: tables.returnTrip,
      extraTables: [airportTable("en"), tourTable("en")],
      cta: {
        h3: "Want to combine routes or change the plan?",
        body: "Call us for a price on your exact itinerary, including 29–45 seat coaches for large groups.",
        button: "Call +84 941 437 070",
      },
    },
    whyUs: {
      h2: "Why Hire a Car With Driver for the Highlands?",
      items: [
        { title: "Long, winding passes", desc: "The roads up to Mang Den and over the An Khe and Phuong Hoang passes want a driver who knows them. You get to watch the scenery." },
        { title: "Prices set up front", desc: "Route prices include the driver and fuel. Tolls and parking are agreed before you leave." },
        { title: "Your schedule", desc: "Stop for photos, food or an extra sight on the way. The sample itineraries can change as you like." },
        { title: "Late-model, insured vehicles", desc: "Air-conditioned 4–16 seat vehicles, serviced regularly, with liability and own-damage insurance." },
      ],
    },
    faq: {
      h2: "Central Highlands Car Rental FAQ",
      items: [
        { q: "How much is a car from Buon Ma Thuot to Da Lat?", a: `${m(r("daLat").oneWay[0])} for a 4-seat car, ${m(r("daLat").oneWay[1])} for a 7-seat, ${m(r("daLat").oneWay[2])} for a 16-seat van, one way, driver and fuel included. It is about ${r("daLat").km}km on Highway 27, ${c.hours(r("daLat").hours)}.` },
        { q: "How much is a car from Buon Ma Thuot to Nha Trang?", a: `One way from ${m(r("nhaTrang").oneWay[0])} (4-seat). A 2-day return from ${m(r("nhaTrang").returnTrip[0])}. About ${r("nhaTrang").km}km over the Phuong Hoang pass.` },
        { q: "How long does Buon Ma Thuot to Pleiku take?", a: `About ${c.hours(r("pleiku").hours)} for roughly ${r("pleiku").km}km on Highway 14. One way from ${m(r("pleiku").oneWay[0])} (4-seat).` },
        { q: "How many days for Mang Den from Buon Ma Thuot?", a: `At least two: it is about ${r("mangDen").km}km. The 3-day Highlands itinerary (Pleiku – Kon Tum – Mang Den) starts at ${m(t("highlands3").total[0])} for a 4-seat car.` },
        { q: "What does the price include?", a: "The vehicle, driver and fuel. Tolls, parking, VAT and your own hotels and tickets are extra. The final price can differ slightly with the date and the actual itinerary." },
        { q: "Can I rent a self-drive car for the Highlands?", a: "No. DVDL Dai Duong Ban Me only rents vehicles with a driver, a local who knows the Highlands passes." },
      ],
    },
    references: {
      h2: "References",
      lead: "Destination information is checked against local tourism authorities:",
      items: [
        { href: "https://svhttdldaklak.gov.vn/", text: "Dak Lak Department of Culture, Sports and Tourism", note: "– the provincial tourism authority." },
        { href: "https://dulichdaklak.gov.vn/", text: "Dak Lak tourism portal", note: "– destinations and the Buon Ma Thuot coffee festival." },
        { href: "https://www.openstreetmap.org/", text: "OpenStreetMap", note: "– map data used to measure the route distances." },
      ],
    },
    finalCta: {
      h2: "Ready to explore the Central Highlands?",
      body: "Call or message us on Zalo to book a car and get a price for your trip. Open 24/7, including Tet.",
      address: "📍 252/6 Phan Huy Chu, Buon Ma Thuot, Dak Lak",
      callButton: "Call +84 941 437 070",
      quoteButton: "Send a booking request",
      quoteHref: path("contact", "en")!,
      links: [
        { href: path("carRentalTravel", "en")!, text: "Dak Lak tourist car rental" },
        { href: path("tours", "en")!, text: "Dak Lak private tours" },
        { href: path("pricing", "en")!, text: "Full price list" },
      ],
    },
  };
}

export const highlandsContent: Record<Locale, TravelContent> = {
  vi: build("vi"),
  en: build("en"),
};
