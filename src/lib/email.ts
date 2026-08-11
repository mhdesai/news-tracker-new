import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export type DigestArticle = {
  title: string;
  link: string;
  source?: string | null;
};

export type DigestGroup = {
  companyName: string;
  articles: DigestArticle[];
};

/**
 * Sends a magic-link sign-in email. Called by NextAuth's EmailProvider.
 */
export async function sendVerificationRequest(params: {
  identifier: string;
  url: string;
}) {
  const { identifier, url } = params;
  await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to: identifier,
    subject: "Sign in to Company News Tracker",
    html: `
      <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto;">
        <p style="font-family: monospace; letter-spacing: 1px; color: #9AA3B5; text-transform: uppercase; font-size: 12px;">Company News Tracker</p>
        <h2 style="margin: 8px 0 16px;">Sign in</h2>
        <p>Click the link below to sign in. It expires in 24 hours.</p>
        <p><a href="${url}" style="display:inline-block;padding:10px 18px;background:#0F1420;color:#EDEAE2;text-decoration:none;border-radius:4px;">Sign in</a></p>
        <p style="color:#9AA3B5;font-size:12px;">If you didn't request this, you can ignore this email.</p>
      </div>
    `,
  });
}

/**
 * Sends one digest email to a user summarizing new articles across
 * all the companies they follow.
 */
export async function sendDigestEmail(to: string, groups: DigestGroup[]) {
  const totalCount = groups.reduce((sum, g) => sum + g.articles.length, 0);
  if (totalCount === 0) return;

  const sections = groups
    .map((g) => {
      const items = g.articles
        .map(
          (a) => `
        <li style="margin-bottom: 10px;">
          <a href="${a.link}" style="color:#0F1420; text-decoration:none; font-weight:600;">${escapeHtml(
            a.title
          )}</a>
          ${a.source ? `<div style="font-family:monospace;font-size:11px;color:#9AA3B5;text-transform:uppercase;">${escapeHtml(a.source)}</div>` : ""}
        </li>`
        )
        .join("");
      return `
        <h3 style="font-family: monospace; text-transform: uppercase; letter-spacing: 0.5px; font-size: 13px; border-bottom: 1px solid #2A3242; padding-bottom: 6px; margin-top: 24px;">${escapeHtml(
          g.companyName
        )}</h3>
        <ul style="list-style: none; padding: 0; margin: 12px 0 0;">${items}</ul>
      `;
    })
    .join("");

  await resend.emails.send({
    from: process.env.EMAIL_FROM!,
    to,
    subject: `${totalCount} new update${totalCount === 1 ? "" : "s"} — Company News Tracker`,
    html: `
      <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto;">
        <p style="font-family: monospace; letter-spacing: 1px; color: #9AA3B5; text-transform: uppercase; font-size: 12px;">Company News Tracker — Digest</p>
        ${sections}
        <p style="margin-top: 32px; font-size: 12px; color: #9AA3B5;">You're receiving this because you're tracking these companies. Manage your list in the dashboard.</p>
      </div>
    `,
  });
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
