"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { CampaignLogo } from "@/components/CampaignLogo";
import { InstantPayoutBadge } from "@/components/InstantPayoutBadge";
import { formatActiveDuration, formatEuroAmount, formatPayoutDelay } from "@/lib/campaign-metrics";
import {
  getVisibleQuestions,
  QUESTION_BY_ID,
  calculateAge,
  selectedValues,
  validateAnswer,
  type AnswerMap,
  type AnswerValue,
} from "@/lib/questionnaire";
import {
  estimateResponseSchema,
  type MatchedCampaignSummary,
  type QuestionnaireEstimate,
} from "@/lib/onboarding-summary";

type Stage = "loading" | "error" | "discover" | "details" | "results" | "minor" | "consentDeclined";
const GUEST_DRAFT_KEY = "primz-questionnaire-draft";
const GUEST_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
const CATEGORY_QUESTION_ID = "q14";
const BUDGET_QUESTION_ID = "q3";
const CONSENT_QUESTION_ID = "q17";
const ELIGIBILITY_QUESTION_ID = "q21";
const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  banque_neobanque: "Comptes et offres bancaires",
  courtier_investissement: "Courtiers et applis d’investissement",
  crypto: "Plateformes et offres crypto",
  cashback_shopping: "Réductions et achats remboursés",
  enquetes_remuneres: "Répondre à des enquêtes",
  play_to_earn: "Jeux et applis rémunérés",
  telecom_energie: "Télécom et énergie",
  services_applications: "Services du quotidien et applications",
};

function isAnswerValue(value: unknown): value is AnswerValue {
  return typeof value === "string" ||
    (typeof value === "number" && Number.isFinite(value)) ||
    (Array.isArray(value) && value.every((item) => typeof item === "string"));
}

function normalizeAnswers(answers: AnswerMap): AnswerMap {
  const normalized = { ...answers };
  if (normalized.q3 === "200" || normalized.q3 === "500") normalized.q3 = "99999";
  return normalized;
}

function isQuestionAnswered(questionId: string, answers: AnswerMap) {
  const question = QUESTION_BY_ID.get(questionId);
  return Boolean(question && validateAnswer(question, answers[questionId]) === null);
}

function needsCryptoConsent(answers: AnswerMap) {
  const categories = selectedValues(answers[CATEGORY_QUESTION_ID]);
  return categories.includes("crypto") || categories.includes("unknown");
}

function getFlowStage(answers: AnswerMap): "discover" | "details" | "results" {
  if (answers[CONSENT_QUESTION_ID] !== "true" || !isQuestionAnswered(CATEGORY_QUESTION_ID, answers)) {
    return "discover";
  }
  if (
    !isQuestionAnswered(BUDGET_QUESTION_ID, answers) ||
    answers[ELIGIBILITY_QUESTION_ID] !== "true" ||
    (needsCryptoConsent(answers) && answers.q15 !== "true")
  ) {
    return "details";
  }
  return "results";
}

function QuestionnaireHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3">
        <Link href="/" aria-label="Primz.store, accueil">
          <BrandLogo size={36} />
        </Link>
        <span className="text-xs font-medium text-[var(--color-muted)]">Estimation indicative</span>
      </div>
    </header>
  );
}

function CategoryIcon({ value }: { value: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {value === "banque_neobanque" ? (
        <>
          <path d="m3 9 9-5 9 5M5 10v9M9 10v9M15 10v9M19 10v9M3 20h18" />
        </>
      ) : value === "courtier_investissement" ? (
        <>
          <path d="M4 19V5M4 19h17M7 15l4-4 3 2 6-7M16 6h4v4" />
        </>
      ) : value === "crypto" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M9 8h4a2 2 0 0 1 0 4H9h4a2 2 0 0 1 0 4H9M11 6v12M14 6v2M14 16v2" />
        </>
      ) : value === "cashback_shopping" ? (
        <>
          <path d="M5 8h14l1 12H4L5 8Z" />
          <path d="M9 9V6a3 3 0 0 1 6 0v3" />
        </>
      ) : value === "enquetes_remuneres" ? (
        <>
          <path d="M7 4h10l3 3v13H4V4h3ZM8 10h8M8 14h8M8 17h5M16 4v4h4" />
        </>
      ) : value === "play_to_earn" ? (
        <>
          <path d="M7 8h10a4 4 0 0 1 3.8 5L19 18a2 2 0 0 1-3.1 1l-2.2-1.6h-3.4L8.1 19A2 2 0 0 1 5 18l-1.8-5A4 4 0 0 1 7 8Z" />
          <path d="M8 11v4M6 13h4M16 12h.01M18 14h.01" />
        </>
      ) : value === "telecom_energie" ? (
        <>
          <path d="m13 2-8 12h6l-1 8 9-13h-6l1-7Z" />
        </>
      ) : value === "surprise" ? (
        <path d="m12 2 2.2 6.1L20 10l-5.8 1.9L12 18l-2.2-6.1L4 10l5.8-1.9L12 2ZM19 16l1.2 2.8L23 20l-2.8 1.2L19 24l-1.2-2.8L15 20l2.8-1.2L19 16Z" />
      ) : value === "none" ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12h8" />
        </>
      ) : (
        <>
          <rect x="4" y="4" width="6" height="6" rx="1" />
          <rect x="14" y="4" width="6" height="6" rx="1" />
          <rect x="4" y="14" width="6" height="6" rx="1" />
          <rect x="14" y="14" width="6" height="6" rx="1" />
        </>
      )}
    </svg>
  );
}

