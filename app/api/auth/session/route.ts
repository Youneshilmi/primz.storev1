import { NextRequest, NextResponse } from "next/server";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { getSupabaseServer } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const cookie = request.cookies.get("__session")?.value;
  if (!cookie) return NextResponse.json({ authenticated: false });

  try {
    await getFirebaseAdminAuth().verifySessionCookie(cookie, true);
    return NextResponse.json({ authenticated: true });
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
        ? error.code
        : null;
    if (["auth/invalid-session-cookie", "auth/session-cookie-expired", "auth/session-cookie-revoked"].includes(code ?? "")) {
      const response = NextResponse.json({ authenticated: false });
      response.cookies.set("__session", "", { maxAge: 0, path: "/" });
      return response;
    }

    console.error(
      "Vérification de la session impossible:",
      error instanceof Error ? error.message : "Erreur inconnue",
    );
    return NextResponse.json({ error: "Impossible de vérifier la session." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (request.headers.get("x-csrf-token") !== "session") {
    return NextResponse.json({ error: "Requête refusée" }, { status: 403 });
  }
  const { idToken } = await request.json();
  if (typeof idToken !== "string") {
    return NextResponse.json({ error: "Jeton requis" }, { status: 400 });
  }

  const auth = getFirebaseAdminAuth();
  const decoded = await auth.verifyIdToken(idToken);
  if (!decoded.email_verified) {
    return NextResponse.json({ error: "Email non vérifié" }, { status: 403 });
  }
  if (!decoded.email) {
    return NextResponse.json({ error: "Adresse email requise." }, { status: 400 });
  }

  const supabase = getSupabaseServer();
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, deleted_at")
    .eq("firebase_uid", decoded.uid)
    .maybeSingle();

  if (profileError) {
    console.error("Chargement du profil après connexion impossible:", profileError.message);
    return NextResponse.json({ error: "Impossible de charger votre profil." }, { status: 500 });
  }
  if (profile?.deleted_at) {
    return NextResponse.json({ error: "Ce compte a été supprimé. Contactez l'assistance si nécessaire." }, { status: 403 });
  }

  let activeProfile = profile;
  if (!activeProfile) {
    const { data: createdProfile, error: insertError } = await supabase
      .from("profiles")
      .insert({
        firebase_uid: decoded.uid,
        email: decoded.email,
        display_name: decoded.name ?? null,
        role: "charbonneur",
      })
      .select("id, role, deleted_at")
      .single();
    if (insertError) {
      console.error("Création du profil après connexion impossible:", insertError.message);
      return NextResponse.json({ error: "Impossible de créer votre profil. Réessayez." }, { status: 500 });
    }
    activeProfile = createdProfile;
  }
  if (!activeProfile) {
    console.error("Profil utilisateur absent après la tentative de création.");
    return NextResponse.json({ error: "Impossible de charger votre profil." }, { status: 500 });
  }

  try {
    await auth.setCustomUserClaims(decoded.uid, { role: activeProfile.role ?? "charbonneur" });
  } catch (error) {
    console.error(
      "Mise à jour du rôle après connexion impossible:",
      error instanceof Error ? error.message : "Erreur inconnue",
    );
    return NextResponse.json({ error: "Impossible de préparer votre session." }, { status: 500 });
  }

  const cookie = await auth.createSessionCookie(idToken, { expiresIn: 5 * 24 * 60 * 60 * 1000 });
  const response = NextResponse.json({ success: true });
  response.cookies.set("__session", cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 5 * 24 * 60 * 60,
    path: "/",
  });
  return response;
}
