
import "dotenv/config";
import { Resend } from "resend";

// ==========================================
// 1. CONFIGURATION
// ==========================================

const apiKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM;

if (!apiKey?.trim()) {
 throw new Error("RESEND_API_KEY is missing.");
}

if (!emailFrom?.trim()) {
 throw new Error("EMAIL_FROM is missing.");
}

const resend = new Resend(apiKey);
const EMAIL_FROM = emailFrom;

// ==========================================
// 2. BRAND DESIGN TOKENS
// ==========================================

const BRAND = {
 charcoal: "#171923",
 blue: "#356AE6",
 white: "#FFFFFF",
 background: "#F5F6F8",
 border: "#E8E9ED",
 text: "#424650",
 muted: "#777D89",
 noticeBackground: "#F5F6F8",
};

// ==========================================
// 3. SHARED UTILITIES
// ==========================================

function escapeHtml(value: string): string {
 const entities: Record<string, string> = {
 "&": "&amp;",
 "<": "&lt;",
 ">": "&gt;",
 '"': "&quot;",
 "'": "&#39;",
 };

 return value.replace(/[&<>"']/g, (character) => {
 return entities[character] ?? character;
 });
}

interface BrandedEmailOptions {
 preheader: string;
 badge: string;
 heading: string;
 greeting: string;
 paragraphs: string[];
 buttonLabel: string;
 actionUrl: string;
 noticeTitle: string;
 noticeText: string;
}

// ==========================================
// 4. REUSABLE EMAIL TEMPLATE
// ==========================================

function renderBrandedEmail(options: BrandedEmailOptions): string {
 const safe = {
 preheader: escapeHtml(options.preheader),
 badge: escapeHtml(options.badge),
 heading: escapeHtml(options.heading),
 greeting: escapeHtml(options.greeting),
 buttonLabel: escapeHtml(options.buttonLabel),
 actionUrl: escapeHtml(options.actionUrl),
 noticeTitle: escapeHtml(options.noticeTitle),
 noticeText: escapeHtml(options.noticeText),
 };

 const paragraphs = options.paragraphs
 .map(
 (paragraph) => `
 <p style="
 margin: 0 0 16px;
 font-size: 15px;
 line-height: 1.7;
 color: ${BRAND.text};
 ">
 ${escapeHtml(paragraph)}
 </p>
 `
 )
 .join("");

 return `
 <!DOCTYPE html>
 <html lang="en">
 <head>
 <meta charset="UTF-8">
 <meta name="viewport" content="width=device-width, initial-scale=1.0">
 <title>${safe.badge} | Study Hub.</title>
 </head>

 <body style="
 margin: 0;
 padding: 32px 16px;
 background-color: ${BRAND.background};
 font-family: Arial, Helvetica, sans-serif;
 color: ${BRAND.charcoal};
 ">

 <!-- Hidden preview text -->
 <div style="
 display: none;
 max-height: 0;
 overflow: hidden;
 opacity: 0;
 color: transparent;
 ">
 ${safe.preheader}
 </div>

 <table
 role="presentation"
 width="100%"
 cellspacing="0"
 cellpadding="0"
 border="0"
 style="max-width: 560px; margin: 0 auto;"
 >

 <!-- Brand header -->
 <tr>
 <td style="padding: 8px 4px 24px;">

 <span style="
 font-size: 25px;
 font-weight: 800;
 letter-spacing: -1.2px;
 color: ${BRAND.charcoal};
 ">
 Study Hub.<span style="color: ${BRAND.blue};">.</span>
 </span>

 </td>
 </tr>

 <!-- Main card -->
 <tr>
 <td style="
 padding: 38px 32px;
 background-color: ${BRAND.white};
 border: 1px solid ${BRAND.border};
 border-radius: 12px;
 ">

 <!-- Email category -->
 <div style="
 display: inline-block;
 padding: 7px 11px;
 background-color: ${BRAND.background};
 border-radius: 5px;
 font-size: 10px;
 font-weight: 700;
 letter-spacing: 1px;
 color: ${BRAND.muted};
 text-transform: uppercase;
 ">
 ${safe.badge}
 </div>

 <!-- Heading -->
 <h1 style="
 margin: 25px 0 20px;
 font-size: 28px;
 line-height: 1.3;
 letter-spacing: -0.8px;
 font-weight: 700;
 color: ${BRAND.charcoal};
 ">
 ${safe.heading}
 </h1>

 <!-- Greeting -->
 <p style="
 margin: 0 0 16px;
 font-size: 15px;
 line-height: 1.7;
 color: ${BRAND.text};
 ">
 Hi ${safe.greeting},
 </p>

 <!-- Main message -->
 ${paragraphs}

 <!-- Primary action -->
 <table
 role="presentation"
 cellspacing="0"
 cellpadding="0"
 border="0"
 style="margin-top: 26px;"
 >
 <tr>
 <td
 align="center"
 bgcolor="${BRAND.blue}"
 style="border-radius: 7px;"
 >
 <a
 href="${safe.actionUrl}"
 style="
 display: inline-block;
 padding: 15px 26px;
 color: ${BRAND.white};
 font-size: 14px;
 font-weight: 700;
 text-decoration: none;
 border-radius: 7px;
 "
 >
 ${safe.buttonLabel}
 </a>
 </td>
 </tr>
 </table>

 <!-- Fallback link -->
 <p style="
 margin: 28px 0 8px;
 font-size: 12px;
 line-height: 1.6;
 color: ${BRAND.muted};
 ">
 If the button doesn't work, copy this link into your browser:
 </p>

 <p style="
 margin: 0;
 font-size: 12px;
 line-height: 1.7;
 word-break: break-all;
 ">
 <a
 href="${safe.actionUrl}"
 style="color: ${BRAND.blue};"
 >
 ${safe.actionUrl}
 </a>
 </p>

 <!-- Security notice -->
 <table
 role="presentation"
 width="100%"
 cellspacing="0"
 cellpadding="0"
 border="0"
 style="
 margin-top: 30px;
 background-color: ${BRAND.noticeBackground};
 border-radius: 7px;
 "
 >
 <tr>
 <td style="padding: 16px;">

 <p style="
 margin: 0 0 5px;
 font-size: 12px;
 font-weight: 700;
 color: ${BRAND.charcoal};
 ">
 ${safe.noticeTitle}
 </p>

 <p style="
 margin: 0;
 font-size: 12px;
 line-height: 1.7;
 color: ${BRAND.text};
 ">
 ${safe.noticeText}
 </p>

 </td>
 </tr>
 </table>

 </td>
 </tr>

 <!-- Footer -->
 <tr>
 <td style="
 padding: 28px 12px 12px;
 text-align: center;
 ">

 <p style="
 margin: 0 0 8px;
 font-size: 13px;
 font-weight: 700;
 color: ${BRAND.charcoal};
 ">
 Study Hub.
 </p>

 <p style="
 margin: 0 0 12px;
 font-size: 12px;
 line-height: 1.7;
 color: ${BRAND.muted};
 ">
 Helping students make every academic day count.
 </p>

 <p style="
 margin: 0 0 12px;
 font-size: 11px;
 color: ${BRAND.muted};
 ">
 Built with purpose by MetricsLabs Africa.
 </p>

 <p style="
 margin: 0;
 font-size: 10px;
 color: #9A9FAA;
 ">
 Automated account message. Please do not reply.
 </p>

 </td>
 </tr>

 </table>

 </body>
 </html>
 `;
}

