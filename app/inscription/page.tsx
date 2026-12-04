"use client";

import { useState } from "react";
import { getAuth, createUserWithEmailAndPassword, sendEmailVerification, type User } from "firebase/auth";
import { useRouter } from "next/navigation";
import { getFirebaseClient } from "@/lib/firebase";
import { getSafeNextPath } from "@/lib/safe-next-path";
import { SiteHeader } from "@/components/SiteHeader";

export default function InscriptionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationUser, setVerificationUser] = useState<User | null>(null);

  async function register(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const app = getFirebaseClient();
      const credential = await createUserWithEmailAndPassword(getAuth(app), email, password);
      setVerificationUser(credential.user);
      setSent(true);
      try {
        await sendEmailVerification(credential.user);
        setVerificationSent(true);
      } catch {
        setError("Votre compte est créé, mais l’e-mail n’a pas pu être envoyé. Réessayez depuis le bouton ci-dessous.");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Inscription impossible.");
    }
  }

  async function resendVerification() {
    if (!verificationUser) return;
    setError("");
    setNotice("");
    try {
      await sendEmailVerification(verificationUser);
      setVerificationSent(true);
      setNotice("Un nouveau lien de vérification vient d’être envoyé.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de renvoyer le lien.");
    }
  }

  function returnToLogin() {
    const requestedPath = new URLSearchParams(window.location.search).get("next");
    const returnPath = getSafeNextPath(requestedPath, window.location.origin);
    router.push(`/connexion?next=${encodeURIComponent(returnPath)}`);
  }

  return (
    <div className="min-h-screen bg-sky-wash">
      <SiteHeader />
      <main className="mx-auto grid min-h-[calc(100vh-64px)] max-w-[1080px] items-center gap-8 px-5 py-12 md:grid-cols-[1fr_440px] md:px-8">
        <div className="hidden md:block">
          <p className="text-sm font-semibold text-voltage-violet">Un espace personnalisé</p>
          <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-[-0.05em] text-carbon lg:text-5xl">Votre prochain bon plan, choisi pour vous.</h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-[var(--color-muted)]">Créez votre compte pour sauvegarder votre aperçu et suivre les campagnes qui correspondent à votre situation.</p>
          <div className="mt-8 max-w-lg rounded-2xl border border-[var(--color-border)] bg-white p-5">
            <p className="font-semibold text-carbon">Pas de surprise sur les chiffres</p>
            <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">Chaque estimation distingue montant net, temps d’action et conditions à remplir.</p>
          </div>
        </div>
        <div className="rounded-3xl border border-[var(--color-border)] bg-white p-6 sm:p-8">
          <p className="text-sm font-semibold text-voltage-violet">Créer mon espace</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-carbon">Inscription</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">Une adresse e-mail vérifiée, et vous pourrez continuer.</p>
          {sent ? (
            <div className="mt-5 rounded-2xl bg-mint-pop p-4 text-sm leading-6 text-carbon">
              <p>{verificationSent ? "Un e-mail de vérification a été envoyé. Vérifiez votre adresse, puis connectez-vous pour sauvegarder votre aperçu." : "Votre compte est créé. Envoyez le lien de vérification pour continuer."}</p>
              {notice && <p className="mt-3 font-bold" role="status">{notice}</p>}
              {error && <p className="mt-3 text-red-800" role="alert">{error}</p>}
              <button type="button" onClick={() => void resendVerification()} className="mt-3 font-bold underline">
                {verificationSent ? "Renvoyer le lien" : "Envoyer le lien"}
              </button>
              <p className="mt-3">
                <button type="button" onClick={returnToLogin} className="font-bold underline">
                  J’ai vérifié mon adresse : me connecter
                </button>
              </p>
            </div>
          ) : (
            <form onSubmit={register} className="mt-6 space-y-4">
              <label className="block text-sm font-bold text-black">Email
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full px-4 py-3 outline-none" />
              </label>
              <label className="block text-sm font-bold text-black">Mot de passe
                <input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full px-4 py-3 outline-none" />
              </label>
              {error && <p className="rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-900" role="alert">{error}</p>}
              <button className="primz-button primz-button-dark w-full">Créer mon compte ↗</button>
              <p className="text-center text-sm text-[var(--color-muted)]">Déjà membre ? <button type="button" onClick={returnToLogin} className="font-semibold text-voltage-violet hover:underline">Se connecter</button></p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
