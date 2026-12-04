import { loadEnvConfig } from "@next/env";
import { getSupabaseServer } from "../lib/supabase-service";
import { getQuestionnaireSeedData } from "../lib/questionnaire-seed";

loadEnvConfig(process.cwd());

async function seedQuestionnaire() {
  const supabase = getSupabaseServer();
  const { questions, options } = getQuestionnaireSeedData();

  const { error: questionError } = await supabase.from("questions").upsert(questions);
  if (questionError) throw new Error(`Import des questions: ${questionError.message}`);

  const { error: optionError } = await supabase.from("question_options").upsert(options);
  if (optionError) throw new Error(`Import des options: ${optionError.message}`);

  const { data: seededQuestions, error: verifyQuestionsError } = await supabase
    .from("questions")
    .select("id")
    .in("id", questions.map((question) => question.id));
  if (verifyQuestionsError) throw verifyQuestionsError;

  const { data: seededOptions, error: verifyOptionsError } = await supabase
    .from("question_options")
    .select("id")
    .in("id", options.map((option) => option.id));
  if (verifyOptionsError) throw verifyOptionsError;

  if (seededQuestions.length !== questions.length || seededOptions.length !== options.length) {
    throw new Error("Vérification des questions échouée: données absentes après le seed.");
  }
  console.log(`Questionnaire synchronisé : ${seededQuestions.length} questions, ${seededOptions.length} options.`);
}

seedQuestionnaire().catch((error) => {
  console.error(error);
  process.exit(1);
});
