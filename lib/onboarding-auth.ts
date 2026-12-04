import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { getSupabaseServer } from "@/lib/supabase-server";

export async function requireOnboardingUser(request: NextRequest) {
  const cookie = request.cookies.get("__session")?.value;
  if (!cookie) {
    return { response: NextResponse.json({ error: "Connexion requise." }, { status: 401 }) };
  }

  let uid: string;
  try {
    const decoded = await getFirebaseAdminAuth().verifySessionCookie(cookie, true);
    if (!decoded.email_verified) {
      return { response: NextResponse.json({ error: "Adresse email non vérifiée." }, { status: 403 }) };
    }
    uid = decoded.uid;
  } catch {
    return { response: NextResponse.json({ error: "Session invalide ou expirée." }, { status: 401 }) };
  }

  const supabase = getSupabaseServer();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, onboarding_status")
    .eq("firebase_uid", uid)
    .is("deleted_at", null)
    .maybeSingle();

  if (error) {
    console.error("Chargement du profil questionnaire impossible:", error.message);
    return { response: NextResponse.json({ error: "Impossible de charger votre profil." }, { status: 500 }) };
  }
  if (!profile) {
    return { response: NextResponse.json({ error: "Profil introuvable." }, { status: 404 }) };
  }

  return { supabase, userId: profile.id, onboardingStatus: profile.onboarding_status };
}