// ==========================================
// 5. EMAIL VERIFICATION
// ==========================================

export async function sendVerificationEmail(
 email: string,
 firstName: string,
 verificationUrl: string
) {
 const name = firstName.trim();

 const html = renderBrandedEmail({
 preheader: "One quick step before you get started with Study Hub.",
 badge: "Account verification",
 heading: "Your academic journey starts here.",
 greeting: name,

 paragraphs: [
 "Welcome to Study Hub. We're genuinely excited to have you here!",
 "You've taken the first step towards making your academic life more organised, focused and productive.",
 "Before we get started, we just need to confirm that this email address belongs to you.",
 ],

 buttonLabel: "Verify my email address",
 actionUrl: verificationUrl,

 noticeTitle: "A little heads-up",
 noticeText:
 "This verification link expires in 30 minutes and can only be used once. If you didn't create a Study Hub. account, you can safely ignore this email.",
 });

 const text = `
Study Hub.

Your academic journey starts here.

Hi ${name},

Welcome to Study Hub. We're genuinely excited to have you here!

You've taken the first step towards making your academic life more organised, focused and productive.

Before we get started, we just need to confirm that this email address belongs to you.

Verify your email address:
${verificationUrl}

A LITTLE HEADS-UP
This verification link expires in 30 minutes and can only be used once.

If you didn't create a Study Hub. account, you can safely ignore this email.

Study Hub.
Helping students make every academic day count.
Built with purpose by MetricsLabs Africa.
 `;

 const { data, error } = await resend.emails.send({
 from: EMAIL_FROM,
 to: email,
 subject: "Welcome to Study Hub. — verify your email",
 html,
 text,
 });

 if (error) {
 throw new Error(`Verification email failed: ${error.message}`);
 }

 return data;
}

