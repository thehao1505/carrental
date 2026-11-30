// Dak Lak travel rental page copy, per locale.
//
// Layout lives once in src/features/thue-xe/travel-page.tsx. Internal links are
// built from the route registry so a path change in src/lib/i18n/routes.ts
// reaches this page automatically; the outbound reference links are real
// third-party URLs and stay written out.

import { formatNumber, path, type Locale } from "@/lib/i18n";
import type { TravelContent } from "@/features/thue-xe/travel-page";
import { bangGia, type Triple } from "@/features/bang-gia/prices";
import { priceVaries } from "@/lib/data/price-note";

// Every price on this page is read from /bang-gia (owner's rule, 2026-11-28).
const vnd = (n: number, locale: Locale) =>
  locale === "vi" ? `${formatNumber(n, locale)}đ` : `${formatNumber(n, locale)}₫`;
const row = (t: Triple, locale: Locale) => t.map((n) => vnd(n, locale));
const km = (rate: Triple, c: 0 | 1 | 2, locale: Locale) => `${vnd(rate[c], locale)}/km`;
const kmRow = (label: string, c: 0 | 1 | 2, locale: Locale) => {
  const { upTo50, upTo100, over100 } = bangGia.perKm.oneWay;
  return [label, km(upTo50, c, locale), km(upTo100, c, locale), km(over100, c, locale)];
};
const { airport, routes, perKm, coach } = bangGia;
const coachKm = (k: 0 | 1, locale: Locale) => `${vnd(coach.perKm[k], locale)}/km`;

