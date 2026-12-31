import { Resend } from 'resend';
import { NextResponse } from 'next/server';
import { LIMITS, TRAP_FIELD } from '@/lib/contact';
import { createRateLimiter } from '@/lib/rate-limit';
import { siteConfig } from '@/lib/site';

const resend = new Resend(process.env.RESEND_API_KEY);
const fromEmail = 'Ayush Sharma <hello@ayushsharma.me>';
const notifyEmail = 'ayush2162002@gmail.com';

const HOUR = 60 * 60 * 1000;
const perVisitor = createRateLimiter({ limit: 5, windowMs: HOUR });
// A ceiling for everyone together, in case the visitor's address is being faked.
const overall = createRateLimiter({ limit: 40, windowMs: HOUR });

// Roomy enough for every field at its limit, even if each character needs escaping.
const MAX_BODY = 40_000;

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const fail = (status, error, headers) => NextResponse.json({ error }, { status, headers });

/* Browsers always name the page a POST came from; it has to be this site. */
function isSameOrigin(request) {
  try {
    return new URL(request.headers.get('origin')).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/* Cloudflare sits in front of Vercel, so the usual forwarded headers hold Cloudflare's
   own address, shared by many visitors. Its header has the real one. */
const visitorIp = (request) => request.headers.get('cf-connecting-ip') || request.headers.get('x-real-ip') || 'unknown';

const text = (value) => (typeof value === 'string' ? value.trim() : '');

const escapeHtml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export async function POST(request) {
  if (!isSameOrigin(request)) return fail(403, 'This form only works from the site itself.');

  let body;
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return fail(413, 'That message is too long.');
    body = JSON.parse(raw);
  } catch {
    return fail(400, 'That message could not be read.');
  }

  // Looks like success, so a script learns nothing from being caught.
  if (text(body?.[TRAP_FIELD])) return NextResponse.json({ success: true });

  // Control characters have no place in a one-line field, least of all in the subject.
  const name = text(body?.name).replace(/[\u0000-\u001f\u007f]+/g, ' ');
  const email = text(body?.email);
  const message = text(body?.message);

  if (!name) return fail(400, 'Please add your name.');
  if (name.length > LIMITS.name) return fail(400, `Please keep your name under ${LIMITS.name} characters.`);
  if (email.length > LIMITS.email || !isValidEmail(email)) return fail(400, 'Please enter a valid email address.');
  if (!message) return fail(400, 'Please write a message.');
  if (message.length > LIMITS.message) return fail(400, `Please keep your message under ${LIMITS.message} characters.`);

  const wait = perVisitor(visitorIp(request)) || overall('all');
  if (wait) return fail(429, `Too many messages for now. Please email ${siteConfig.author.email} instead.`, { 'Retry-After': String(wait) });

  try {
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

    const html = `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0c0d10; background-image: radial-gradient(rgba(255,255,255,0.10) 1px, transparent 1.2px); background-size: 18px 18px; padding: 40px 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 500px; margin: 0 auto; background-color: #131419; border: 1px solid rgba(255,255,255,0.08); border-radius: 10px;">
              <tr>
                <td style="padding: 40px 40px 32px;">
                  <p style="margin: 0 0 18px; font-size: 15px; line-height: 1.6; color: #e5e7eb;">
                    New contact form submission
                  </p>
                  <div style="padding: 18px 20px; background-color: #0c0d10; border: 1px solid rgba(255,255,255,0.07); border-radius: 8px; font-size: 14px; line-height: 1.65; color: #cbd5e1;">
                    <p style="margin: 0 0 10px;">
                      <span style="color: #9ca3af;">Name:</span> ${safeName}<br>
                      <span style="color: #9ca3af;">Email:</span> <a href="mailto:${safeEmail}" style="color: #93c5fd; text-decoration: none;">${safeEmail}</a>
                    </p>
                    <p style="margin: 0;">${safeMessage}</p>
                  </div>
                  <p style="margin: 32px 0 0; font-size: 15px; line-height: 1.6; color: #9ca3af;">
                    Reply directly to this email to reach ${safeName}.
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    `;

    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [notifyEmail],
      replyTo: email,
      subject: `New message from ${name} (${email})`,
      html,
    });
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Contact email failed:', error);
    return fail(500, `Could not send your message. Please email ${siteConfig.author.email} instead.`);
  }
}
