export type QuestionnairePhase = "discover" | "details";
export type AnswerValue = string | string[] | number;
export type AnswerMap = Record<string, AnswerValue>;

export interface QuestionnaireOption {
  label: string;
  value: string;
  exclusive?: boolean;
  disabled?: boolean;
}

export interface QuestionnaireQuestion {
  id: string;
  section: string;
  phase: QuestionnairePhase;
  label: string;
  helper: string;
  type: "date" | "choice" | "multiple" | "number" | "consent";
  required: boolean;
  options?: QuestionnaireOption[];
  showWhen?: { questionId: string; includes: string };
  showWhenAny?: { questionId: string; includes: string[] };
}

export const GAMBLING_ENABLED_DEFAULT = false;

const noOrUnknown = [
  { label: "Aucun de ceux-là", value: "none", exclusive: true },
  { label: "Je ne sais pas", value: "unknown", exclusive: true },
];

export const QUESTIONNAIRE_QUESTIONS: QuestionnaireQuestion[] = [
  {
    id: "q17",
    section: "Vos réponses, votre choix",
    phase: "discover",
    label: "Pouvons-nous utiliser vos réponses pour calculer vos offres ?",
    helper: "Vos réponses servent à préparer un aperçu adapté. Avant la création d'un compte, elles restent dans ce navigateur pour vous permettre de reprendre pendant 24 heures. Après ce délai, elles ne sont plus rechargées et sont supprimées lors de votre prochaine visite.",
    type: "choice",
    required: true,
    options: [
      { label: "Oui, je donne mon accord", value: "true" },
      { label: "Non, je ne donne pas mon accord", value: "false" },
    ],
  },
  {
    id: "q1",
    section: "On fait connaissance",
    phase: "discover",
    label: "Quelle est votre date de naissance ?",
    helper: "Les offres proposées sont réservées aux personnes majeures. Cette réponse sert uniquement à vérifier votre éligibilité.",
    type: "date",
    required: true,
  },
  {
    id: "q2",
    section: "On fait connaissance",
    phase: "discover",
    label: "Dans quel pays habitez-vous ?",
    helper: "Nous commençons par les campagnes disponibles dans votre pays.",
    type: "choice",
    required: true,
    options: [
      { label: "Belgique", value: "BE" },
      { label: "France", value: "FR" },
      { label: "Ailleurs", value: "OTHER" },
    ],
  },
  {
    id: "q3",
    section: "Vos repères",
    phase: "discover",
    label: "Combien pouvez-vous avancer ?",
    helper: "Nous demandons ce montant pour filtrer les offres selon leur avance nécessaire. Une avance récupérable reste votre argent, mais elle peut être immobilisée un moment.",
    type: "choice",
    required: true,
    options: [
      { label: "0 €", value: "0" },
      { label: "Jusqu'à 50 €", value: "50" },
      { label: "Plus de 50 €", value: "99999" },
      { label: "Jusqu'à 200 €", value: "200", disabled: true },
      { label: "Jusqu'à 500 €", value: "500", disabled: true },
    ],
  },
  {
    id: "q14",
    section: "Vos envies",
    phase: "discover",
    label: "Quels bons plans vous intéressent le plus ?",
    helper: "Choisissez une ou plusieurs catégories. Vous pourrez modifier votre choix plus tard.",
    type: "multiple",
    required: true,
    options: [
      { label: "Banque & néobanque", value: "banque_neobanque" },
      { label: "Investissement", value: "courtier_investissement" },
      { label: "Crypto", value: "crypto" },
      { label: "Cashback & shopping", value: "cashback_shopping" },
      { label: "Enquêtes rémunérées", value: "enquetes_remuneres" },
      { label: "Play-to-earn", value: "play_to_earn" },
      { label: "Télécom & énergie", value: "telecom_energie" },
      { label: "Applis & services", value: "services_applications" },
      { label: "Aucune pour l'instant", value: "none", exclusive: true },
      { label: "Surprenez-moi", value: "unknown", exclusive: true },
      { label: "Jeux d'argent", value: "jeux_argent", disabled: !GAMBLING_ENABLED_DEFAULT },
    ],
  },
  {
    id: "q5",
    section: "Votre rythme",
    phase: "discover",
    label: "Combien de temps souhaitez-vous y consacrer ?",
    helper: "Nous privilégierons les démarches compatibles avec votre agenda.",
    type: "choice",
    required: true,
    options: [
      { label: "Moins d'une heure par semaine", value: "under1" },
      { label: "1 à 3 heures", value: "1-3" },
      { label: "Plus de 3 heures", value: "over3" },
    ],
  },
  {
    id: "q6",
    section: "Votre objectif",
    phase: "discover",
    label: "Quel montant souhaitez-vous atteindre, environ ?",
    helper: "Il s'agit d'un objectif, pas d'une promesse. Vous pouvez aussi ignorer cette question.",
    type: "number",
    required: false,
  },
  {
    id: "q4",
    section: "Vos préférences",
    phase: "details",
    label: "Combien de temps acceptez-vous d'attendre avant de récupérer une avance ?",
    helper: "Certaines offres versent vite; d'autres demandent un peu de patience.",
    type: "choice",
    required: true,
    options: [
      { label: "En moins d'une semaine", value: "7" },
      { label: "Environ un mois", value: "30" },
      { label: "Jusqu'à trois mois", value: "90" },
      { label: "Je suis flexible", value: "anytime" },
    ],
  },
  {
    id: "q7",
    section: "Vos appareils",
    phase: "details",
    label: "Quels appareils utilisez-vous facilement ?",
    helper: "Nous éviterons les campagnes qui ne fonctionnent pas sur vos appareils.",
    type: "multiple",
    required: true,
    options: [
      { label: "iPhone", value: "iphone" },
      { label: "Android", value: "android" },
      { label: "Ordinateur", value: "computer" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q13",
    section: "Pour éviter les doublons",
    phase: "details",
    label: "Une personne de votre foyer est-elle déjà inscrite à ces services ?",
    helper: "Certaines marques n'accordent qu'une prime par foyer. « Je ne sais pas » reste une réponse valable.",
    type: "choice",
    required: true,
    options: [
      { label: "Oui", value: "Oui" },
      { label: "Non", value: "Non" },
      { label: "Je ne sais pas", value: "unknown" },
    ],
  },
  {
    id: "q8",
    section: "Comptes déjà ouverts",
    phase: "details",
    label: "Avez-vous déjà eu un compte dans ces banques ?",
    helper: "Nous masquerons les offres qui ne sont pas destinées aux clients existants.",
    type: "multiple",
    required: true,
    showWhen: { questionId: "q14", includes: "banque_neobanque" },
    options: [
      { label: "Keytrade Bank", value: "Keytrade Bank" },
      { label: "J'ai été client Keytrade ces 4 dernières années", value: "J'ai été client Keytrade au cours des 4 dernières années" },
      { label: "N26", value: "N26" },
      { label: "Revolut", value: "Revolut" },
      { label: "bunq", value: "bunq" },
      { label: "Wise", value: "Wise" },
      { label: "Belfius", value: "Belfius" },
      { label: "ING", value: "ING" },
      { label: "Hello bank!", value: "Hello bank!" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q9",
    section: "Comptes déjà ouverts",
    phase: "details",
    label: "Avez-vous déjà utilisé un courtier ou une appli d'investissement ?",
    helper: "Répondre « Je ne sais pas » ne bloque pas la suite; certaines offres resteront à confirmer.",
    type: "multiple",
    required: true,
    showWhen: { questionId: "q14", includes: "courtier_investissement" },
    options: [
      { label: "Trade Republic", value: "Trade Republic" },
      { label: "DEGIRO", value: "DEGIRO" },
      { label: "Scalable Capital", value: "Scalable Capital" },
      { label: "eToro", value: "eToro" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q15",
    section: "Petit point crypto",
    phase: "details",
    label: "Les cryptos peuvent monter… comme baisser.",
    helper: "Risque de perte en capital : n'investissez que ce que vous pouvez vous permettre de perdre. Cette étape est requise pour conserver les offres crypto dans votre sélection.",
    type: "consent",
    required: true,
    showWhenAny: { questionId: "q14", includes: ["crypto", "unknown"] },
    options: [{ label: "J'ai compris le risque", value: "true" }],
  },
  {
    id: "q10",
    section: "Comptes déjà ouverts",
    phase: "details",
    label: "Avez-vous déjà un compte sur une plateforme crypto ?",
    helper: "Cette question apparaît seulement si vous avez choisi les offres crypto.",
    type: "multiple",
    required: true,
    showWhen: { questionId: "q14", includes: "crypto" },
    options: [
      { label: "Coinbase", value: "Coinbase" },
      { label: "Bitvavo", value: "Bitvavo" },
      { label: "Binance", value: "Binance" },
      { label: "BLOX", value: "BLOX" },
      { label: "Kraken", value: "Kraken" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q11",
    section: "Comptes déjà ouverts",
    phase: "details",
    label: "Connaissez-vous déjà ces applis de cashback, d'enquêtes ou de jeux rémunérés ?",
    helper: "Nous vérifions les inscriptions qui peuvent empêcher une nouvelle prime.",
    type: "multiple",
    required: true,
    showWhenAny: {
      questionId: "q14",
      includes: ["cashback_shopping", "enquetes_remuneres", "play_to_earn"],
    },
    options: [
      { label: "Superpay.me", value: "Superpay.me" },
      { label: "iGraal", value: "iGraal" },
      { label: "Shopmium", value: "Shopmium" },
      { label: "Freecash", value: "Freecash" },
      { label: "Gemsloot", value: "Gemsloot" },
      { label: "Widilo", value: "Widilo" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q12",
    section: "Comptes déjà ouverts",
    phase: "details",
    label: "Utilisez-vous déjà ces applis de services ?",
    helper: "Cochez celles où vous avez déjà un compte.",
    type: "multiple",
    required: true,
    showWhen: { questionId: "q14", includes: "services_applications" },
    options: [
      { label: "Too Good To Go", value: "Too Good To Go" },
      { label: "Uber Eats", value: "Uber Eats" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q18",
    section: "Votre opérateur",
    phase: "details",
    label: "Quels opérateurs mobiles utilisez-vous actuellement ou avez-vous utilisés auparavant ?",
    helper: "Cela nous aide à repérer les offres de téléphonie qui vous concernent.",
    type: "multiple",
    required: true,
    showWhen: { questionId: "q14", includes: "telecom_energie" },
    options: [
      { label: "Proximus", value: "Proximus" },
      { label: "Orange", value: "Orange" },
      { label: "Telenet", value: "Telenet" },
      { label: "Scarlet", value: "Scarlet" },
      { label: "Mobile Vikings", value: "Mobile Vikings" },
      { label: "yoin", value: "yoin" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q19",
    section: "Votre énergie",
    phase: "details",
    label: "Qui fournit actuellement votre énergie ?",
    helper: "Nous ne vous proposerons que les démarches cohérentes avec votre contrat.",
    type: "multiple",
    required: true,
    showWhen: { questionId: "q14", includes: "telecom_energie" },
    options: [
      { label: "Engie Electrabel", value: "Engie Electrabel" },
      { label: "Luminus", value: "Luminus" },
      { label: "TotalEnergies", value: "TotalEnergies" },
      { label: "Mega", value: "Mega" },
      { label: "Eneco", value: "Eneco" },
      ...noOrUnknown,
    ],
  },
  {
    id: "q19b",
    section: "Votre énergie",
    phase: "details",
    label: "Votre logement est-il équipé d'un compteur à budget ?",
    helper: "Vous pouvez choisir « Je ne sais pas » et vérifier plus tard.",
    type: "choice",
    required: true,
    showWhen: { questionId: "q14", includes: "telecom_energie" },
    options: [
      { label: "Oui", value: "Oui" },
      { label: "Non", value: "Non" },
      { label: "Je ne sais pas", value: "unknown" },
    ],
  },
  {
    id: "q20",
    section: "Votre énergie",
    phase: "details",
    label: "Le contrat d'énergie est-il à votre nom ?",
    helper: "Certaines offres nécessitent d'être titulaire du contrat.",
    type: "choice",
    required: true,
    showWhen: { questionId: "q14", includes: "telecom_energie" },
    options: [
      { label: "Oui", value: "Oui" },
      { label: "Non", value: "Non" },
      { label: "Je ne sais pas", value: "unknown" },
    ],
  },
  {
    id: "q21",
    section: "Votre éligibilité",
    phase: "discover",
    label: "J'ai 18 ans ou plus et je réside en Belgique",
    helper: "Cette confirmation nous permet de ne proposer que les offres disponibles en Belgique aux personnes majeures.",
    type: "choice",
    required: true,
    options: [{ label: "Oui, je confirme", value: "true" }],
  },
  {
    id: "q16",
    section: "Jeu responsable",
    phase: "details",
    label: "À propos des jeux d'argent",
    helper: "Cette catégorie est actuellement désactivée sur primz.store.",
    type: "consent",
    required: true,
    showWhen: { questionId: "q14", includes: "jeux_argent" },
    options: [{ label: "J'ai lu les informations de jeu responsable", value: "true" }],
  },
];

export const QUESTION_BY_ID = new Map(QUESTIONNAIRE_QUESTIONS.map((question) => [question.id, question]));

export function getVisibleQuestions(
  phase: QuestionnairePhase,
  answers: AnswerMap,
  gamblingEnabled = GAMBLING_ENABLED_DEFAULT,
): QuestionnaireQuestion[] {
  return QUESTIONNAIRE_QUESTIONS
    .filter((question) => question.phase === phase)
    .filter((question) => !question.showWhen || selectedValues(answers[question.showWhen.questionId]).includes(question.showWhen.includes))
    .filter((question) => {
      const condition = question.showWhenAny;
      return !condition || condition.includes.some((value) =>
        selectedValues(answers[condition.questionId]).includes(value),
      );
    })
    .filter((question) => question.id !== "q16" || gamblingEnabled)
    .filter((question) =>
      question.id !== "q15" ||
      selectedValues(answers.q14).some((value) => value === "crypto" || value === "unknown"),
    )
    .map((question) => ({
      ...question,
      options: question.options?.filter((option) => !option.disabled),
    }));
}

export function selectedValues(answer: AnswerValue | undefined): string[] {
  if (Array.isArray(answer)) return answer;
  if (typeof answer === "string" && answer) return [answer];
  return [];
}

export function validateAnswer(
  question: QuestionnaireQuestion,
  answer: AnswerValue | null | undefined,
): string | null {
  if (answer === null || answer === undefined || answer === "") {
    return question.required ? "Choisissez une réponse pour continuer." : null;
  }

  if (question.type === "multiple") {
    if (!Array.isArray(answer)) return "Choisissez une ou plusieurs réponses.";
    if (question.required && answer.length === 0) return "Choisissez au moins une réponse.";
    if (new Set(answer).size !== answer.length) return "Une même réponse ne peut pas être sélectionnée plusieurs fois.";
    const options = question.options ?? [];
    if (answer.some((value) => !options.some((option) => option.value === value && !option.disabled))) {
      return "L'une des réponses sélectionnées n'est pas valide.";
    }
    if (answer.length > 1 && options.some((option) => option.exclusive && answer.includes(option.value))) {
      return "« Aucun » ou « Je ne sais pas » ne peut pas être combiné avec d'autres choix.";
    }
    return null;
  }

  if (question.type === "date") {
    if (typeof answer !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(answer) || Number.isNaN(Date.parse(answer))) {
      return "Saisissez une date valide.";
    }
    const [year, month, day] = answer.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day ||
      date > new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()))
    ) {
      return "Saisissez une date valide.";
    }
    return null;
  }

  if (question.type === "number") {
    if (typeof answer !== "number" || !Number.isFinite(answer) || answer < 0 || answer > 1_000_000) {
      return "Saisissez un montant valide ou ignorez cette question.";
    }
    return null;
  }

  if (typeof answer !== "string" || !(question.options ?? []).some((option) => option.value === answer && !option.disabled)) {
    return "Choisissez une réponse proposée.";
  }
  return null;
}

export function calculateAge(birthDate: string, today = new Date()): number {
  const birth = new Date(`${birthDate}T00:00:00.000Z`);
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const beforeBirthday =
    today.getUTCMonth() < birth.getUTCMonth() ||
    (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age;
}
