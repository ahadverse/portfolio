import nodemailer from "nodemailer";

const { BREVO_SMTP_USER, BREVO_SMTP_PASS } = process.env;

if (!BREVO_SMTP_USER || !BREVO_SMTP_PASS) {
  // Fail loudly at import time rather than silently swallowing sends later.
  console.warn(
    "[brevo] BREVO_SMTP_USER / BREVO_SMTP_PASS are not set — contact form sends will fail. See .env.example."
  );
}

export const transporter = nodemailer.createTransport({
  host: process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com",
  port: Number(process.env.BREVO_SMTP_PORT || 587),
  secure: false,
  auth: {
    user: BREVO_SMTP_USER,
    pass: BREVO_SMTP_PASS,
  },
});