function readGuestDraft(): AnswerMap {
  const saved = window.localStorage.getItem(GUEST_DRAFT_KEY);
  if (!saved) return {};

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    window.localStorage.removeItem(GUEST_DRAFT_KEY);
    return {};
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    Array.isArray(parsed) ||
    !("savedAt" in parsed) ||
    typeof parsed.savedAt !== "number" ||
    parsed.savedAt > Date.now() ||
    Date.now() - parsed.savedAt > GUEST_DRAFT_TTL_MS ||
    !("answers" in parsed) ||
    typeof parsed.answers !== "object" ||
    parsed.answers === null ||
    Array.isArray(parsed.answers)
  ) {
    window.localStorage.removeItem(GUEST_DRAFT_KEY);
    return {};
  }

  const draft: AnswerMap = {};
  for (const [questionId, value] of Object.entries(parsed.answers)) {
    const question = QUESTION_BY_ID.get(questionId);
    const normalizedValue =
      questionId === BUDGET_QUESTION_ID && (value === "200" || value === "500")
        ? "99999"
        : value;
    if (
      question?.phase === "discover" &&
      isAnswerValue(normalizedValue) &&
      validateAnswer(question, normalizedValue) === null
    ) {
      draft[questionId] = normalizedValue;
    }
  }

  const visibleIds = new Set(getVisibleQuestions("discover", draft).map((question) => question.id));
  for (const questionId of Object.keys(draft)) {
    if (!visibleIds.has(questionId)) delete draft[questionId];
  }
  if (draft.q17 !== "true") {
    window.localStorage.removeItem(GUEST_DRAFT_KEY);
    return {};
  }
  return draft;
}

