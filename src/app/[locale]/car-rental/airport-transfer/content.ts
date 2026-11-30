// Buon Ma Thuot airport transfer page copy, per locale.
//
// Layout is the shared travel layout (src/features/thue-xe/travel-page.tsx).
// Prices and the list of drop-off points come from the /bang-gia airport table:
// the numbers from src/features/bang-gia/price-tables.ts, the route names and
// distances from the dictionaries' `pricing.tables[0].rows`. Adding a row to
// /bang-gia adds it here too.
//
// Province names follow the owner's rule (2026-11-27): the post-2025 province,
// with the old one in brackets where it changed.

import { formatNumber, path, type Locale } from "@/lib/i18n";
import { vi as viDict } from "@/lib/i18n/dictionaries/vi";
import { en as enDict } from "@/lib/i18n/dictionaries/en";
import { priceVaries } from "@/lib/data/price-note";
import type { TableBlock, TravelContent } from "@/features/thue-xe/travel-page";
import { airportRows, bangGia, type Triple } from "@/features/bang-gia/prices";

const money = (n: number, locale: Locale) =>
  locale === "vi" ? `${formatNumber(n, "vi")}đ` : `${formatNumber(n, "en")}₫`;

/** Airport rows as /bang-gia shows them: name without the "airport –" prefix, km, prices. */
export function airportStops(locale: Locale) {
  const dict = locale === "vi" ? viDict : enDict;
  const labels = dict.pricing.tables[0]?.rows ?? [];
  if (labels.length !== airportRows.length) {
    throw new Error("Airport rows in the dictionary and price-tables.ts disagree");
  }
  return airportRows.map((price, i) => {
    const [label = "", , km = ""] = labels[i] ?? [];
    return {
      name: label.replace(/^(Sân bay BMT|BMT Airport)\s*[–-]\s*/, ""),
      km,
      price,
    };
  });
}

/** Cheapest and dearest fare in the airport table, for the schema offer. */
export function airportPriceRange() {
  const all = airportRows.flat();
  return { low: Math.min(...all), high: Math.max(...all) };
}

const NOTE: Record<Locale, string> = {
  vi: `* Giá 1 lượt, đã gồm tài xế và nhiên liệu; chưa gồm phí cầu đường, bến bãi và VAT. ${priceVaries.vi}`,
  en: `* One-way fares, driver and fuel included; tolls, parking and VAT extra. ${priceVaries.en}`,
};

