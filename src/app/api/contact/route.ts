import { NextRequest, NextResponse } from 'next/server'
import nodemailer from 'nodemailer'
import { escapeHtml } from '../booking/email'
import { adminLeadUrl, createLead, markEmailSent, normalizePhone, refererPath } from '@/lib/crm/leads'
import { leadVisitInfo } from '@/lib/visits/request'

/**
 * Enquiries from the contact page, the footer and the tour booking form.
 *
 * The request is saved to the CRM (/admin) first, then emailed to staff, so a
 * mail failure never loses it. The footer form has no name or phone fields: it
 * sends placeholders and puts the visitor's phone or email in `content`.
 */

// Placeholders sent by src/features/footer.tsx.
const FOOTER_NAME = 'SOMEONE'
const FOOTER_PHONE = 'KHÔNG CÓ'

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER!,
      pass: process.env.EMAIL_PASS!,
    },
  })
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ message: 'Dữ liệu không hợp lệ', success: false }, { status: 400 })
  }

  const name = str(body.name, 100)
  const phone = str(body.phone, 30)
  const content = str(body.content, 4000)

  // Both forms post the locale of the page the visitor was on. The email stays
  // in Vietnamese — whoever reads the inbox works in Vietnamese — but it has to
  // say when the enquiry came from an English page, so staff know to reply in
  // English. Anything other than 'en' is treated as Vietnamese.
  const isEnglish = body.locale === 'en'
  const localeTag = isEnglish ? ' [EN]' : ''

  if (!name || !phone || !content) {
    return NextResponse.json(
      { message: 'Vui lòng điền đầy đủ thông tin', success: false },
      { status: 400 }
    )
  }

  const fromFooter = name === FOOTER_NAME && phone === FOOTER_PHONE
  const footerEmail = fromFooter && content.includes('@') ? content : ''
  const footerPhone = fromFooter && !footerEmail ? content : ''

  let leadId: number | null = null
  try {
    leadId = await createLead({
      source: 'contact',
      locale: isEnglish ? 'en' : 'vi',
      name: fromFooter ? 'Khách để lại liên hệ' : name,
      phone: fromFooter ? (normalizePhone(footerPhone) ?? '') : phone,
      email: footerEmail,
      message: fromFooter ? '' : content,
      page: refererPath(request.headers.get('referer')),
      visit: leadVisitInfo(request),
    })
  } catch (error) {
    console.error('Contact save error:', error)
  }

  const adminLink = leadId
    ? `<p style="margin: 10px 0;"><a href="${adminLeadUrl(leadId)}" style="color: #2d5a3d;">Mở trong quản trị →</a></p>`
    : ''
  const safeName = escapeHtml(name)
  const safePhone = escapeHtml(phone)
  const telDigits = phone.replace(/[^\d+]/g, '')

  try {
    const transporter = createTransporter()

    await transporter.sendMail({
      from: process.env.EMAIL_USER!,
      to: process.env.ADMIN_EMAIL!,
      subject: `Yêu cầu mới từ ${name.replace(/[\r\n]/g, ' ')}${localeTag}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d5a3d; border-bottom: 2px solid #2d5a3d; padding-bottom: 10px;">
            🔔 Có yêu cầu mới từ website
          </h2>
          ${isEnglish
            ? `<p style="background-color: #fff4d6; border-left: 4px solid #e0a800; padding: 12px; margin: 16px 0; font-weight: bold;">
                 🌐 Khách gửi từ trang tiếng Anh — vui lòng phản hồi bằng tiếng Anh.
               </p>`
            : ''}

          <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 10px 0;"><strong>👤 Họ tên:</strong> ${safeName}</p>
            <p style="margin: 10px 0;"><strong>📱 Số điện thoại:</strong>
              <a href="tel:${telDigits}" style="color: #2d5a3d;">${safePhone}</a>
            </p>
            <p style="margin: 10px 0;"><strong>💬 Nội dung yêu cầu:</strong></p>
            <div style="background-color: white; padding: 15px; border-left: 4px solid #2d5a3d; margin: 10px 0;">
              ${escapeHtml(content).replace(/\n/g, '<br>')}
            </div>
            <p style="margin: 10px 0; color: #666;">
              <strong>🕒 Thời gian:</strong> ${new Date().toLocaleString('vi-VN', {
                timeZone: 'Asia/Ho_Chi_Minh'
              })}
            </p>
            ${adminLink}
          </div>

          <div style="text-align: center; margin: 20px 0;">
            <a href="tel:${telDigits}"
               style="background-color: #2d5a3d; color: white; padding: 12px 24px;
                      text-decoration: none; border-radius: 6px; display: inline-block;">
              📞 Gọi ngay
            </a>
          </div>
        </div>
      `,
    })

    console.log(`New contact request [${isEnglish ? 'en' : 'vi'}]${leadId ? ` lead #${leadId}` : ''} at ${new Date().toISOString()}`)
    if (leadId) await markEmailSent(leadId).catch(() => {})

    return NextResponse.json({ message: 'Gửi yêu cầu thành công', success: true }, { status: 200 })
  } catch (error) {
    console.error('Contact form error:', error)

    // Saved in /admin, so the visitor's request did go through.
    if (leadId) {
      return NextResponse.json({ message: 'Gửi yêu cầu thành công', success: true }, { status: 200 })
    }

    return NextResponse.json(
      {
        message: 'Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau.',
        success: false
      },
      { status: 500 }
    )
  }
}
