import { NextResponse } from "next/server";
import { transporter } from "@/lib/brevo";

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export async function POST(req: Request) {
  try {
    const { name, email, message } = await req.json();

    const to = process.env.CONTACT_TO_EMAIL;
    const from = process.env.CONTACT_FROM_EMAIL;

    if (!to || !from) {
      console.error(
        "Contact email error: CONTACT_TO_EMAIL / CONTACT_FROM_EMAIL are not configured."
      );
      return NextResponse.json({ success: false }, { status: 500 });
    }

    await transporter.sendMail({
      from: `"Portfolio" <${from}>`,
      to,
      subject: `New Contact Message from ${name}`,
      replyTo: email,
      html: `
        <h3>New Contact Message</h3>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p>${escapeHtml(message).replace(/\r?\n/g, "<br />")}</p>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Contact email error:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
