import type { APIRoute } from 'astro';
import { Resend } from 'resend';

const RESEND_API_KEY = import.meta.env.RESEND_API_KEY;
const RESEND_FROM = import.meta.env.RESEND_FROM_EMAIL || 'noreply@kailash2026.com';
const ADMIN_EMAIL = 'kailash2026Lucas@outlook.com';

const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    let body: Record<string, string> = {};
    try {
      body = await request.json();
    } catch {
      // ignore malformed body
    }
    const { name, email, subject, message } = body;

    // Basic validation
    if (!name || !email || !message) {
      return new Response(JSON.stringify({ error: '请填写必填项' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Format details for admin
    const details = [
      `📩 新联系信息`,
      `━━━━━━━━━━━━━`,
      `主题: ${subject || '一般咨询'}`,
      `姓名: ${name}`,
      `邮箱: ${email}`,
      `内容: ${message}`,
      `━━━━━━━━━━━━━`,
      `时间: ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
    ].join('\n');

    // 1. Notify admin
    if (resend) {
      await resend.emails.send({
        from: `Kailash 2026 <${RESEND_FROM}>`,
        to: ADMIN_EMAIL,
        subject: `📩 新联系 - ${subject || '一般咨询'} - ${name}`,
        text: details,
      });
    }

    // 2. Auto-acknowledge to customer
    let ackSent = false;
    if (resend && email) {
      try {
        await resend.emails.send({
          from: `Kailash 2026 <${RESEND_FROM}>`,
          to: email,
          subject: `✅ We received your message - Kailash 2026`,
          text: `Dear ${name},\n\nThank you for contacting Kailash 2026. We have received your message and will get back to you within 24-48 hours.\n\nYour message:\n${message}\n\nWith blessings from Kailash,\nThe Kailash 2026 Team\n📧 kailash2026Lucas@outlook.com`,
        });
        ackSent = true;
      } catch (err) {
        console.error('Failed to send contact ack:', err);
      }
    }

    return new Response(JSON.stringify({ success: true, ackSent }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('Contact API error:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: '服务器错误，请稍后重试', detail: msg }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
