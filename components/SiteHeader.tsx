"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";

export function SiteHeader() {
  const pathname = usePathname();
  const [authState, setAuthState] = useState<"checking" | "anonymous" | "authenticated" | "error">("checking");
  const [authError, setAuthError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok || typeof result.authenticated !== "boolean") {
          throw new Error(result.error ?? "Impossible de vérifier la session.");
        }
        if (active) {
          setAuthError("");
          setAuthState(result.authenticated ? "authenticated" : "anonymous");
        }
      } catch (cause) {
        console.error("Vérification de la session impossible:", cause);
        if (active) {
          setAuthError(cause instanceof Error ? cause.message : "Impossible de vérifier la session.");
          setAuthState("error");
        }
      }
    }
    void checkSession();
    return () => { active = false; };
  }, [pathname]);

  async function logout() {
    setLoggingOut(true);
    setAuthError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Impossible de fermer la session.");
      setAuthState("anonymous");
    } catch (cause) {
      setAuthError(cause instanceof Error ? cause.message : "Impossible de fermer la session.");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-5 md:px-8">
        <Link href="/" aria-label="Primz.store, accueil" className="shrink-0">
          <BrandLogo tagline />
        </Link>
        <nav aria-label="Navigation principale" className="flex items-center gap-1.5 text-sm font-semibold">
          <Link href="/campagnes" className={`hidden rounded-lg px-3 py-2 transition-colors hover:bg-sky-wash sm:block ${pathname === "/campagnes" ? "bg-sky-wash text-carbon" : "text-[var(--color-muted)]"}`}>
            Les offres
          </Link>
          <Link href="/plan" className={`hidden rounded-lg px-3 py-2 transition-colors hover:bg-sky-wash md:block ${pathname === "/plan" ? "bg-sky-wash text-carbon" : "text-[var(--color-muted)]"}`}>
            Mon plan
          </Link>
          {authState === "authenticated" ? (
            <>
              <Link href="/profil" className={`rounded-lg px-2.5 py-2 text-xs transition-colors hover:bg-sky-wash sm:px-3 sm:text-sm ${pathname === "/profil" ? "bg-sky-wash text-carbon" : "text-[var(--color-muted)]"}`}>
                <span className="sm:hidden">Profil</span>
                <span className="hidden sm:inline">Mon profil</span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                disabled={loggingOut}
                className="ml-1 rounded-xl border border-[var(--color-border)] bg-white px-2.5 py-2 text-xs font-semibold text-carbon transition-colors hover:bg-sky-wash disabled:opacity-60 sm:px-3.5 sm:text-sm"
              >
                <span className="sm:hidden">{loggingOut ? "…" : "Sortir"}</span>
                <span className="hidden sm:inline">{loggingOut ? "Déconnexion…" : "Déconnexion"}</span>
              </button>
            </>
          ) : authState === "checking" ? (
            <span className="rounded-lg px-2 py-2 text-[10px] text-[var(--color-muted)] sm:px-3 sm:text-xs" role="status">Vérification…</span>
          ) : (
            <>
              <Link href="/connexion" className="hidden rounded-lg px-3 py-2 text-[var(--color-muted)] transition-colors hover:bg-sky-wash sm:block">Connexion</Link>
              <Link href="/questionnaire" className="ml-1 shrink-0 rounded-xl bg-primary-dark px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-voltage-violet sm:px-4 sm:text-sm">
                <span className="sm:hidden">Offres</span>
                <span className="hidden sm:inline">Trouver mes offres</span>
              </Link>
            </>
          )}
        </nav>
      </div>
      {authError && <p className="mx-auto max-w-[1280px] px-5 pb-2 text-right text-xs font-semibold text-red-700" role="alert">{authError}</p>}
    </header>
  );
}