function airportTable(locale: Locale): TableBlock {
  const vi = locale === "vi";
  const prefix = vi ? "Sân bay BMT – " : "BMT Airport – ";
  return {
    h3: vi ? "Giá đón tiễn sân bay Buôn Ma Thuột (xe 4–16 chỗ)" : "Buon Ma Thuot airport transfer fares (4–16 seats)",
    headers: vi
      ? ["Lộ trình", "Quãng đường", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"]
      : ["Route", "Distance", "4-seat", "7-seat", "16-seat"],
    rows: airportStops(locale).map((s) => [
      `${prefix}${s.name}`,
      s.km,
      ...s.price.map((p) => money(p, locale)),
    ]),
    note: vi
      ? `${NOTE.vi} Tiễn từ các điểm trên ra sân bay tính cùng giá.`
      : `${NOTE.en} The same fares apply from these places to the airport.`,
  };
}

function kmTable(locale: Locale): TableBlock {
  const vi = locale === "vi";
  const k = bangGia.perKm.oneWay;
  const rate = (t: Triple) => t.map((p) => `${money(p, locale)}/km`);
  return {
    h3: vi ? "Điểm đón trả khác: tính theo km" : "Anywhere else: priced per km",
    headers: vi
      ? ["Quãng đường từ sân bay", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"]
      : ["Distance from the airport", "4-seat", "7-seat", "16-seat"],
    rows: vi
      ? [
          ["Đến 50km", ...rate(k.upTo50)],
          ["50–100km", ...rate(k.upTo100)],
          ["Trên 100km", ...rate(k.over100)],
        ]
      : [
          ["Up to 50km", ...rate(k.upTo50)],
          ["50–100km", ...rate(k.upTo100)],
          ["Over 100km", ...rate(k.over100)],
        ],
    note: vi
      ? `${NOTE.vi} Áp dụng cho địa chỉ không có trong bảng trên, giá 1 chiều theo bảng giá theo km.`
      : `${NOTE.en} For addresses not in the table above, at the one-way per-km rate.`,
  };
}

function coachTable(locale: Locale): TableBlock {
  const vi = locale === "vi";
  const { airport, perKm } = bangGia.coach;
  return {
    h3: vi ? "Đón đoàn bằng xe 29 chỗ, 45 chỗ" : "Groups: 29 and 45-seat coaches",
    headers: vi ? ["Dịch vụ", "Xe 29 chỗ", "Xe 45 chỗ"] : ["Service", "29-seat", "45-seat"],
    rows: [
      [vi ? "Sân bay – trung tâm thành phố" : "Airport – city centre", money(airport[0], locale), money(airport[1], locale)],
      [
        vi ? "Đi điểm khác, tính theo km" : "Elsewhere, per km",
        `${money(perKm[0], locale)}/km`,
        `${money(perKm[1], locale)}/km`,
      ],
    ],
    note: vi
      ? `${NOTE.vi} Đoàn đi tỉnh hoặc nhiều ngày báo giá theo hành trình.`
      : `${NOTE.en} Out-of-province or multi-day group trips are quoted per itinerary.`,
  };
}

function build(locale: Locale): TravelContent {
  const m = (n: number) => money(n, locale);
  const city = bangGia.airport.city;
  const coach = bangGia.coach.airport;
  const stops = airportStops(locale);
  const pleiku = bangGia.airport.pleiku;
  const buonDon = bangGia.airport.buonDon;
  const giaNghia = bangGia.airport.giaNghia;

  if (locale === "vi") {
    return {
      hero: {
        image: "/images/thue-xe-7-cho.webp",
        imageAlt: "Xe đón sân bay Buôn Ma Thuột – DVDL Đại Dương Ban Mê",
        h1: "Đón Sân Bay Buôn Ma Thuột – Xe Riêng Có Tài Xế, Giá Cố Định",
        subtitleHtml: `Sân bay Buôn Ma Thuột về trung tâm chỉ từ <strong class="text-lemon-400">${m(city[0])}</strong>/lượt. Xe 4–45 chỗ, đón cả chuyến bay sớm và đêm, đặt xe 24/7.`,
        callCta: "Gọi ngay: 0941.437.070",
        quoteCta: "Đặt xe đón sân bay",
        quoteHref: path("contact", "vi")!,
      },
      tldr: {
        label: "Tóm tắt",
        body: `Đón sân bay Buôn Ma Thuột (BMV) về trung tâm thành phố, khoảng 12km: xe 4 chỗ ${m(city[0])}, xe 7 chỗ ${m(city[1])}, xe 16 chỗ ${m(city[2])}, xe 29 chỗ ${m(coach[0])}, xe 45 chỗ ${m(coach[1])} một lượt, đã gồm tài xế và xăng. Đón thẳng từ sân bay đi Buôn Đôn từ ${m(buonDon[0])}, Gia Nghĩa từ ${m(giaNghia[0])}, Pleiku từ ${m(pleiku[0])}. Giá báo trước, không tính đồng hồ. Phục vụ 24/7, chỉ cho thuê xe có tài xế.`,
      },
      intro: {
        h2: "Dịch Vụ Đưa Đón Sân Bay Buôn Ma Thuột",
        paragraphsHtml: [
          "<strong>DVDL Đại Dương Ban Mê</strong> nhận đón khách tại sân bay Buôn Ma Thuột (mã BMV) và đưa về khách sạn, nhà riêng hay văn phòng trong thành phố, hoặc đi thẳng các huyện, các tỉnh lân cận. Chiều ngược lại, chúng tôi đón tại nhà hoặc khách sạn và đưa ra sân bay đúng giờ bay.",
          "Khác với taxi tính tiền theo đồng hồ, <strong>xe đón sân bay Buôn Ma Thuột</strong> của chúng tôi có giá cố định theo lộ trình, báo trước khi đặt. Bạn biết trước số tiền phải trả, không phụ thuộc đồng hồ hay đường đông.",
          "Đội xe từ 4 chỗ cho khách đi công tác, 7 và 16 chỗ cho gia đình, nhóm bạn, đến 29 và 45 chỗ cho đoàn hội nghị, đoàn du lịch. Tài xế là người Ban Mê, rành đường vào trung tâm và các tuyến đi Buôn Đôn, Gia Nghĩa, Pleiku. Giá chi tiết ở bảng bên dưới và trên <a href=\"/bang-gia\" class=\"text-forest-600 underline\">bảng giá thuê xe</a>.",
        ],
        highlights: [
          { icon: "✈️", label: `Từ ${m(city[0])}`, sub: "Sân bay – trung tâm" },
          { icon: "🕐", label: "Đặt xe 24/7", sub: "Chuyến sớm, chuyến đêm" },
          { icon: "🚐", label: "Xe 4–45 chỗ", sub: "Cá nhân đến đoàn lớn" },
          { icon: "💵", label: "Giá cố định", sub: "Báo trước, không đồng hồ" },
        ],
      },
      destinations: {
        h2: "Đón Sân Bay Buôn Ma Thuột Đi Đâu?",
        lead: "Các điểm khách hay đặt nhất, quãng đường tính từ sân bay. Giá xe 7 và 16 chỗ ở bảng giá bên dưới.",
        items: stops.map((s) => ({
          name: `Sân bay Buôn Ma Thuột – ${s.name}`,
          km: `~${s.km}`,
          note: `Xe 4 chỗ từ ${m(s.price[0])}/lượt`,
        })),
      },
      pricing: {
        h2: "Bảng Giá Đón Tiễn Sân Bay Buôn Ma Thuột 2026",
        kmTable: airportTable("vi"),
        routeTable: kmTable("vi"),
        extraTables: [coachTable("vi")],
        cta: {
          h3: "Đón sân bay rồi đi tham quan luôn?",
          body: "Báo chúng tôi lịch bay và lịch trình, tài xế đón ở sân bay rồi chở thẳng đi Buôn Đôn, thác Dray Nur hay Hồ Lắk, không cần ghé thành phố.",
          button: "Gọi ngay: 0941.437.070",
        },
      },
      whyUs: {
        h2: "Vì Sao Đặt Xe Đón Sân Bay Trước?",
        items: [
          { title: "Giá biết trước", desc: "Giá theo lộ trình, đã gồm tài xế và xăng. Không lo đồng hồ nhảy khi kẹt xe hay đi vòng." },
          { title: "Không phải chờ xe", desc: "Gửi số hiệu chuyến bay khi đặt, tài xế canh giờ hạ cánh để có mặt khi bạn ra sảnh." },
          { title: "Chuyến sớm, chuyến đêm", desc: "Chúng tôi nhận đặt xe 24/7, kể cả lễ, Tết, nên chuyến bay đến lúc nào cũng có xe đón." },
          { title: "Đủ chỗ cho cả đoàn", desc: "Một xe 16, 29 hay 45 chỗ chở cả đoàn và hành lý, thay vì gọi nhiều taxi." },
        ],
      },
      faq: {
        h2: "Câu Hỏi Thường Gặp Về Đón Sân Bay Buôn Ma Thuột",
        items: [
          { q: "Đón sân bay Buôn Ma Thuột về trung tâm giá bao nhiêu?", a: `Một lượt từ sân bay về trung tâm thành phố: xe 4 chỗ ${m(city[0])}, xe 7 chỗ ${m(city[1])}, xe 16 chỗ ${m(city[2])}, xe 29 chỗ ${m(coach[0])}, xe 45 chỗ ${m(coach[1])}. Giá đã gồm tài xế và xăng, tiễn ra sân bay tính cùng giá.` },
          { q: "Sân bay Buôn Ma Thuột cách trung tâm bao xa?", a: "Khoảng 12km theo đường bộ, đi ô tô mất chừng 20 phút tùy giờ." },
          { q: "Chuyến bay đến sớm hoặc đêm khuya có xe đón không?", a: "Có. DVDL Đại Dương Ban Mê nhận đặt xe 24/7, kể cả lễ, Tết. Gửi số hiệu chuyến bay khi đặt để tài xế canh giờ hạ cánh." },
          { q: "Đón ở sân bay rồi đi thẳng Buôn Đôn, Pleiku được không?", a: `Được. Sân bay đi Buôn Đôn từ ${m(buonDon[0])}, Gia Nghĩa (Lâm Đồng, trước là Đắk Nông) từ ${m(giaNghia[0])}, Pleiku (Gia Lai) từ ${m(pleiku[0])} cho xe 4 chỗ. Điểm khác tính theo km.` },
          { q: "Đoàn đông người thì đón bằng xe gì?", a: `Đoàn đến 16 người dùng xe 16 chỗ (${m(city[2])} về trung tâm). Đoàn lớn hơn dùng xe 29 chỗ (${m(coach[0])}) hoặc 45 chỗ (${m(coach[1])}). Đoàn đi tỉnh báo giá theo hành trình.` },
          { q: "Có cho thuê xe tự lái ở sân bay không?", a: "Không. DVDL Đại Dương Ban Mê chỉ cho thuê xe có tài xế." },
        ],
      },
      references: {
        h2: "Nguồn tham khảo",
        lead: "Thông tin về sân bay và quãng đường được tham chiếu từ:",
        items: [
          { href: "https://www.vietjetair.com/en/destinations/experience/buon-ma-thuot-airport-dak-lak-address-images-and-notes", text: "Vietjet Air: sân bay Buôn Ma Thuột", note: "– địa chỉ và lưu ý khi đến sân bay." },
          { href: "https://svhttdldaklak.gov.vn/", text: "Sở Văn hóa, Thể thao và Du lịch Đắk Lắk", note: "– cơ quan quản lý du lịch tỉnh Đắk Lắk." },
          { href: "https://www.openstreetmap.org/", text: "OpenStreetMap", note: "– dữ liệu bản đồ dùng để đo quãng đường." },
        ],
      },
      finalCta: {
        h2: "Sắp bay đến Buôn Ma Thuột?",
        body: "Gọi hoặc nhắn Zalo kèm số hiệu chuyến bay để giữ xe. Phục vụ 24/7 kể cả lễ, Tết.",
        address: "📍 252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk",
        callButton: "Gọi ngay: 0941.437.070",
        quoteButton: "Gửi yêu cầu đặt xe",
        quoteHref: path("contact", "vi")!,
        links: [
          { href: path("carRentalTravel", "vi")!, text: "Thuê xe du lịch Đắk Lắk" },
          { href: path("carRentalHighlands", "vi")!, text: "Thuê xe du lịch Tây Nguyên" },
          { href: path("pricing", "vi")!, text: "Bảng giá chi tiết" },
        ],
      },
    };
  }

  return {
    hero: {
      image: "/images/thue-xe-7-cho.webp",
      imageAlt: "Buon Ma Thuot airport transfer car – DVDL Dai Duong Ban Me",
      h1: "Buon Ma Thuot Airport Transfer – Private Car With Driver, Fixed Price",
      subtitleHtml: `Buon Ma Thuot airport to the city centre from <strong class="text-lemon-400">${m(city[0])}</strong> one way. 4–45 seat vehicles, early and late flights, bookings 24/7.`,
      callCta: "Call +84 941 437 070",
      quoteCta: "Book an airport pick-up",
      quoteHref: path("contact", "en")!,
    },
    tldr: {
      label: "At a glance",
      body: `Buon Ma Thuot airport (BMV) to the city centre, about 12km: ${m(city[0])} by 4-seat car, ${m(city[1])} by 7-seat, ${m(city[2])} by 16-seat van, ${m(coach[0])} by 29-seat and ${m(coach[1])} by 45-seat coach, one way, driver and fuel included. Straight from the airport to Buon Don from ${m(buonDon[0])}, Gia Nghia from ${m(giaNghia[0])}, Pleiku from ${m(pleiku[0])}. Fixed prices, no meter. Open 24/7; every rental comes with a driver.`,
    },
    intro: {
      h2: "Buon Ma Thuot Airport Pick-up and Drop-off",
      paragraphsHtml: [
        "<strong>DVDL Dai Duong Ban Me</strong> meets you at Buon Ma Thuot airport (BMV) and takes you to your hotel, home or office in the city, or straight on to the districts and neighbouring provinces. The other way round, we pick you up at your hotel and get you to the airport in time for your flight.",
        "Unlike a metered taxi, our <strong>Buon Ma Thuot airport transfer</strong> has a fixed price per route, agreed when you book. You know what you will pay before you land, whatever the traffic.",
        "Vehicles run from 4-seat cars for business travellers, 7 and 16 seats for families and friends, to 29 and 45-seat coaches for conference and tour groups. Drivers are Ban Me locals who know the way into town and the roads to Buon Don, Gia Nghia and Pleiku. Fares are in the tables below and on our <a href=\"/en/pricing\" class=\"text-forest-600 underline\">price list</a>.",
      ],
      highlights: [
        { icon: "✈️", label: `From ${m(city[0])}`, sub: "Airport – city centre" },
        { icon: "🕐", label: "Bookings 24/7", sub: "Early and late flights" },
        { icon: "🚐", label: "4–45 seats", sub: "Solo to large groups" },
        { icon: "💵", label: "Fixed price", sub: "Agreed up front, no meter" },
      ],
    },
    destinations: {
      h2: "Where Can We Take You From the Airport?",
      lead: "The most-booked drop-off points, with road distance from the airport. 7 and 16-seat fares are in the price table below.",
      items: stops.map((s) => ({
        name: `Buon Ma Thuot airport – ${s.name}`,
        km: `~${s.km}`,
        note: `4-seat car from ${m(s.price[0])} one way`,
      })),
    },
    pricing: {
      h2: "Buon Ma Thuot Airport Transfer Prices 2026",
      kmTable: airportTable("en"),
      routeTable: kmTable("en"),
      extraTables: [coachTable("en")],
      cta: {
        h3: "Straight from the airport to a sight?",
        body: "Send us your flight and plans: the driver can meet you at the airport and go straight to Buon Don, Dray Nur Waterfall or Lak Lake without stopping in town.",
        button: "Call +84 941 437 070",
      },
    },
    whyUs: {
      h2: "Why Book Your Airport Transfer Ahead?",
      items: [
        { title: "Price known in advance", desc: "Fares are set per route, driver and fuel included. No meter running in traffic or on a detour." },
        { title: "No waiting for a car", desc: "Send your flight number when you book and the driver times the pick-up to your landing." },
        { title: "Early and late flights", desc: "We take bookings 24/7, including Tet, so there is a car whenever your flight lands." },
        { title: "Room for the whole group", desc: "One 16, 29 or 45-seat vehicle takes the group and its luggage, instead of a line of taxis." },
      ],
    },
    faq: {
      h2: "Buon Ma Thuot Airport Transfer FAQ",
      items: [
        { q: "How much is Buon Ma Thuot airport to the city centre?", a: `One way to the city centre: ${m(city[0])} by 4-seat car, ${m(city[1])} by 7-seat, ${m(city[2])} by 16-seat van, ${m(coach[0])} by 29-seat and ${m(coach[1])} by 45-seat coach. Driver and fuel included; the trip to the airport costs the same.` },
        { q: "How far is Buon Ma Thuot airport from the city?", a: "About 12km by road, roughly 20 minutes by car depending on the time of day." },
        { q: "Can you meet an early-morning or late-night flight?", a: "Yes. DVDL Dai Duong Ban Me takes bookings 24/7, including Tet. Send your flight number when you book so the driver can time the pick-up." },
        { q: "Can you take me straight from the airport to Buon Don or Pleiku?", a: `Yes. From the airport to Buon Don from ${m(buonDon[0])}, Gia Nghia (Lam Dong, formerly Dak Nong) from ${m(giaNghia[0])}, Pleiku (Gia Lai) from ${m(pleiku[0])} by 4-seat car. Other places are priced per km.` },
        { q: "What vehicle for a large group?", a: `Up to 16 people fit a 16-seat van (${m(city[2])} to the centre). Larger groups take a 29-seat (${m(coach[0])}) or 45-seat coach (${m(coach[1])}). Out-of-province group trips are quoted per itinerary.` },
        { q: "Can I rent a self-drive car at the airport?", a: "No. DVDL Dai Duong Ban Me only rents vehicles with a driver." },
      ],
    },
    references: {
      h2: "References",
      lead: "Airport and distance information is checked against:",
      items: [
        { href: "https://www.vietjetair.com/en/destinations/experience/buon-ma-thuot-airport-dak-lak-address-images-and-notes", text: "Vietjet Air: Buon Ma Thuot airport", note: "– address and arrival notes." },
        { href: "https://svhttdldaklak.gov.vn/", text: "Dak Lak Department of Culture, Sports and Tourism", note: "– the provincial tourism authority." },
        { href: "https://www.openstreetmap.org/", text: "OpenStreetMap", note: "– map data used to measure distances." },
      ],
    },
    finalCta: {
      h2: "Flying into Buon Ma Thuot?",
      body: "Call or message us on Zalo with your flight number to book a car. Open 24/7, including Tet.",
      address: "📍 252/6 Phan Huy Chu, Buon Ma Thuot, Dak Lak",
      callButton: "Call +84 941 437 070",
      quoteButton: "Send a booking request",
      quoteHref: path("contact", "en")!,
      links: [
        { href: path("carRentalTravel", "en")!, text: "Dak Lak tourist car rental" },
        { href: path("carRentalHighlands", "en")!, text: "Central Highlands car rental" },
        { href: path("pricing", "en")!, text: "Full price list" },
      ],
    },
  };
}

export const airportContent: Record<Locale, TravelContent> = {
  vi: build("vi"),
  en: build("en"),
};
