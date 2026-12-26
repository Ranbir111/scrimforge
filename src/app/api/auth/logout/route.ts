import { clearSessionCookie } from "@/lib/auth";
import { ok } from "@/lib/api";

export async function POST() {
  const response = ok({ loggedOut: true });
  clearSessionCookie(response);
  return response;
}

