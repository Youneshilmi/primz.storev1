"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getAuth, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { getFirebaseClient } from "@/lib/firebase";
import { getSafeNextPath } from "@/lib/safe-next-path";
import { SiteHeader } from "@/components/SiteHeader";

export default function ConnexionPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    try {
      const credential = await signInWithEmailAndPassword(getAuth(getFirebaseClient()), email, password);
      if (!credential.user.emailVerified) {
        await sendEmailVerification(credential.user);
        setNotice("Votre adresse n’est pas encore vérifiée. Un nouveau lien vient d’être envoyé.");
        return;
      }
      const idToken = await credential.user.getIdToken();
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": "session" },
        body: JSON.stringify({ idToken }),
      });
      const sessionResult = await response.json();
      if (!response.ok) {
        throw new Error(sessionResult.error ?? "Création de session impossible.");
      }
      const requestedPath = new URLSearchParams(window.location.search).get("next");
      const nextPath = getSafeNextPath(requestedPath, window.location.origin);
      router.push(nextPath);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connexion impossible.");
    }
  }

  async function resetPassword() {
    setError("");
    setNotice("");
    if (!email.trim()) {
      setError("Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation.");
      return;
    }
    try {
      await sendPasswordResetEmail(getAuth(getFirebaseClient()), email.trim());
      setNotice("Si un compte correspond à cette adresse, un lien de réinitialisation vient d’être envoyé.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible d’envoyer le lien de réinitialisation.");
    }
  }

  function createAccount() {
    const requestedPath = new URLSearchParams(window.location.search).get("next");
    const returnPath = getSafeNextPath(requestedPath, window.location.origin);
    router.push(`/inscription?next=${encodeURIComponent(returnPath)}`);
  }

  return (
    <div className="min-h-screen bg-sky-wash">
      <SiteHeader />
      <main className="mx-auto grid min-h-[calc(100vh-64px)] max-w-[1080px] items-center gap-8 px-5 py-12 md:grid-cols-[1fr_440px] md:px-8">
        <div className="hidden md:block">
          <p className="text-sm font-semibold text-voltage-violet">Votre espace Primz</p>
          <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-[-0.05em] text-carbon lg:text-5xl">Heureux de vous retrouver.</h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-[var(--color-muted)]">Connectez-vous pour retrouver vos offres compatibles et reprendre votre plan là où vous l’avez laissé.</p>
          <div className="mt-8 max-w-lg rounded-2xl border border-[var(--color-border)] bg-white p-5">
            <p className="font-semibold text-carbon">Tout reste lisible</p>
            <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">Gain net indicatif, temps d’action et budget à prévoir réunis dans votre espace.</p>
          </div>
        </div>
        <div className="rounded-3xl border border-[var(--color-border)] bg-white p-6 sm:p-8">
          <p className="text-sm font-semibold text-voltage-violet">Bon retour</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-carbon">Se connecter</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">Accédez à votre plan personnalisé.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block text-sm font-bold text-black">Email
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full px-4 py-3" />
            </label>
            <label className="block text-sm font-bold text-black">Mot de passe
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-2 w-full px-4 py-3" />
            </label>
            <button type="button" onClick={() => void resetPassword()} className="text-sm font-bold underline">
              Mot de passe oublié ?
            </button>
            {notice && <p className="rounded-xl bg-mint-pop p-3 text-sm leading-6 text-carbon" role="status">{notice}</p>}
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-900" role="alert">{error}</p>}
            <button className="primz-button primz-button-dark w-full">Se connecter ↗</button>
            <p className="text-center text-sm text-[var(--color-muted)]">Pas encore de compte ? <button type="button" onClick={createAccount} className="font-semibold text-voltage-violet hover:underline">Créer un compte</button></p>
          </form>
        </div>
      </main>
    </div>
  );
}
