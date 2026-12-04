import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";

export async function POST(request: NextRequest) {
  const cookie = request.cookies.get("__session")?.value;
  if (cookie) {
    try {
      const decoded = await getFirebaseAdminAuth().verifySessionCookie(cookie, true);
      await getFirebaseAdminAuth().revokeRefreshTokens(decoded.uid);
    } catch {
      // Le cookie est déjà invalide.
    }
  }
  const response = NextResponse.json({ success: true });
  response.cookies.set("__session", "", { maxAge: 0, path: "/" });
  return response;
}
