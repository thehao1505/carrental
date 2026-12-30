// Privacy policy text, per locale.
//
// One document, two languages: the markup around it lives once, in
// src/features/policy/policy-page.tsx. Section bodies are authored HTML — see
// the note on PolicySection for why prose is not split into dictionary keys.

import type { PolicyDocument } from "@/features/policy/policy-page";

export const privacyPolicyContent: PolicyDocument = {
  vi: {
    h1: "Chính Sách Bảo Mật",
    lastUpdated: "Cập nhật lần cuối: tháng 12 năm 2026",
    sections: [
      {
        h2: "1. Giới thiệu",
        bodyHtml: "<p>DVDL Đại Dương Ban Mê (địa chỉ: 252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk) cam kết bảo vệ quyền riêng tư của khách hàng. Chính sách này mô tả cách chúng tôi thu thập, sử dụng, lưu trữ và bảo vệ thông tin cá nhân của bạn theo quy định tại Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân.</p>",
      },
      {
        h2: "2. Thông tin chúng tôi thu thập",
        bodyHtml: "<p class=\"mb-2\">Khi bạn gửi form liên hệ, form đặt tour hoặc đặt xe online trên website, chúng tôi thu thập những gì bạn nhập:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Họ tên, số điện thoại, địa chỉ email</li><li>Nội dung yêu cầu / ghi chú</li><li>Thông tin chuyến đi: điểm đón, các điểm dừng, ngày giờ đi và về, số khách, loại xe, quãng đường và giá ước tính</li><li>Trang website bạn đã gửi yêu cầu</li></ul><p class=\"mt-3 mb-2\">Ngoài ra:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Thông tin kỹ thuật: địa chỉ IP, loại trình duyệt, trang đã xem (qua Google Analytics và Google Ads, xem mục 9)</li><li>Khi bạn tìm địa điểm trên bản đồ đặt xe, tên địa điểm được gửi qua máy chủ của chúng tôi tới dịch vụ bản đồ OpenStreetMap để tìm vị trí và tính quãng đường. Yêu cầu này không kèm họ tên hay số điện thoại của bạn.</li></ul>",
      },
      {
        h2: "3. Mục đích sử dụng",
        bodyHtml: "<p class=\"mb-2\">Thông tin được thu thập nhằm:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Liên hệ lại để tư vấn, báo giá và xác nhận đặt xe / tour</li><li>Lưu lịch sử yêu cầu để phục vụ bạn nhanh hơn ở những lần sau</li><li>Gửi thông tin về ưu đãi và dịch vụ mới (chỉ khi bạn đồng ý)</li><li>Thống kê nội bộ số lượng yêu cầu để cải thiện dịch vụ và website</li><li>Tuân thủ nghĩa vụ pháp lý</li></ul>",
      },
      {
        h2: "4. Nơi lưu trữ và đơn vị cung cấp dịch vụ",
        bodyHtml: "<p class=\"mb-2\">Yêu cầu bạn gửi được lưu trong hệ thống quản lý khách hàng của chúng tôi và gửi về email của cửa hàng. Để vận hành, chúng tôi sử dụng các đơn vị cung cấp dịch vụ sau, xử lý dữ liệu thay mặt chúng tôi:</p><ul class=\"list-disc pl-6 space-y-1\"><li><strong>Supabase</strong>: cơ sở dữ liệu, máy chủ đặt tại Nhật Bản</li><li><strong>Oracle Cloud</strong>: lưu trữ và vận hành website, máy chủ đặt tại Malaysia</li><li><strong>Google</strong>: hộp thư Gmail nhận thông báo yêu cầu mới; Google Analytics và Google Ads</li></ul><p class=\"mt-3\">Như vậy, dữ liệu của bạn được lưu trên máy chủ đặt ở nước ngoài. Khi gửi yêu cầu qua website, bạn đồng ý với việc chuyển dữ liệu này. Các đơn vị trên chỉ được dùng dữ liệu để cung cấp dịch vụ cho chúng tôi.</p>",
      },
      {
        h2: "5. Chia sẻ thông tin",
        bodyHtml: "<p>Chúng tôi không bán, cho thuê hoặc chia sẻ thông tin cá nhân của bạn với bên thứ ba vì mục đích thương mại. Ngoài các đơn vị cung cấp dịch vụ ở mục 4, thông tin chỉ được chia sẻ khi có yêu cầu của cơ quan nhà nước có thẩm quyền theo quy định pháp luật.</p>",
      },
      {
        h2: "6. Bảo mật thông tin",
        bodyHtml: "<ul class=\"list-disc pl-6 space-y-1\"><li>Dữ liệu được mã hóa khi truyền giữa trình duyệt, website và cơ sở dữ liệu (HTTPS/SSL)</li><li>Chỉ nhân viên của cửa hàng có tài khoản được cấp mới xem được thông tin khách hàng; mật khẩu tài khoản được mã hóa, không lưu dạng đọc được</li><li>Khu vực quản trị không cho công cụ tìm kiếm truy cập</li></ul>",
      },
      {
        h2: "7. Thời gian lưu trữ",
        bodyHtml: "<p>Thông tin cá nhân được lưu trữ trong thời gian cần thiết để cung cấp dịch vụ hoặc theo yêu cầu pháp lý, tối đa 3 năm kể từ lần liên hệ cuối cùng. Bạn có thể yêu cầu xóa sớm hơn bất kỳ lúc nào (xem mục 8).</p>",
      },
      {
        h2: "8. Quyền của bạn",
        bodyHtml: "<p class=\"mb-2\">Theo Nghị định 13/2023/NĐ-CP, bạn có quyền:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Được biết về việc thu thập và xử lý dữ liệu cá nhân của mình</li><li>Yêu cầu truy cập, chỉnh sửa hoặc xóa thông tin cá nhân</li><li>Rút lại sự đồng ý xử lý dữ liệu bất kỳ lúc nào</li><li>Khiếu nại đến cơ quan nhà nước có thẩm quyền</li></ul><p class=\"mt-3\">Để thực hiện các quyền trên, vui lòng liên hệ <a href=\"mailto:dvdldaiduong@gmail.com\" class=\"text-forest-500 underline\">dvdldaiduong@gmail.com</a> hoặc gọi <a href=\"tel:0941437070\" class=\"text-forest-500 underline\">0941 437 070</a>.</p>",
      },
      {
        h2: "9. Cookie, phân tích và quảng cáo",
        bodyHtml: "<p>Website dùng Google Tag Manager để chạy Google Analytics (đo lượng truy cập) và Google Ads (đo hiệu quả quảng cáo và hiển thị quảng cáo cho người đã ghé website). Các công cụ này dùng cookie. Bạn có thể tắt cookie trong cài đặt trình duyệt, cài tiện ích Google Analytics Opt-out, hoặc tắt quảng cáo cá nhân hóa tại trang Cài đặt quảng cáo của Google.</p>",
      },
      {
        h2: "10. Liên hệ",
        bodyHtml: "<p>Nếu có câu hỏi về chính sách bảo mật, vui lòng liên hệ:</p><address class=\"not-italic mt-2 space-y-1 text-gray-700\"><p><strong>DVDL Đại Dương Ban Mê</strong></p><p>252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk</p><p>Email: <a href=\"mailto:dvdldaiduong@gmail.com\" class=\"text-forest-500 underline\">dvdldaiduong@gmail.com</a></p><p>Điện thoại: <a href=\"tel:0941437070\" class=\"text-forest-500 underline\">0941 437 070</a></p></address>",
      },
    ],
  },
  en: {
    h1: "Privacy Policy",
    lastUpdated: "Last updated: December 2026",
    sections: [
      {
        h2: "1. Introduction",
        bodyHtml: "<p>DVDL Đại Dương Ban Mê (252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk) is committed to protecting our customers&#x27; privacy. This policy explains how we collect, use, store and safeguard your personal data in accordance with Decree 13/2023/ND-CP of Vietnam on personal data protection.</p>",
      },
      {
        h2: "2. Information we collect",
        bodyHtml: "<p class=\"mb-2\">When you send the contact form, the tour enquiry form or an online car booking on this website, we collect what you enter:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Your name, phone number and email address</li><li>The content of your enquiry or notes</li><li>Trip details: pickup point, stops, travel dates and times, number of passengers, vehicle type, distance and estimated price</li><li>The page of this website you sent the request from</li></ul><p class=\"mt-3 mb-2\">In addition:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Technical data: IP address, browser type and pages viewed (through Google Analytics and Google Ads, see section 9)</li><li>When you search for a place on the booking map, the place name is sent through our server to the OpenStreetMap map service to find it and work out the distance. Your name and phone number are not sent with it.</li></ul>",
      },
      {
        h2: "3. How we use it",
        bodyHtml: "<p class=\"mb-2\">We collect this information in order to:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Contact you back to advise on, quote and confirm a car or tour booking</li><li>Keep a history of your requests so we can serve you faster next time</li><li>Send you news of offers and new services (only if you agree)</li><li>Count requests internally to improve our service and website</li><li>Comply with our legal obligations</li></ul>",
      },
      {
        h2: "4. Where it is stored and who processes it",
        bodyHtml: "<p class=\"mb-2\">Requests you send are stored in our customer management system and emailed to our inbox. To run this, we use the following service providers, which process data on our behalf:</p><ul class=\"list-disc pl-6 space-y-1\"><li><strong>Supabase</strong>: database, servers in Japan</li><li><strong>Oracle Cloud</strong>: website hosting, servers in Malaysia</li><li><strong>Google</strong>: the Gmail inbox that receives new requests; Google Analytics and Google Ads</li></ul><p class=\"mt-3\">Your data is therefore stored on servers outside Vietnam. By sending a request through this website, you agree to this transfer. These providers may only use the data to provide their services to us.</p>",
      },
      {
        h2: "5. Sharing your information",
        bodyHtml: "<p>We do not sell, rent or share your personal data with third parties for commercial purposes. Apart from the service providers in section 4, information is disclosed only when requested by a competent state authority, as required by law.</p>",
      },
      {
        h2: "6. How we protect it",
        bodyHtml: "<ul class=\"list-disc pl-6 space-y-1\"><li>Data is encrypted in transit between your browser, the website and the database (HTTPS/SSL)</li><li>Only our staff, with accounts we issue, can see customer information; account passwords are stored hashed, never in readable form</li><li>The admin area is closed to search engines</li></ul>",
      },
      {
        h2: "7. How long we keep it",
        bodyHtml: "<p>Personal data is retained for as long as it is needed to provide our services, or as required by law, up to a maximum of 3 years from your last contact with us. You can ask us to delete it sooner at any time (see section 8).</p>",
      },
      {
        h2: "8. Your rights",
        bodyHtml: "<p class=\"mb-2\">Under Decree 13/2023/ND-CP, you have the right to:</p><ul class=\"list-disc pl-6 space-y-1\"><li>Be informed about the collection and processing of your personal data</li><li>Request access to, correction of, or deletion of your personal data</li><li>Withdraw your consent to data processing at any time</li><li>Lodge a complaint with the competent state authority</li></ul><p class=\"mt-3\">To exercise any of these rights, please contact <a href=\"mailto:dvdldaiduong@gmail.com\" class=\"text-forest-500 underline\">dvdldaiduong@gmail.com</a> or call <a href=\"tel:0941437070\" class=\"text-forest-500 underline\">0941 437 070</a>.</p>",
      },
      {
        h2: "9. Cookies, analytics and advertising",
        bodyHtml: "<p>This website uses Google Tag Manager to run Google Analytics (traffic measurement) and Google Ads (measuring ad performance and showing ads to people who have visited this site). These tools use cookies. You can disable cookies in your browser settings, install the Google Analytics Opt-out add-on, or turn off personalised ads in Google&#x27;s Ad Settings.</p>",
      },
      {
        h2: "10. Contact",
        bodyHtml: "<p>If you have any questions about this privacy policy, please contact us:</p><address class=\"not-italic mt-2 space-y-1 text-gray-700\"><p><strong>DVDL Đại Dương Ban Mê</strong></p><p>252/6 Phan Huy Chú, Buôn Ma Thuột, Đắk Lắk, Vietnam</p><p>Email: <a href=\"mailto:dvdldaiduong@gmail.com\" class=\"text-forest-500 underline\">dvdldaiduong@gmail.com</a></p><p>Phone: <a href=\"tel:0941437070\" class=\"text-forest-500 underline\">0941 437 070</a></p></address>",
      },
    ],
  },
};
