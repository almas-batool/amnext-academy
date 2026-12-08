// ─────────────────────────────────────────────────────────────
//  src/lib/services/email.service.ts
//  Transactional emails via Resend.
// ─────────────────────────────────────────────────────────────

import { Resend } from "resend";

const FROM = process.env.EMAIL_FROM ?? "noreply@amnext.academy";
const APP = "AMNEXT ACADEMY";
const BYLINE = "BY AMERICAN NEXUS T.";

/** Prefer a real absolute origin — empty NEXT_PUBLIC_APP_URL becomes http:///… in mail clients. */
function getAppUrl() {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    "https://www.amnext.academy",
    "https://amnext.academy",
  ];
  for (const raw of candidates) {
    const value = raw?.trim().replace(/\/$/, "");
    if (!value) continue;
    try {
      const url = value.includes("://") ? new URL(value) : new URL(`https://${value}`);
      if (url.hostname) return url.origin;
    } catch {
      // try next candidate
    }
  }
  return "https://www.amnext.academy";
}

let resendClient: Resend | null = null;

function getResend() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "RESEND_API_KEY is not configured. Add it in Vercel environment variables.",
    );
  }
  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

// ── Shared layout wrapper ──────────────────────────────────────
function emailLayout(content: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
</head>
<body style="margin:0;padding:0;background:#0f0f1a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 20px">
        <table width="600" cellpadding="0" cellspacing="0" style="background:#1a1a2e;border-radius:16px;overflow:hidden;max-width:600px;width:100%">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:32px 40px">
              <h1 style="margin:0;color:#fff;font-size:28px;font-weight:700;letter-spacing:-0.5px">${APP}</h1>
              <p style="margin:4px 0 0;color:rgba(255,255,255,.7);font-size:12px;letter-spacing:1px">${BYLINE}</p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:24px 40px;border-top:1px solid #2a2a4a">
              <p style="margin:0;color:#555;font-size:12px;text-align:center">
                © ${new Date().getFullYear()} ${APP}. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

const btn = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;margin:20px 0">${label}</a>`;

// ── Emails ─────────────────────────────────────────────────────

export async function sendVerificationEmail(
  email: string,
  name: string,
  token: string
) {
  const url = `${getAppUrl()}/verify-email?token=${token}`;
  return getResend().emails.send({
    from:    FROM,
    to:      email,
    subject: `Verify your ${APP} account`,
    html:    emailLayout(`
      <h2 style="color:#fff;font-size:22px;margin:0 0 8px">Verify your email</h2>
      <p style="color:#a0aec0;font-size:15px;line-height:1.6">Hi ${name || "there"},<br/><br/>
      Click below to verify your email and start learning.</p>
      ${btn(url, "Verify Email")}
      <p style="color:#555;font-size:13px;margin-top:24px">Link expires in 24 hours.</p>
    `),
  });
}

export async function sendPasswordResetEmail(
  email: string,
  name: string,
  token: string
) {
  const url = `${getAppUrl()}/reset-password?token=${encodeURIComponent(token)}`;
  const result = await getResend().emails.send({
    from: FROM,
    to: email,
    subject: `Reset your ${APP} password`,
    html: emailLayout(`
      <h2 style="color:#fff;font-size:22px;margin:0 0 8px">Reset your password</h2>
      <p style="color:#a0aec0;font-size:15px;line-height:1.6">Hi ${name || "there"},<br/><br/>
      Click below to set a new password for your account.</p>
      ${btn(url, "Reset Password")}
      <p style="color:#555;font-size:13px;margin-top:24px">Link expires in 1 hour. If you didn't request this, ignore this email.</p>
    `),
  });
  if (result.error) {
    throw new Error(result.error.message || "Failed to send password reset email");
  }
  return result;
}

export async function sendCertificateEmail(
  email: string,
  name: string,
  certTitle: string,
  certUrl: string,
  certId: string
) {
  const verifyUrl = `${getAppUrl()}/verify/${certId}`;
  return getResend().emails.send({
    from:    FROM,
    to:      email,
    subject: `🎓 Your ${certTitle} Certificate is Ready!`,
    html:    emailLayout(`
      <h2 style="color:#fbbf24;font-size:26px;margin:0 0 8px">Congratulations! 🎉</h2>
      <p style="color:#a0aec0;font-size:15px;line-height:1.6">
        Hi ${name || "there"},<br/><br/>
        You have successfully completed <strong style="color:#fff">${certTitle}</strong> and earned your certificate!
      </p>
      <div style="background:#0f0f1a;border-radius:12px;padding:20px;margin:20px 0">
        <p style="color:#6366f1;margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:1px">Certificate ID</p>
        <code style="color:#fff;font-size:18px;font-weight:700">${certId}</code>
      </div>
      ${btn(certUrl, "Download Certificate")}
      <p style="color:#555;font-size:13px;margin-top:16px">
        Verify at: <a href="${verifyUrl}" style="color:#6366f1">${verifyUrl}</a>
      </p>
    `),
  });
}

const TRAINING_MATERIALS_URL =
  process.env.TRAINING_MATERIALS_URL?.trim() ||
  "https://drive.google.com/drive/folders/14dfN8b4a6wg0WoTrD29jXI0jQR8PrvV-";

const TRAINING_START_COPY =
  process.env.TRAINING_START_COPY?.trim() || "Jan 1st at 7pm CST";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Sent after a successful Stripe payment for a training program. */
export async function sendTrainingEnrollmentEmail(
  email: string,
  name: string,
  courseTitle: string,
) {
  const safeName = escapeHtml(name?.trim() || "there");
  const safeCourse = escapeHtml(courseTitle?.trim() || "your training program");
  const materialsUrl = TRAINING_MATERIALS_URL;
  const startCopy = escapeHtml(TRAINING_START_COPY);
  const p = `style="color:#a0aec0;font-size:15px;line-height:1.7;margin:0 0 16px"`;
  const li = `style="color:#a0aec0;font-size:15px;line-height:1.7;margin:0 0 10px"`;

  return getResend().emails.send({
    from: FROM,
    to: email,
    subject: `Enrollment confirmation — ${courseTitle.trim() || "AMNEXT Academy training"}`,
    html: emailLayout(`
      <p ${p}>Dear ${safeName},</p>
      <p ${p}>
        Thank you for registering for and enrolling in a training program with us.
        We sincerely appreciate your trust and look forward to supporting you throughout your learning journey.
      </p>
      <p ${p}>
        Your course <strong style="color:#fff">${safeCourse}</strong> is starting on ${startCopy}.
      </p>
      <p ${p}>Please find below the complete course material:</p>
      <p ${p}>
        <a href="${materialsUrl}" style="color:#818cf8;word-break:break-all">${materialsUrl}</a>
      </p>
      <p ${p}><strong style="color:#fff">Please review the following important enrollment terms:</strong></p>
      <ul style="padding-left:20px;margin:0 0 16px">
        <li ${li}>
          <strong style="color:#fff">Non-Refundable Fees:</strong> Because this is a personalized, one-on-one training program,
          tuition fees are non-refundable if you do not attend the scheduled training.
        </li>
        <li ${li}>
          <strong style="color:#fff">Postponement:</strong> You may postpone your training once.
          If you need to register again after that, a fee equivalent to 20% of your original tuition fees will apply.
        </li>
        <li ${li}>
          <strong style="color:#fff">Training Resources:</strong> As a registered candidate, you will receive the applicable
          software license keys, tools, and study materials for your course.
        </li>
      </ul>
      <p ${p}><strong style="color:#fbbf24">Bonus: $1000 Worth of Free Online Courses &amp; Coding Practice!</strong></p>
      <p ${p}>
        As an additional benefit, you will receive vouchers for online courses and coding practice valued at $1000.
        You may use these benefits yourself or share them with your friends and family. The vouchers are valid for one year.
      </p>
      <p ${p}><strong style="color:#fff">To access the courses and coding practice:</strong></p>
      <ol style="padding-left:20px;margin:0 0 16px;color:#a0aec0;font-size:15px;line-height:1.7">
        <li style="margin:0 0 8px">Visit <a href="https://www.amnext.academy" style="color:#818cf8">https://www.amnext.academy</a></li>
        <li style="margin:0 0 8px">Register on the website.</li>
        <li style="margin:0 0 8px">
          Apply voucher code <strong style="color:#fff">AMNEXT0755</strong> to access the eligible courses and coding practice resources,
          make sure that you pay the complete fees before starting the course.
        </li>
      </ol>
      <p ${p}>
        Thank you again for choosing AMNEXT Academy. We wish you every success in your training and future career.
      </p>
      <p style="color:#a0aec0;font-size:14px;line-height:1.7;margin:24px 0 0;border-top:1px solid #2a2a4a;padding-top:20px">
        <strong style="color:#fff">Contact Us:</strong><br/>
        American Nexus T<br/>
        Phone: +1 (917) 808-7849<br/>
        <a href="mailto:sales@amnext.tech" style="color:#818cf8">sales@amnext.tech</a>
        /
        <a href="https://amnext.tech" style="color:#818cf8">https://amnext.tech</a><br/>
        6400 N Cicero Ave,<br/>
        Lincolnwood, Illinois- 60712.
      </p>
    `),
  });
}

/** Sent when a training Stripe Checkout payment fails or is not completed. */
export async function sendTrainingPaymentFailedEmail(
  email: string,
  name: string,
  courseTitle: string,
  reason: "failed" | "expired" = "failed",
) {
  const safeName = escapeHtml(name?.trim() || "there");
  const safeCourse = escapeHtml(courseTitle?.trim() || "your training program");
  const retryUrl = `${getAppUrl()}/course-payment`;
  const p = `style="color:#a0aec0;font-size:15px;line-height:1.7;margin:0 0 16px"`;
  const intro =
    reason === "expired"
      ? "We noticed your checkout session for the training program below expired before payment was completed."
      : "We were unable to complete your payment for the training program below. Your card was not charged for a successful enrollment.";

  return getResend().emails.send({
    from: FROM,
    to: email,
    subject: `Payment unsuccessful — ${courseTitle.trim() || "AMNEXT Academy training"}`,
    html: emailLayout(`
      <h2 style="color:#fff;font-size:22px;margin:0 0 12px">Payment was not completed</h2>
      <p ${p}>Dear ${safeName},</p>
      <p ${p}>${intro}</p>
      <p ${p}>
        Course: <strong style="color:#fff">${safeCourse}</strong>
      </p>
      <p ${p}>
        This can happen if the payment was declined, cancelled, timed out, or could not be confirmed by the bank.
        No training enrollment was activated for this attempt.
      </p>
      <p ${p}>
        You can try again anytime with a different card or payment method. If you continue to see issues,
        contact our team and we will help you finish enrollment.
      </p>
      ${btn(retryUrl, "Try payment again")}
      <p style="color:#a0aec0;font-size:14px;line-height:1.7;margin:24px 0 0;border-top:1px solid #2a2a4a;padding-top:20px">
        <strong style="color:#fff">Need help?</strong><br/>
        American Nexus T<br/>
        Phone: +1 (917) 808-7849<br/>
        <a href="mailto:sales@amnext.tech" style="color:#818cf8">sales@amnext.tech</a>
        /
        <a href="https://amnext.tech" style="color:#818cf8">https://amnext.tech</a>
      </p>
    `),
  });
}
