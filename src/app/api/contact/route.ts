import { NextRequest } from "next/server";
import { fail, handleApiError, ok, parseSafeJson } from "@/lib/api";
import { buildContactEmailHtml, sendEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { contactSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`contact:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return fail("Too many messages sent. Please wait before trying again.", 429);
    }

    const body = await parseSafeJson(request);
    const data = contactSchema.parse(body);

    await sendEmail({
      to: process.env.SEED_ADMIN_EMAIL || "admin@scrimforge.gg",
      subject: `[Contact] ${data.subject}`,
      text: `From: ${data.name} <${data.email}>\n\n${data.message}`,
      html: buildContactEmailHtml(data.name, data.email, data.subject, data.message),
      replyTo: data.email,
    });

    return ok({
      received: true,
      message: "Thanks for reaching out! Our tournament staff will reply soon.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

