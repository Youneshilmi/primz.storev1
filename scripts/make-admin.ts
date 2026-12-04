import { loadEnvConfig } from "@next/env";
import { getFirebaseAdminAuth } from "../lib/firebase-admin-service";
import { getSupabaseServer } from "../lib/supabase-service";

loadEnvConfig(process.cwd());

async function makeAdmin() {
  const email = process.argv[2];
  if (!email) throw new Error("Usage: npm run make-admin -- email@example.com");
  const auth = getFirebaseAdminAuth();
  const user = await auth.getUserByEmail(email);
  if (!user.emailVerified) throw new Error("L'adresse email doit être vérifiée.");
  await auth.setCustomUserClaims(user.uid, { role: "admin" });
  await auth.revokeRefreshTokens(user.uid);

  const supabase = getSupabaseServer();
  const { error } = await supabase
    .from("profiles")
    .update({ role: "admin" })
    .eq("firebase_uid", user.uid);
  if (error) throw error;
  console.log(`${email} est maintenant administrateur.`);
}

makeAdmin().catch((error) => {
  console.error(error);
  process.exit(1);
});
