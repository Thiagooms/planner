export type ExerciseRequest = { level: string; topic: string; difficulties: string; count: number };

const CONNECTORS = new Set(["de", "da", "do", "das", "dos", "e"]);
const REPEATED_STUDENT = /o aluno(?:\s+(?:(?:d[aeo]s?|e)\s+)?o aluno)+/g;

const ARTICLE_BEFORE_STUDENT = /(?<!\p{L})([dn]?)([ao])\s+o aluno/giu;

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const wordsOf = (text: string) => fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];

export function removeName(text: string, fullName: string) {
  const nameParts = new Set(wordsOf(fullName).filter((part) => part.length > 1 && !CONNECTORS.has(part)));
  return text
    .normalize("NFC")
    .replace(/[\p{L}\p{N}]+/gu, (word) => (nameParts.has(fold(word)) ? "o aluno" : word))
    .replace(REPEATED_STUDENT, "o aluno")
    .replace(ARTICLE_BEFORE_STUDENT, (_, preposition: string, article: string) =>
      preposition || article === article.toLowerCase() ? `${preposition}o aluno` : "O aluno",
    );
}

export function buildExerciseRequest(request: ExerciseRequest, fullName: string) {
  const [level, topic, difficulties] = [request.level, request.topic, request.difficulties].map((text) =>
    removeName(text.trim(), fullName),
  );
  const details = [
    level && `Nível: ${level}`,
    `Conteúdo: ${topic}`,
    difficulties && `Dificuldades: ${difficulties}`,
  ].filter(Boolean);
  return [
    `Crie ${request.count} exercícios de inglês para uma monitoria individual de uma hora.`,
    "",
    ...details,
    "",
    "Comece pelos mais fáceis e aumente a dificuldade aos poucos.",
    "Varie os formatos e escreva os enunciados em inglês simples.",
    "No fim, separado dos exercícios, inclua o gabarito com uma explicação curta em português.",
  ].join("\n");
}