export default function QuestionnairePage() {
  const [stage, setStage] = useState<Stage>("loading");
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [estimate, setEstimate] = useState<QuestionnaireEstimate | null>(null);
  const [campaigns, setCampaigns] = useState<MatchedCampaignSummary[]>([]);
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [saving, setSaving] = useState(false);
  const [calculating, setCalculating] = useState(false);
  const [isGuest, setIsGuest] = useState(false);
  const [clearForMinor, setClearForMinor] = useState(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());

  const question =
    stage === "details"
      ? QUESTION_BY_ID.get(BUDGET_QUESTION_ID)
      : QUESTION_BY_ID.get(CATEGORY_QUESTION_ID);
  const categoryOptions = useMemo(
    () => QUESTION_BY_ID.get(CATEGORY_QUESTION_ID)?.options?.filter((option) =>
      !option.disabled && option.value !== "none" && option.value !== "unknown",
    ) ?? [],
    [],
  );
  const selectedCategories = selectedValues(answers[CATEGORY_QUESTION_ID]);
  const surpriseSelected = selectedCategories.length === 1 && selectedCategories[0] === "unknown";
  const noneSelected = selectedCategories.length === 1 && selectedCategories[0] === "none";

  const saveAnswers = useCallback((nextAnswers: AnswerMap, complete = false) => {
    const operation = saveQueue.current.then(async () => {
      setSaving(true);
      setSaveStatus("saving");
      try {
        const answersToSave = normalizeAnswers({
          ...nextAnswers,
          ...(nextAnswers[ELIGIBILITY_QUESTION_ID] === "true" ? { q2: "BE" } : {}),
        });
        if (isGuest) {
          if (answersToSave.q17 !== "true") return false;
          window.localStorage.setItem(
            GUEST_DRAFT_KEY,
            JSON.stringify({ savedAt: Date.now(), answers: answersToSave }),
          );
          setSaveStatus("saved");
          setError("");
          return true;
        }
        const response = await fetch("/api/onboarding/answers", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers: answersToSave, complete }),
        });
        const result = await response.json();
        if (!response.ok) {
          if (response.status === 403 && result.error?.includes("personnes majeures")) {
            setAnswers({});
            setStage("minor");
          }
          throw new Error(result.error ?? "Impossible d'enregistrer vos réponses.");
        }
        setSaveStatus("saved");
        setError("");
        return true;
      } catch (cause) {
        setSaveStatus("idle");
        setError(cause instanceof Error ? cause.message : "Erreur de connexion. Réessayez.");
        return false;
      } finally {
        setSaving(false);
      }
    });
    saveQueue.current = operation.then(() => undefined, () => undefined);
    return operation;
  }, [isGuest]);

  const loadEstimate = useCallback(async (nextAnswers: AnswerMap) => {
    const response = await fetch("/api/onboarding/estimate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: nextAnswers }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Impossible de calculer votre estimation.");
    const parsed = estimateResponseSchema.safeParse(result);
    if (!parsed.success) throw new Error("Le résultat de votre estimation est invalide.");
    setEstimate(parsed.data.estimate);
    setCampaigns(parsed.data.campaigns);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/onboarding/answers");
        const result = await response.json();
        if (response.status === 401) {
          const draft = readGuestDraft();
          if (!active) return;
          setIsGuest(true);
          setAnswers(draft);
          const nextStage = getFlowStage(draft);
          if (nextStage === "results") {
            await loadEstimate(draft);
            if (active) setStage("results");
            return;
          }
          setStage(nextStage);
          return;
        }
        if (!response.ok) throw new Error(result.error ?? "Impossible de charger vos réponses.");
        const loadedAnswers = normalizeAnswers(result.answers as AnswerMap);
        if (!active) return;
        const complete = result.complete === true;
        const guestDraft = complete ? {} : readGuestDraft();
        let answersToUse = normalizeAnswers({ ...loadedAnswers, ...guestDraft });
        if (!complete && answersToUse.q17 !== "true" && Object.keys(loadedAnswers).length) {
          const deleteResponse = await fetch("/api/onboarding/answers", { method: "DELETE" });
          const deleteResult = await deleteResponse.json();
          if (!deleteResponse.ok) {
            throw new Error(deleteResult.error ?? "Impossible de supprimer les anciennes réponses.");
          }
          answersToUse = {};
        }
        setIsGuest(false);
        setAnswers(answersToUse);
        const editing = new URLSearchParams(window.location.search).get("edit") === "1";
        if (complete && !editing && getFlowStage(loadedAnswers) === "results") {
          window.localStorage.removeItem(GUEST_DRAFT_KEY);
          await loadEstimate(loadedAnswers);
          if (active) setStage("results");
          return;
        }
        if (complete && editing) {
          if (active) setStage("discover");
          return;
        }

        if (Object.keys(guestDraft).length && answersToUse.q17 === "true") {
          const guestDraftComplete = getFlowStage(answersToUse) === "results";
          if (!(await saveAnswers(answersToUse, guestDraftComplete))) {
            if (active) setStage("error");
            return;
          }
          window.localStorage.removeItem(GUEST_DRAFT_KEY);
          if (guestDraftComplete) {
            await loadEstimate(answersToUse);
            if (active) setStage("results");
            return;
          }
        }

        const nextStage = getFlowStage(answersToUse);
        if (nextStage === "results") {
          if (!complete && !(await saveAnswers(answersToUse, true))) {
            if (active) setStage("error");
            return;
          }
          await loadEstimate(answersToUse);
        }
        if (active) setStage(nextStage);
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Impossible de charger vos réponses.");
          setStage("error");
        }
      }
    }
    void load();
    return () => { active = false; };
  }, [loadEstimate, saveAnswers]);

  useEffect(() => {
    if (
      stage === "loading" ||
      stage === "error" ||
      stage === "results" ||
      stage === "minor" ||
      stage === "consentDeclined" ||
      answers.q17 !== "true"
    ) return;
    const timeout = window.setTimeout(() => {
      void saveAnswers(answers);
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [answers, saveAnswers, stage]);

  useEffect(() => {
    if (!clearForMinor) return;
    let active = true;
    async function clearSavedAnswers() {
      try {
        await saveQueue.current;
        const response = await fetch("/api/onboarding/answers", { method: "DELETE" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Impossible de supprimer vos réponses.");
        if (active) {
          setAnswers({});
          setStage("minor");
          setClearForMinor(false);
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : "Impossible de supprimer vos réponses.");
          setStage("error");
          setClearForMinor(false);
        }
      }
    }
    void clearSavedAnswers();
    return () => { active = false; };
  }, [clearForMinor]);

  function updateAnswer(questionId: string, value: AnswerValue | undefined) {
    const birthDateQuestion = QUESTION_BY_ID.get("q1");
    if (
      questionId === "q1" &&
      typeof value === "string" &&
      birthDateQuestion &&
      validateAnswer(birthDateQuestion, value) === null &&
      calculateAge(value) < 18
    ) {
      setError("");
      setSaveStatus("idle");
      if (isGuest) {
        try {
          window.localStorage.removeItem(GUEST_DRAFT_KEY);
          setAnswers({});
          setStage("minor");
        } catch {
          setError("Impossible de supprimer vos réponses locales. Effacez les données de navigation puis réessayez.");
          setStage("error");
        }
        return;
      }

      setStage("loading");
      setClearForMinor(true);
      return;
    }

    setError("");
    setSaveStatus("idle");
    setAnswers((current) => {
      const updated = { ...current };
      if (value === undefined || value === "") delete updated[questionId];
      else updated[questionId] = value;

      const visibleDetailIds = new Set(getVisibleQuestions("details", updated).map((item) => item.id));
      for (const item of getVisibleQuestions("details", current)) {
        if (!visibleDetailIds.has(item.id)) delete updated[item.id];
      }
      return updated;
    });
  }

  async function declineConsent() {
    setError("");
    try {
      if (!isGuest) {
        await saveQueue.current;
        const response = await fetch("/api/onboarding/answers", { method: "DELETE" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Impossible de supprimer vos réponses.");
      }
      window.localStorage.removeItem(GUEST_DRAFT_KEY);
      setAnswers({});
      setStage("consentDeclined");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de supprimer vos réponses.");
    }
  }

  async function continueQuestion() {
    if (!question) return;
    setError("");
    const answerError = validateAnswer(question, answers[question.id]);
    if (answerError) {
      setError(answerError);
      return;
    }

    if (stage === "discover") {
      if (answers[CONSENT_QUESTION_ID] !== "true") {
        setError("Donnez votre accord pour calculer votre aperçu.");
        return;
      }
      if (!(await saveAnswers(answers))) return;
      setStage("details");
      return;
    }

    const eligibilityQuestion = QUESTION_BY_ID.get(ELIGIBILITY_QUESTION_ID);
    if (
      !eligibilityQuestion ||
      validateAnswer(eligibilityQuestion, answers[ELIGIBILITY_QUESTION_ID])
    ) {
      setError("Confirmez que vous avez 18 ans ou plus et résidez en Belgique.");
      return;
    }
    if (needsCryptoConsent(answers) && answers.q15 !== "true") {
      setError("Confirmez que vous avez compris le risque lié aux offres crypto.");
      return;
    }
    setCalculating(true);
    try {
      if (!(await saveAnswers(answers, true))) return;
      await loadEstimate(answers);
      setStage("results");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Impossible de calculer votre estimation.");
    } finally {
      setCalculating(false);
    }
  }

  function goBack() {
    setError("");
    if (stage === "details") setStage("discover");
  }

  function toggleCategory(value: string) {
    if (value === "unknown" || value === "none") {
      updateAnswer(CATEGORY_QUESTION_ID, [value]);
      return;
    }
    const next = selectedCategories.includes(value)
      ? selectedCategories.filter((selected) => selected !== value)
      : [...selectedCategories.filter((selected) => selected !== "unknown" && selected !== "none"), value];
    updateAnswer(CATEGORY_QUESTION_ID, next);
  }

  if (stage === "loading") {
    return (
      <div className="min-h-screen bg-sky-wash">
        <QuestionnaireHeader />
        <main className="mx-auto max-w-3xl px-5 py-20 text-center">
          <p role="status" className="text-sm text-[var(--color-muted)]">Chargement de vos réponses…</p>
        </main>
      </div>
    );
  }

  if (stage === "error") {
    return (
      <div className="min-h-screen bg-sky-wash">
        <QuestionnaireHeader />
        <main className="mx-auto max-w-3xl px-5 py-16">
          <section className="rounded-3xl border border-[var(--color-border)] bg-white p-8 text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-carbon">Une erreur est survenue</h1>
            <p className="mt-4 text-sm text-[var(--color-muted)]" role="alert">{error}</p>
            <button type="button" onClick={() => window.location.reload()} className="primz-button primz-button-dark mt-7">Réessayer</button>
          </section>
        </main>
      </div>
    );
  }

  if (stage === "minor") {
    return (
      <div className="min-h-screen bg-sky-wash">
        <QuestionnaireHeader />
        <main className="mx-auto max-w-3xl px-5 py-16">
          <section className="rounded-3xl border border-[var(--color-border)] bg-white p-8 text-center md:p-12">
            <h1 className="text-3xl font-semibold tracking-tight text-carbon">Les offres sont réservées aux personnes majeures</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[var(--color-muted)]">Vos réponses ont été supprimées et ne seront pas utilisées.</p>
            <Link href="/" className="primz-button primz-button-dark mt-7">Retour à l'accueil</Link>
          </section>
        </main>
      </div>
    );
  }

  if (stage === "consentDeclined") {
    return (
      <div className="min-h-screen bg-sky-wash">
        <QuestionnaireHeader />
        <main className="mx-auto max-w-3xl px-5 py-16">
          <section className="rounded-3xl border border-[var(--color-border)] bg-white p-8 text-center md:p-12">
            <h1 className="text-3xl font-semibold tracking-tight text-carbon">Votre choix est respecté</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-[var(--color-muted)]">Sans votre accord, nous ne calculons pas d’offres et vos réponses ne sont pas enregistrées.</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/questionnaire" className="primz-button primz-button-light">Revoir mon choix</Link>
              <Link href="/" className="primz-button primz-button-dark">Retour à l’accueil</Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (stage === "results") {
    const hasOffers = campaigns.length > 0;
    return (
      <div className="min-h-screen bg-sky-wash">
        <QuestionnaireHeader />
        <main className="mx-auto max-w-5xl px-5 py-8 pb-12 md:px-8 md:py-12">
          <section className="rounded-3xl border border-[var(--color-border)] bg-white p-5 sm:p-8 md:p-10">
            <p className="text-sm font-semibold text-voltage-violet">Votre résultat</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-carbon sm:text-4xl">Votre estimation est prête</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-[var(--color-muted)]">
              {hasOffers
                ? "Voici jusqu’à trois offres publiées correspondant à vos choix."
                : estimate?.publishedCount === 0
                  ? "Aucune campagne n’est publiée pour le moment. Les offres apparaîtront ici lorsqu’elles seront disponibles."
                  : "Aucune offre publiée ne correspond à ces choix pour le moment."}
            </p>

            {hasOffers && (
              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[var(--color-border)] bg-primary-dark p-5 text-white">
                  <span className="text-xs font-medium text-white/75">Potentiel net indicatif</span>
                  <b className="mt-2 block text-3xl font-semibold tracking-[-0.05em]">
                    {estimate?.gainNet === null || estimate?.gainNet === undefined ? "À confirmer" : `${formatEuroAmount(estimate.gainNet)} €`}
                  </b>
                </div>
                <div className="rounded-2xl border border-[var(--color-border)] bg-sky-wash p-5">
                  <span className="text-xs font-medium text-[var(--color-muted)]">Offres compatibles</span>
                  <b className="mt-2 block text-3xl font-semibold tracking-[-0.05em] text-carbon">{estimate?.eligibleCount ?? 0}</b>
                </div>
                <div className="rounded-2xl border border-[var(--color-border)] bg-sky-wash p-5">
                  <span className="text-xs font-medium text-[var(--color-muted)]">Avance maximale estimée</span>
                  <b className="mt-2 block text-3xl font-semibold tracking-[-0.05em] text-carbon">
                    {estimate?.avanceTotale === null || estimate?.avanceTotale === undefined ? "À confirmer" : `${formatEuroAmount(estimate.avanceTotale)} €`}
                  </b>
                </div>
              </div>
            )}

            {estimate?.provisional && hasOffers && (
              <p className="mt-4 rounded-xl bg-sunburst px-4 py-3 text-sm leading-6 text-carbon">
                Aperçu indicatif : les comptes déjà ouverts, les appareils et les conditions propres à chaque partenaire n’ont pas été vérifiés. Consultez les conditions avant de vous lancer.
              </p>
            )}
            {estimate?.gainNet === null && hasOffers && (
              <p className="mt-4 text-xs leading-5 text-[var(--color-muted)]">Le gain net de ces offres reste à confirmer.</p>
            )}
            {estimate?.gainNet !== null && estimate?.gainNet !== undefined && hasOffers && (
              <p className="mt-4 text-xs leading-5 text-[var(--color-muted)]">Les crédits sont comptés à leur valeur; les gains aléatoires ne sont pas inclus.</p>
            )}

            {hasOffers ? (
              <section className="mt-8 border-t border-[var(--color-border)] pt-6 text-left">
                <h2 className="text-xl font-semibold text-carbon">Jusqu’à 3 offres pour commencer</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {campaigns.slice(0, 3).map((campaign) => (
                    <article key={campaign.id} className="rounded-2xl border border-[var(--color-border)] bg-sky-wash p-4">
                      <div className="flex items-center gap-3">
                        <CampaignLogo company={campaign.company} logoUrl={campaign.logoUrl} size={40} />
                        <div>
                          <p className="font-semibold text-carbon">{campaign.company}</p>
                          {campaign.payoutBadge === "Instantanée" && (
                            <div className="mt-1"><InstantPayoutBadge /></div>
                          )}
                        </div>
                      </div>
                      <p className="mt-4 text-2xl font-semibold tracking-tight text-voltage-violet">
                        {campaign.netGain === null ? "À confirmer" : `${formatEuroAmount(campaign.netGain)} €`}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">gain net indicatif</p>
                      <dl className="mt-4 space-y-2 border-t border-[var(--color-border)] pt-3 text-xs text-[var(--color-muted)]">
                        <div className="flex justify-between gap-3">
                          <dt>Effort estimé</dt>
                          <dd className="text-right font-semibold text-carbon">{formatActiveDuration(campaign.activeMinutes)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Avance nécessaire</dt>
                          <dd className="text-right font-semibold text-carbon">{formatEuroAmount(campaign.upfrontBudget)} €</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>Versement estimé</dt>
                          <dd className="text-right font-semibold text-carbon">{formatPayoutDelay(campaign.payoutMinDays, campaign.payoutMaxDays)}</dd>
                        </div>
                      </dl>
                      {campaign.withdrawalThreshold !== null && (
                        <p className="mt-2 text-xs text-[var(--color-muted)]">Seuil de retrait : {formatEuroAmount(campaign.withdrawalThreshold)} € minimum</p>
                      )}
                      {isGuest ? (
                        <p className="mt-3 text-xs font-medium text-[var(--color-muted)]">Guide complet après sauvegarde de votre plan</p>
                      ) : (
                        <Link href={`/campagnes/${campaign.slug}`} className="mt-3 inline-flex text-sm font-semibold text-voltage-violet hover:underline">
                          Ouvrir le guide →
                        </Link>
                      )}
                    </article>
                  ))}
                </div>
              </section>
            ) : (
              <section className="mt-7 rounded-2xl border border-[var(--color-border)] bg-sky-wash p-5">
                <h2 className="font-semibold text-carbon">Aucune offre correspondante pour le moment</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">
                  Vous pouvez modifier vos catégories et votre budget pour consulter une autre sélection.
                </p>
                <button type="button" onClick={() => { setError(""); setStage("discover"); }} className="primz-button primz-button-light mt-4">
                  Modifier mes choix
                </button>
              </section>
            )}

            {isGuest ? (
              <div className="mt-7 border-t border-[var(--color-border)] pt-6">
                <h2 className="text-xl font-semibold text-carbon">Sauvegarder mon plan</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--color-muted)]">
                  Créez un compte pour retrouver vos réponses et suivre vos offres. Votre sélection sera conservée pendant la création du compte.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <Link href="/inscription?next=%2Fquestionnaire" className="primz-button primz-button-dark">Sauvegarder mon plan</Link>
                  <Link href="/connexion?next=%2Fquestionnaire" className="primz-button primz-button-light">J’ai déjà un compte</Link>
                </div>
              </div>
            ) : (
              <div className="mt-7 flex flex-wrap gap-3 border-t border-[var(--color-border)] pt-6">
                <Link href="/plan" className="primz-button primz-button-light">Mon plan</Link>
                <Link href="/profil" className="primz-button primz-button-dark">Mon profil</Link>
              </div>
            )}
            <p className="mt-5 text-xs leading-5 text-[var(--color-muted)]">
              Estimations indicatives, jamais garanties. Une avance peut rester immobilisée jusqu’au versement. Les conditions du partenaire s’appliquent.
            </p>
          </section>
        </main>
      </div>
    );
  }

  const step = stage === "discover" ? 1 : 2;
  const progress = step * 50;
  const budgetOptions = stage === "details"
    ? question?.options?.filter((option) => !option.disabled) ?? []
    : [];
  const stepTitle = stage === "discover" ? "Qu’est-ce qui vous intéresse ?" : "Combien pouvez-vous avancer ?";

  return (
    <div className="min-h-screen bg-sky-wash">
      <QuestionnaireHeader />
      <main className="mx-auto max-w-3xl px-5 pb-36 pt-7 sm:pb-10 sm:pt-10">
        <div className="mb-3 flex items-center justify-between gap-3 text-xs font-semibold text-[var(--color-muted)]">
          <span>Étape {step} sur 2</span>
          <span>{step === 1 ? "Vos préférences" : "Votre budget"}</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-[var(--color-border)]"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Étape ${step} sur 2`}
        >
          <div className="h-full rounded-full bg-voltage-violet transition-[width] duration-200" style={{ width: `${progress}%` }} />
        </div>

        <section className="mt-5 rounded-3xl border border-[var(--color-border)] bg-white p-5 sm:p-8">
          <p className="text-sm font-semibold text-voltage-violet">{step === 1 ? "Vos envies" : "Votre repère financier"}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-carbon sm:text-3xl">{stepTitle}</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">{question?.helper}</p>

          {stage === "discover" ? (
            <>
              <fieldset className="mt-6">
                <legend className="sr-only">Choisissez une ou plusieurs catégories d’offres</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {categoryOptions.map((option) => {
                    const active = selectedCategories.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCategory(option.value)}
                        className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${active ? "border-voltage-violet bg-mint-pop" : "border-[var(--color-border)] bg-white hover:bg-sky-wash"}`}
                      >
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mint-pop text-voltage-violet">
                          <CategoryIcon value={option.value} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-carbon">{option.label}</span>
                          <span className="mt-1 block text-xs leading-5 text-[var(--color-muted)]">
                            {CATEGORY_DESCRIPTIONS[option.value]}
                          </span>
                        </span>
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--color-border)] text-sm text-voltage-violet" aria-hidden="true">
                          {active ? "✓" : ""}
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={surpriseSelected}
                    onClick={() => toggleCategory("unknown")}
                    className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${surpriseSelected ? "border-voltage-violet bg-mint-pop" : "border-[var(--color-border)] bg-white hover:bg-sky-wash"}`}
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sunburst text-carbon">
                      <CategoryIcon value="surprise" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-carbon">Surprenez-moi</span>
                      <span className="mt-1 block text-xs leading-5 text-[var(--color-muted)]">Inclure toutes les catégories actives.</span>
                    </span>
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--color-border)] text-sm text-voltage-violet" aria-hidden="true">
                      {surpriseSelected ? "✓" : ""}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={noneSelected}
                    onClick={() => toggleCategory("none")}
                    className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${noneSelected ? "border-voltage-violet bg-mint-pop" : "border-[var(--color-border)] bg-white hover:bg-sky-wash"}`}
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sky-wash text-voltage-violet">
                      <CategoryIcon value="none" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-carbon">Aucune pour l’instant</span>
                      <span className="mt-1 block text-xs leading-5 text-[var(--color-muted)]">Vous pourrez refaire ce choix plus tard.</span>
                    </span>
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[var(--color-border)] text-sm text-voltage-violet" aria-hidden="true">
                      {noneSelected ? "✓" : ""}
                    </span>
                  </button>
                </div>
              </fieldset>

              <div className="mt-5 rounded-2xl bg-sky-wash p-4">
                <label htmlFor="questionnaire-consent" className="flex cursor-pointer items-start gap-3 text-sm font-semibold leading-6 text-carbon">
                  <input
                    id="questionnaire-consent"
                    type="checkbox"
                    checked={answers[CONSENT_QUESTION_ID] === "true"}
                    onChange={(event) => updateAnswer(CONSENT_QUESTION_ID, event.currentTarget.checked ? "true" : undefined)}
                    className="mt-1 h-5 w-5 shrink-0 accent-voltage-violet"
                  />
                  <span>{QUESTION_BY_ID.get(CONSENT_QUESTION_ID)?.label}</span>
                </label>
                <p className="ml-8 mt-1 text-xs leading-5 text-[var(--color-muted)]">
                  Vos réponses restent dans ce navigateur pour vous permettre de reprendre pendant 24 heures.
                </p>
                <button type="button" onClick={() => void declineConsent()} className="ml-8 mt-2 text-xs font-semibold text-[var(--color-muted)] underline underline-offset-2">
                  Non, je ne donne pas mon accord
                </button>
              </div>
            </>
          ) : (
            <>
              <fieldset className="mt-6">
                <legend className="sr-only">Choisissez votre budget d’avance</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {budgetOptions.map((option) => {
                    const active = answers[BUDGET_QUESTION_ID] === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateAnswer(BUDGET_QUESTION_ID, option.value)}
                        className={`min-h-[68px] rounded-2xl border px-4 py-4 text-left font-semibold transition-colors ${active ? "border-voltage-violet bg-mint-pop text-carbon" : "border-[var(--color-border)] bg-white text-carbon hover:bg-sky-wash"}`}
                      >
                        <span>{option.label}</span>
                        <span className="float-right ml-2 text-voltage-violet" aria-hidden="true">{active ? "✓" : "○"}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="mt-5 rounded-2xl bg-sky-wash p-4">
                <label htmlFor="questionnaire-eligibility" className="flex cursor-pointer items-start gap-3 text-sm font-semibold leading-6 text-carbon">
                  <input
                    id="questionnaire-eligibility"
                    type="checkbox"
                    checked={answers[ELIGIBILITY_QUESTION_ID] === "true"}
                    onChange={(event) => updateAnswer(ELIGIBILITY_QUESTION_ID, event.currentTarget.checked ? "true" : undefined)}
                    className="mt-1 h-5 w-5 shrink-0 accent-voltage-violet"
                  />
                  <span>J’ai 18 ans ou plus et je réside en Belgique</span>
                </label>
              </div>
              {needsCryptoConsent(answers) && (
                <div className="mt-4 rounded-2xl border border-[var(--color-border)] bg-white p-4">
                  <p className="text-sm font-semibold leading-6 text-carbon">
                    {QUESTION_BY_ID.get("q15")?.label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[var(--color-muted)]">
                    {QUESTION_BY_ID.get("q15")?.helper}
                  </p>
                  <label htmlFor="questionnaire-crypto-consent" className="mt-3 flex cursor-pointer items-start gap-3 text-sm font-semibold leading-6 text-carbon">
                    <input
                      id="questionnaire-crypto-consent"
                      type="checkbox"
                      checked={answers.q15 === "true"}
                      onChange={(event) => updateAnswer("q15", event.currentTarget.checked ? "true" : undefined)}
                      className="mt-1 h-5 w-5 shrink-0 accent-voltage-violet"
                    />
                    <span>{QUESTION_BY_ID.get("q15")?.options?.[0]?.label}</span>
                  </label>
                </div>
              )}
            </>
          )}

          {saveStatus !== "idle" && (
            <p className="mt-4 text-xs font-medium text-[var(--color-muted)]" role="status">
              {saveStatus === "saving" ? "Enregistrement de votre progression…" : "Progression sauvegardée"}
            </p>
          )}
          {error && <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900" role="alert">{error}</p>}
        </section>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--color-border)] bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mt-6 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <div className="mx-auto flex max-w-3xl flex-row-reverse gap-3 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={goBack}
              disabled={stage === "discover"}
              className="primz-button primz-button-light min-w-28 disabled:opacity-50"
            >
              ← Retour
            </button>
            <button
              type="button"
              disabled={saving || calculating}
              onClick={() => void continueQuestion()}
              className="primz-button primz-button-dark min-w-40 flex-1 sm:flex-none"
            >
              {calculating ? "Calcul des offres…" : saving ? "Sauvegarde…" : stage === "details" ? "Voir mes offres" : "Continuer"}
              {!saving && !calculating && <span className="ml-2" aria-hidden="true">→</span>}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