export const travelContent: Record<Locale, TravelContent> = {
  vi: {
    hero: {
      imageAlt: "Thuê xe du lịch Đắk Lắk – DVDL Đại Dương Ban Mê",
      h1: "Thuê Xe Du Lịch Đắk Lắk – Đi Buôn Đôn, Hồ Lắk, Dray Nur Có Tài Xế",
      subtitleHtml: "Xe đời mới, tài xế chuyên nghiệp, giá từ<!-- --> <strong class=\"text-lemon-400\">13.000đ/km</strong>. Phục vụ tham quan và liên tỉnh 24/7.",
      callCta: "Gọi ngay: 0941.437.070",
      quoteCta: "Nhận báo giá",
      quoteHref: path("contact", "vi")!,
    },
    tldr: { label: "Tóm tắt", body: "Thuê xe du lịch Đắk Lắk tại DVDL Đại Dương Ban Mê: đội xe 4–45 chỗ và limousine có tài xế bản địa, giá từ 13.000đ/km hoặc trọn gói theo tuyến (Buôn Đôn, Hồ Lắk, Dray Nur, Yok Đôn, Đà Lạt, Nha Trang). Đặt xe 24/7, đón trả tận nơi, giá đã bao gồm tài xế và nhiên liệu." },
    intro: {
      h2: "Dịch Vụ Thuê Xe Du Lịch Đắk Lắk Uy Tín",
      paragraphsHtml: [
        "<strong>DVDL Đại Dương Ban Mê</strong> cung cấp dịch vụ<!-- --> <strong>thuê xe du lịch Đắk Lắk</strong> với đội xe đa dạng từ 4 chỗ đến 45 chỗ và limousine cao cấp. Tất cả xe đều có đời xe mới, được bảo dưỡng định kỳ và trang bị điều hòa, hệ thống giải trí hiện đại để mang đến hành trình thoải mái nhất cho quý khách.",
        "Đắk Lắk – vùng đất của cà phê, voi và các lễ hội Tây Nguyên – đang trở thành điểm đến du lịch hấp dẫn bậc nhất miền Trung. Với dịch vụ <strong>thuê xe có tài xế tại Buôn Ma Thuột</strong>, quý khách có thể dễ dàng khám phá những điểm đến nổi tiếng như<!-- --> <strong>Buôn Đôn</strong>, <strong>Hồ Lắk</strong>,<!-- --> <strong>Thác Dray Nur</strong>,<!-- --> <strong>Làng Cà Phê Trung Nguyên</strong> hay vườn quốc gia Yok Đôn mà không lo vấn đề giao thông và đường xá.",
        "Đội ngũ tài xế của chúng tôi là người địa phương, am hiểu đường sá và văn hóa Đắk Lắk. Ngoài việc lái xe an toàn, tài xế sẵn sàng tư vấn lịch trình, giới thiệu các địa điểm ăn uống đặc sản và hỗ trợ quý khách trong suốt chuyến đi – như một hướng dẫn viên du lịch không chính thức.",
      ],
      highlights: [
        { icon: "🚗", label: "Đội xe đa dạng", sub: "4 → 45 chỗ & Limousine" },
        { icon: "👨‍✈️", label: "Tài xế chuyên nghiệp", sub: "Am hiểu địa phương" },
        { icon: "⏰", label: "Phục vụ 24/7", sub: "Kể cả lễ, Tết" },
        { icon: "💰", label: "Giá minh bạch", sub: "Không phát sinh ẩn" },
      ],
    },
    destinations: {
      h2: "Khám Phá Đắk Lắk Cùng Chúng Tôi",
      lead: "Các địa điểm du lịch nổi tiếng – thuê xe đến ngay!",
      items: [
        { name: "Vườn Quốc Gia Yok Đôn & Buôn Đôn", km: "35km từ BMT", note: "Cưỡi voi, thác nước, làng dân tộc" },
        { name: "Hồ Lắk", km: "55km từ BMT", note: "Hồ nước ngọt lớn nhất Tây Nguyên" },
        { name: "Thác Dray Nur & Dray Sáp", km: "30km từ BMT", note: "Thác hùng vĩ giữa rừng già" },
        { name: "Làng Cà Phê Trung Nguyên", km: "Trung tâm BMT", note: "Trải nghiệm văn hóa cà phê Tây Nguyên" },
        { name: "Đồi Cỏ Hồng M'Đrăk", km: "90km từ BMT", note: "Check-in đồng cỏ mùa khô" },
        { name: "Bảo Tàng Đắk Lắk", km: "Trung tâm BMT", note: "Di sản văn hóa Ê-đê, M'nông" },
      ],
    },
    pricing: {
      h2: "Bảng Giá Thuê Xe Du Lịch Đắk Lắk 2026",
      kmTable: {
        h3: "Giá thuê xe theo số km (có tài xế)",
        headers: ["Loại xe", "0–50km", "50–100km", "Trên 100km"],
        rows: [
          kmRow("Xe 4 chỗ", 0, "vi"),
          kmRow("Xe 7 chỗ", 1, "vi"),
          kmRow("Xe 16 chỗ", 2, "vi"),
        ],
        note: `* Giá 1 chiều, đã bao gồm tài xế và nhiên liệu; đi khứ hồi rẻ hơn, xem bảng giá. Xe 29 chỗ ${coachKm(0, "vi")}, xe 45 chỗ ${coachKm(1, "vi")} nội thành; đi tỉnh báo giá theo hành trình. Chưa bao gồm phí cầu đường, bến bãi và VAT. ${priceVaries.vi}`,
      },
      routeTable: {
        h3: "Giá thuê xe theo tuyến lộ trình từ Buôn Ma Thuột",
        headers: ["Tuyến đường", "Km", "Xe 4 chỗ", "Xe 7 chỗ", "Xe 16 chỗ"],
        rows: [
          ["Buôn Ma Thuột – Buôn Đôn (đi về, ~5 tiếng)", "70km", ...row(routes.buonDonReturn, "vi")],
          ["Buôn Ma Thuột – Núi Đá Voi – Hồ Lắk (đi về, ~5 tiếng)", "110km", ...row(routes.lakReturn, "vi")],
          ["Buôn Ma Thuột – Eakar", "54km", ...row(airport.eakar, "vi")],
          ["Buôn Ma Thuột – M'Đrăk", "90km", ...row(airport.mdrak, "vi")],
          ["Buôn Ma Thuột – Pleiku (Gia Lai)", "180km", ...row(routes.pleiku, "vi")],
          ["Buôn Ma Thuột – Đà Lạt", "195km", ...row(routes.daLat, "vi")],
          ["Buôn Ma Thuột – Nha Trang", "190km", ...row(routes.nhaTrang, "vi")],
          ["Buôn Ma Thuột – Gia Nghĩa (Lâm Đồng, trước là Đắk Nông)", "125km", ...row(routes.giaNghia, "vi")],
        ],
        note: `* Buôn Đôn và Hồ Lắk là giá đi về trong ngày, các tuyến còn lại giá 1 chiều. Đã bao gồm tài xế và nhiên liệu. Chưa bao gồm phí cầu đường và VAT. Liên hệ để báo giá khứ hồi. ${priceVaries.vi}`,
      },
      cta: {
        h3: "Cần báo giá chính xác cho hành trình của bạn?",
        body: "Giá niêm yết có thể thay đổi theo số lượng xe, thời điểm và lộ trình cụ thể. Liên hệ ngay để nhận báo giá tốt nhất!",
        button: "Gọi ngay: 0941.437.070",
      },
    },
    whyUs: {
      h2: "Tại Sao Khách Hàng Tin Chọn DVDL Đại Dương Ban Mê?",
      items: [
        { title: "Xe đời mới, bảo dưỡng định kỳ", desc: "100% xe được kiểm tra kỹ trước mỗi chuyến đi. Điều hòa mát, ghế ngồi thoải mái, hệ thống âm thanh hiện đại." },
        { title: "Tài xế bản địa, kinh nghiệm lâu năm", desc: "Tài xế là người Đắk Lắk, thông thuộc đường sá, văn hóa và các địa danh. Lịch sự, tận tâm và có thể giao tiếp tiếng Anh cơ bản." },
        { title: "Giá rõ ràng, không phụ thu ẩn", desc: "Báo giá trọn gói bao gồm tài xế và nhiên liệu. Các khoản phát sinh (cầu đường, bến bãi) sẽ được thông báo trước." },
        { title: "Đặt xe dễ dàng, hỗ trợ 24/7", desc: "Đặt xe qua điện thoại, Zalo hoặc trang web. Nhân viên hỗ trợ cả ngày lễ và cuối tuần để đảm bảo chuyến đi của bạn thuận lợi." },
        { title: "Bảo hiểm đầy đủ", desc: "Tất cả xe đều có bảo hiểm dân sự và bảo hiểm thân xe. Hành khách được bảo vệ toàn diện trong suốt hành trình." },
        { title: "Phục vụ mọi nhu cầu", desc: "Từ đưa đón sân bay, tham quan 1 ngày đến tour nhiều ngày xuyên Tây Nguyên. Chúng tôi phục vụ cả cá nhân, gia đình lẫn đoàn doanh nghiệp." },
      ],
    },
    faq: {
      h2: "Câu Hỏi Thường Gặp Về Thuê Xe Du Lịch Đắk Lắk",
      items: [
        { q: "Thuê xe du lịch Đắk Lắk giá bao nhiêu?", a: `Tính theo km, xe 4–16 chỗ từ ${km(perKm.return.over100, 0, "vi")} (khứ hồi, trên 100km) đến ${km(perKm.oneWay.upTo50, 2, "vi")} (xe 16 chỗ, 1 chiều dưới 50km); xe 29 và 45 chỗ ${vnd(coach.perKm[0], "vi")}–${coachKm(1, "vi")} nội thành. Đón sân bay về trung tâm từ ${vnd(airport.city[0], "vi")}. Giá đã bao gồm tài xế và xăng dầu.` },
        { q: "Có cần đặt xe trước không?", a: "Nên đặt trước 1–2 ngày. Mùa lễ hội cà phê (tháng 3) và dịp Tết cần đặt trước 5–7 ngày. Đoàn xe lớn từ 29 chỗ nên đặt trước ít nhất 3 ngày." },
        { q: "DVDL Đại Dương Ban Mê có cho thuê xe tự lái không?", a: "Không. Chúng tôi chỉ cho thuê xe có tài xế, tài xế là người địa phương rành đường Tây Nguyên. Gọi hotline 0941.437.070 để chọn xe phù hợp." },
        { q: "Có thể đặt xe đi Đà Lạt, Nha Trang từ Đắk Lắk không?", a: "Có. Chúng tôi phục vụ tất cả tuyến liên tỉnh: Đà Lạt (~195km), Nha Trang (~190km), Pleiku (~180km), Quy Nhơn (~265km) và nhiều tỉnh thành khác." },
        { q: "Giá thuê xe bao gồm những gì?", a: "Giá đã bao gồm tài xế chuyên nghiệp và nhiên liệu. Chưa gồm phí cầu đường, phí bến bãi và VAT. Không có phát sinh chi phí ẩn." },
        { q: "Xe có bảo hiểm không?", a: "Tất cả xe đều có bảo hiểm dân sự bắt buộc và bảo hiểm thân xe. Khách hàng được đảm bảo an toàn tối đa trong suốt hành trình." },
      ],
    },
    references: {
      h2: "Nguồn tham khảo & Thông tin chính thức",
      lead: "Thông tin về các điểm đến được tham chiếu từ các nguồn quản lý nhà nước và đơn vị chính thức:",
      items: [
        { href: "https://yokdonnationalpark.vn/", text: "Vườn Quốc Gia Yok Đôn", note: "– trang chính thức của vườn quốc gia với thông tin về rừng khộp và tour sinh thái được cấp phép." },
        { href: "https://svhttdldaklak.gov.vn/", text: "Sở Văn hóa, Thể thao và Du lịch Đắk Lắk", note: "– cơ quan quản lý nhà nước về du lịch tỉnh Đắk Lắk." },
        { href: "https://dulichdaklak.gov.vn/", text: "Cổng thông tin du lịch Đắk Lắk", note: "– bản đồ và danh mục điểm đến chính thức, lễ hội cà phê Buôn Ma Thuột." },
      ],
    },
    finalCta: {
      h2: "Sẵn sàng khám phá Đắk Lắk cùng chúng tôi?",
      body: "Liên hệ ngay để đặt xe và nhận báo giá tốt nhất. Phục vụ 24/7 kể cả lễ, Tết.",
      address: "📍 252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk",
      callButton: "Gọi ngay: 0941.437.070",
      quoteButton: "Gửi yêu cầu đặt xe",
      quoteHref: path("contact", "vi")!,
      links: [
        { href: path("carRentalHighlands", "vi")!, text: "Thuê xe du lịch Tây Nguyên" },
        { href: path("carRentalAirport", "vi")!, text: "Đón sân bay Buôn Ma Thuột" },
        { href: path("carRental", "vi")!, text: "Xem tất cả dịch vụ thuê xe" },
        { href: path("pricing", "vi")!, text: "Bảng giá chi tiết" },
        { href: path("about", "vi")!, text: "Về DVDL Đại Dương Ban Mê" },
      ],
    },
  },
  en: {
    hero: {
      imageAlt: "Dak Lak tourist car rental - DVDL Dai Duong Ban Me",
      h1: "Dak Lak Tourist Car Rental – 4-45 Seat Cars With a Driver",
      subtitleHtml: "Late-model vehicles, professional drivers, from<!-- --> <strong class=\"text-lemon-400\">13,000₫/km</strong>. Sightseeing and inter-provincial trips, 24/7.",
      callCta: "Call now: 0941 437 070",
      quoteCta: "Get a quote",
      quoteHref: path("contact", "en")!,
    },
    tldr: { label: "In short", body: "Tourist car rental in Dak Lak with DVDL Đại Dương Ban Mê: a fleet of 4-45 seat vehicles and limousines with local drivers, from 13,000₫/km or a fixed price per route (Buon Don, Lak Lake, Dray Nur, Yok Don, Da Lat, Nha Trang). Book 24/7, door-to-door pick-up, driver and fuel included." },
    intro: {
      h2: "Tourist Car Rental in Dak Lak You Can Rely On",
      paragraphsHtml: [
        "<strong>DVDL Đại Dương Ban Mê</strong> provides<!-- --> <strong>tourist car rental across Dak Lak</strong> with a fleet ranging from 4-seat cars to 45-seat coaches and premium limousines. Every vehicle is a recent model, serviced on a regular schedule and fitted with air conditioning and a modern entertainment system, so your journey is as comfortable as it can be.",
        "Dak Lak — the land of coffee, elephants and Central Highlands festivals — has become one of central Vietnam&#x27;s most appealing destinations. With a<!-- --> <strong>car and driver in Buon Ma Thuot</strong> you can easily reach well-known sights such as <strong>Buon Don</strong>,<!-- --> <strong>Lak Lake</strong>, <strong>Dray Nur Waterfall</strong>, the <strong>Trung Nguyen Coffee Village</strong> and Yok Don National Park without worrying about traffic or road conditions.",
        "Our drivers are local people who know the roads and the culture of Dak Lak. Beyond driving safely, they are happy to advise on your itinerary, point you to the best local food and help you throughout the trip — rather like an unofficial tour guide.",
      ],
      highlights: [
        { icon: "🚗", label: "A varied fleet", sub: "4 → 45 seats & limousines" },
        { icon: "👨‍✈️", label: "Professional drivers", sub: "Local knowledge" },
        { icon: "⏰", label: "Open 24/7", sub: "Holidays included" },
        { icon: "💰", label: "Transparent pricing", sub: "No hidden extras" },
      ],
    },
    destinations: {
      h2: "Discover Dak Lak With Us",
      lead: "The best-known destinations — book a car and go.",
      items: [
        { name: "Yok Don National Park & Buon Don", km: "35km from BMT", note: "Elephants, waterfalls, ethnic villages" },
        { name: "Lak Lake", km: "55km from BMT", note: "The largest freshwater lake in the Central Highlands" },
        { name: "Dray Nur & Dray Sap Waterfalls", km: "30km from BMT", note: "Majestic falls deep in old-growth forest" },
        { name: "Trung Nguyen Coffee Village", km: "Central BMT", note: "Central Highlands coffee culture first-hand" },
        { name: "M'Drak Pink Grass Hills", km: "90km from BMT", note: "Dry-season grassland, a photographer's favourite" },
        { name: "Dak Lak Museum", km: "Central BMT", note: "Ede and M'nong cultural heritage" },
      ],
    },
    pricing: {
      h2: "Dak Lak Tourist Car Rental Prices 2026",
      kmTable: {
        h3: "Rates per kilometre (driver included)",
        headers: ["Vehicle", "0–50km", "50–100km", "Over 100km"],
        rows: [
          kmRow("4-seat car", 0, "en"),
          kmRow("7-seat car", 1, "en"),
          kmRow("16-seat van", 2, "en"),
        ],
        note: `* One-way rates, driver and fuel included; return trips are cheaper, see the price list. 29-seat coach ${coachKm(0, "en")}, 45-seat coach ${coachKm(1, "en")} within the city; out-of-province trips are quoted per itinerary. Road tolls, parking fees and VAT are not included. ${priceVaries.en}`,
      },
      routeTable: {
        h3: "Fixed prices by route from Buon Ma Thuot",
        headers: ["Route", "Km", "4-seat", "7-seat", "16-seat"],
        rows: [
          ["Buon Ma Thuot – Buon Don (return, ~5 hours)", "70km", ...row(routes.buonDonReturn, "en")],
          ["Buon Ma Thuot – Elephant Mountain – Lak Lake (return, ~5 hours)", "110km", ...row(routes.lakReturn, "en")],
          ["Buon Ma Thuot – Ea Kar", "54km", ...row(airport.eakar, "en")],
          ["Buon Ma Thuot – M'Drak", "90km", ...row(airport.mdrak, "en")],
          ["Buon Ma Thuot – Pleiku (Gia Lai)", "180km", ...row(routes.pleiku, "en")],
          ["Buon Ma Thuot – Da Lat", "195km", ...row(routes.daLat, "en")],
          ["Buon Ma Thuot – Nha Trang", "190km", ...row(routes.nhaTrang, "en")],
          ["Buon Ma Thuot – Gia Nghia (Lam Dong, formerly Dak Nong)", "125km", ...row(routes.giaNghia, "en")],
        ],
        note: `* Buon Don and Lak Lake are same-day return prices; the other routes are one way. Driver and fuel included. Road tolls and VAT are not included. Ask us for a return-trip quote. ${priceVaries.en}`,
      },
      cta: {
        h3: "Need an exact quote for your trip?",
        body: "Listed prices can change with the number of vehicles, the date and the exact route. Get in touch for our best price.",
        button: "Call now: 0941 437 070",
      },
    },
    whyUs: {
      h2: "Why Customers Choose DVDL Đại Dương Ban Mê",
      items: [
        { title: "Recent models, regularly serviced", desc: "Every vehicle is checked thoroughly before each trip. Cold air conditioning, comfortable seats and a modern sound system." },
        { title: "Local drivers with years of experience", desc: "Our drivers come from Dak Lak and know the roads, the culture and the landmarks. Courteous, attentive, and able to hold a basic conversation in English." },
        { title: "Clear prices, no hidden surcharges", desc: "An all-in quote covering driver and fuel. Anything extra (tolls, parking) is told to you up front." },
        { title: "Easy booking, support 24/7", desc: "Book by phone, Zalo or through the website. Our staff work through holidays and weekends so your trip runs smoothly." },
        { title: "Fully insured", desc: "Every vehicle carries civil liability and own-damage insurance. Passengers are covered for the whole journey." },
        { title: "Whatever you need", desc: "From an airport transfer or a day trip to a multi-day tour across the Central Highlands — for individuals, families and corporate groups alike." },
      ],
    },
    faq: {
      h2: "Frequently Asked Questions About Car Rental in Dak Lak",
      items: [
        { q: "How much does tourist car rental in Dak Lak cost?", a: `Per kilometre, 4–16 seat vehicles run from ${km(perKm.return.over100, 0, "en")} (return, over 100km) to ${km(perKm.oneWay.upTo50, 2, "en")} (16-seat, one way under 50km); 29- and 45-seat coaches are ${vnd(coach.perKm[0], "en")}–${coachKm(1, "en")} within the city. An airport transfer to the city starts at ${vnd(airport.city[0], "en")}. The price includes the driver and fuel.` },
        { q: "Do I need to book in advance?", a: "Book 1-2 days ahead. During the coffee festival (March) and around Tet, book 5-7 days ahead. Large groups needing a 29-seat coach or bigger should book at least 3 days ahead." },
        { q: "Does DVDL Dai Duong Ban Me offer self-drive rental?", a: "No. Every rental comes with a local driver who knows the Central Highlands roads. Call the hotline on 0941 437 070 and we will help you pick a vehicle." },
        { q: "Can I book a car from Dak Lak to Da Lat or Nha Trang?", a: "Yes. We cover every inter-provincial route: Da Lat (~195km), Nha Trang (~190km), Pleiku (~180km), Quy Nhon (~265km) and many other provinces." },
        { q: "What does the rental price include?", a: "A professional driver and fuel. It excludes road tolls, parking fees and VAT. There are no hidden charges." },
        { q: "Are the vehicles insured?", a: "Every vehicle carries compulsory civil liability insurance and own-damage cover, so you are fully protected for the whole journey." },
      ],
    },
    references: {
      h2: "References & official sources",
      lead: "Information about these destinations is drawn from state management bodies and official organisations:",
      items: [
        { href: "https://yokdonnationalpark.vn/", text: "Yok Don National Park", note: "– the park's official site, covering the dipterocarp forest and licensed eco-tours." },
        { href: "https://svhttdldaklak.gov.vn/", text: "Dak Lak Department of Culture, Sports and Tourism", note: "– the provincial authority for tourism in Dak Lak." },
        { href: "https://dulichdaklak.gov.vn/", text: "Dak Lak tourism portal", note: "– official maps and destination listings, and the Buon Ma Thuot coffee festival." },
      ],
    },
    finalCta: {
      h2: "Ready to explore Dak Lak with us?",
      body: "Get in touch to book a car and receive our best price. Open 24/7, holidays included.",
      address: "📍 252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk",
      callButton: "Call now: 0941 437 070",
      quoteButton: "Send a booking request",
      quoteHref: path("contact", "en")!,
      links: [
        { href: path("carRentalHighlands", "en")!, text: "Central Highlands car rental" },
        { href: path("carRentalAirport", "en")!, text: "Buon Ma Thuot airport transfer" },
        { href: path("carRental", "en")!, text: "All car rental services" },
        { href: path("pricing", "en")!, text: "Full price list" },
        { href: path("about", "en")!, text: "About DVDL Đại Dương Ban Mê" },
      ],
    },
  },
};
