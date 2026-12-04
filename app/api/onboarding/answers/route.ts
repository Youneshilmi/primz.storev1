import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOnboardingUser } from "@/lib/onboarding-auth";
import {
  QUESTION_BY_ID,
  calculateAge,
  getVisibleQuestions,
  validateAnswer,
  selectedValues,
  type AnswerMap,
  type QuestionnaireQuestion,
} from "@/lib/questionnaire";

const answerSchema = z.union([
  z.string().max(1000),
  z.number().finite().min(0).max(1_000_000),
  z.array(z.string().max(1000)).max(30),
]);

const saveSchema = z.object({
  answers: z.record(z.string(), answerSchema),
  complete: z.boolean().default(false),
});

export async function GET(request: NextRequest) {
  const access = await requireOnboardingUser(request);
  if ("response" in access) return access.response;

  const { data: rows, error } = await access.supabase
    .from("user_answers")
    .select("question_id, option_id, value_json")
    .eq("user_id", access.userId);

  if (error) {
    console.error("Chargement des réponses questionnaire impossible:", error.message);
    return NextResponse.json({ error: "Impossible de charger vos réponses." }, { status: 500 });
  }

  const optionIds = [...new Set((rows ?? []).map((row) => row.option_id).filter((id): id is string => Boolean(id)))];
  const optionValues = new Map<string, string>();
  if (optionIds.length) {
    const { data: options, error: optionsError } = await access.supabase
      .from("question_options")
      .select("id, value")
      .in("id", optionIds);
    if (optionsError) {
      console.error("Chargement des options questionnaire impossible:", optionsError.message);
      return NextResponse.json({ error: "Impossible de charger vos réponses." }, { status: 500 });
    }
    for (const option of options ?? []) optionValues.set(option.id, option.value);
  }

  const answers: AnswerMap = {};
  for (const row of rows ?? []) {
    const question = QUESTION_BY_ID.get(row.question_id);
    if (!question) continue;
    const value = row.option_id ? optionValues.get(row.option_id) : row.value_json;
    if (value === undefined || value === null) continue;

    if (question.type === "multiple") {
      const current = answers[question.id];
      answers[question.id] = [...(Array.isArray(current) ? current : []), String(value)];
    } else if (question.type === "number") {
      const numericValue = Number(value);
      if (Number.isFinite(numericValue)) answers[question.id] = numericValue;
    } else if (typeof value === "string" || typeof value === "number") {
      answers[question.id] = String(value);
    }
  }

  if (answers.q3 === "200" || answers.q3 === "500") answers.q3 = "99999";

  return NextResponse.json({
    answers,
    complete: access.onboardingStatus === "complete",
  });
}

export async function PUT(request: NextRequest) {
  const access = await requireOnboardingUser(request);
  if ("response" in access) return access.response;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête JSON invalide." }, { status: 400 });
  }

  const parsed = saveSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Les réponses envoyées ne sont pas valides." }, { status: 400 });
  }

  const answers: AnswerMap = { ...parsed.data.answers };
  if (answers.q17 !== "true") {
    return NextResponse.json({ error: "Votre accord est nécessaire avant l'enregistrement de vos réponses." }, { status: 403 });
  }
  if (answers.q21 === "true") answers.q2 = "BE";
  const visible = new Set([
    ...getVisibleQuestions("discover", answers),
    ...getVisibleQuestions("details", answers),
  ].map((question) => question.id));

  for (const [questionId, answer] of Object.entries(answers)) {
    const question = QUESTION_BY_ID.get(questionId);
    if (!question || !visible.has(questionId)) {
      return NextResponse.json({ error: "Une question envoyée n'est pas disponible." }, { status: 400 });
    }
    const validationError = validateAnswer(question, answer);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const birthDate = answers.q1;
  if (typeof birthDate === "string" && calculateAge(birthDate) < 18) {
    const { error } = await access.supabase.rpc("save_user_questionnaire_answers", {
      p_user_id: access.userId,
      p_answers: {},
      p_completed: false,
    });
    if (error) {
      console.error("Suppression des réponses d'un utilisateur mineur impossible:", error.message);
      return NextResponse.json({ error: "Impossible de supprimer vos réponses. Réessayez." }, { status: 500 });
    }
    return NextResponse.json({ error: "Les offres Primz sont réservées aux personnes majeures. Vos réponses ont été supprimées." }, { status: 403 });
  }

  if (parsed.data.complete) {
    const requiredQuestionIds = ["q17", "q14", "q3", "q21"];
    const categories = selectedValues(answers.q14);
    if (categories.includes("crypto") || categories.includes("unknown")) {
      requiredQuestionIds.push("q15");
    }
    const requiredQuestions = requiredQuestionIds
      .map((questionId) => QUESTION_BY_ID.get(questionId))
      .filter((question): question is QuestionnaireQuestion => Boolean(question?.required));
    const missing = requiredQuestions.find((question) => answers[question.id] === undefined);
    if (missing) {
      return NextResponse.json({ error: `Répondez à la question « ${missing.label} » pour terminer.` }, { status: 400 });
    }
    if (answers.q17 !== "true") {
      return NextResponse.json({ error: "Votre accord est nécessaire pour calculer vos offres." }, { status: 403 });
    }
  }

  const { error } = await access.supabase.rpc("save_user_questionnaire_answers", {
    p_user_id: access.userId,
    p_answers: answers,
    p_completed: parsed.data.complete,
  });
  if (error) {
    console.error("Enregistrement des réponses questionnaire impossible:", error.message);
    if (/Unknown or inactive questionnaire question|Invalid questionnaire option/.test(error.message)) {
      return NextResponse.json(
        {
          error: "Les questions enregistrées dans la base ne sont pas à jour. Appliquez les migrations Supabase dans l’ordre, puis exécutez npm run seed:questionnaire.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Impossible d'enregistrer vos réponses. Réessayez." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const access = await requireOnboardingUser(request);
  if ("response" in access) return access.response;

  const { error } = await access.supabase.rpc("save_user_questionnaire_answers", {
    p_user_id: access.userId,
    p_answers: {},
    p_completed: false,
  });
  if (error) {
    console.error("Suppression des réponses questionnaire impossible:", error.message);
    return NextResponse.json({ error: "Impossible de supprimer vos réponses. Réessayez." }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