// ==========================================
// 6. PASSWORD RESET
// ==========================================

export async function sendPasswordResetEmail(
 email: string,
 firstName: string,
 resetUrl: string
): Promise<void> {
 const name = firstName.trim();

 const html = renderBrandedEmail({
 preheader: "Reset your Study Hub. password securely.",
 badge: "Account security",
 heading: "Let's get you back on track.",
 greeting: name,

 paragraphs: [
 "We received a request to reset your Study Hub. password.",
 "No worries — you can create a new password using the button below.",
 ],

 buttonLabel: "Reset my password",
 actionUrl: resetUrl,

 noticeTitle: "A quick security note",
 noticeText:
 "This password-reset link expires in 30 minutes and can only be used once. If you didn't request a password reset, simply ignore this email.",
 });

 const text = `
Study Hub.

Let's get you back on track.

Hi ${name},

We received a request to reset your Study Hub. password.

You can create a new password using this link:

${resetUrl}

A QUICK SECURITY NOTE
This password-reset link expires in 30 minutes and can only be used once.

If you didn't request a password reset, simply ignore this email.

Study Hub.
Helping students make every academic day count.
Built with purpose by MetricsLabs Africa.
 `;

 const { error } = await resend.emails.send({
 from: EMAIL_FROM,
 to: email,
 subject: "Reset your Study Hub. password",
 html,
 text,
 });

 if (error) {
 throw new Error(`Password reset email failed: ${error.message}`);
 }
}


export async function sendWelcomeEmail(
 email: string,
 firstName: string
): Promise<void> {
 const name = firstName.trim();

 const html = renderBrandedEmail({
 preheader: "Your Study Hub. account is ready. Let's get started!",
 badge: "Welcome to Study Hub.",
 heading: "Your academic journey starts here.",
 greeting: name,

 paragraphs: [
 "Your email has been verified and your Study Hub. account is now active.",
 "Study Hub. is designed to help you bring structure to your academic life, stay organised and make every study session count.",
 "We're glad to have you with us. It's time to make your academic days count.",
 ],

 buttonLabel: "Explore Study Hub.",
 actionUrl: process.env.APP_URL ?? "http://localhost:5173",

 noticeTitle: "A little reminder",
 noticeText:
 "Your academic journey is yours to shape. Start by setting up your semester and organising your learning activities.",
 });

 const text = `
Study Hub.

Your academic journey starts here.

Hi ${name},

Your email has been verified and your Study Hub. account is now active.

Study Hub. is designed to help you bring structure to your academic life, stay organised and make every study session count.

We're glad to have you with us. It's time to make your academic days count.

Explore Study Hub.:
${process.env.APP_URL ?? "http://localhost:5173"}

A LITTLE REMINDER
Your academic journey is yours to shape. Start by setting up your semester and organising your learning activities.

Study Hub.
Helping students make every academic day count.
Built with purpose by MetricsLabs Africa.
 `;

 const { error } = await resend.emails.send({
 from: EMAIL_FROM,
 to: email,
 subject: "You're in! Welcome to Study Hub. ",
 html,
 text,
 });

 if (error) {
 throw new Error(`Welcome email failed: ${error.message}`);
 }
}


export async function sendPasswordChangedEmail(
  email: string,
  firstName: string
): Promise<void> {
  const name = firstName.trim();

  const html = renderBrandedEmail({
    preheader: "Your Study Hub. password has been changed.",
    badge: "Security notification",
    heading: "Your password has been updated.",
    greeting: name,

    paragraphs: [
      "This is a confirmation that your Study Hub. account password has been successfully changed.",
      "You can now use your new password the next time you sign in.",
    ],

    buttonLabel: "Go to Study Hub.",
    actionUrl: process.env.APP_URL ?? "http://localhost:5173",

    noticeTitle: "Wasn't this you?",
    noticeText:
      "If you didn't make this change, contact the Study Hub. support team immediately and secure your account.",
  });

  const text = `
Study Hub.

Your password has been updated.

Hi ${name},

This is a confirmation that your Study Hub. account password has been successfully changed.

You can now use your new password the next time you sign in.

Visit Study Hub.:
${process.env.APP_URL ?? "http://localhost:5173"}

WASN'T THIS YOU?
If you didn't make this change, contact the Study Hub. support team immediately and secure your account.

Study Hub.
Helping students make every academic day count.
Built with purpose by MetricsLabs Africa.
  `;

  const { error } = await resend.emails.send({
    from: EMAIL_FROM,
    to: email,
    subject: "Your Study Hub. password has been changed",
    html,
    text,
  });

  if (error) {
    throw new Error(`Password change notification failed: ${error.message}`);
  }
}
