export type AnswerCloseness = "correct" | "close" | "far";

// Trims, upcases, and collapses whitespace/comma-spacing variance so answers
// like "Finn, Gale, Hobb" still match "finn,gale,hobb" or "FINN GALE, HOBB".
export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s*,\s*/g, ", ")
    .replace(/\s+/g, " ");
}

// Classic edit-distance DP — counts single-character insert/delete/substitute
// operations needed to turn one string into the other. Small distances catch
// typos ("smok" vs "smoke"); large ones mean genuinely different answers.
function levenshtein(a: string, b: string): number {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const dp: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(0));
  for (let i = 0; i < rows; i++) dp[i][0] = i;
  for (let j = 0; j < cols; j++) dp[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[rows - 1][cols - 1];
}

/**
 * Classifies a wrong answer as "close" (typo, near-miss number, or an
 * author-curated synonym) vs "far" (genuinely off-track), so the UI can
 * encourage rather than just reject. Never used to accept an answer as
 * correct — only exact match (checked by the caller) counts as a solve.
 */
export function checkCloseness(rawInput: string, question: { answer: string; closeAnswers?: string[] }): AnswerCloseness {
  const input = normalizeAnswer(rawInput);
  const answer = normalizeAnswer(question.answer);
  if (!input) return "far";
  if (input === answer) return "correct";

  const closeAnswers = (question.closeAnswers ?? []).map((alt) => alt.trim().toUpperCase());
  if (closeAnswers.includes(input)) return "close";

  const inputNum = Number(input);
  const answerNum = Number(answer);
  if (input !== "" && !Number.isNaN(inputNum) && !Number.isNaN(answerNum) && answerNum !== 0) {
    const diff = Math.abs(inputNum - answerNum);
    const tolerance = Math.max(2, Math.abs(answerNum) * 0.15);
    if (diff > 0 && diff <= tolerance) return "close";
  }

  // Check edit-distance and containment against the answer AND every listed
  // synonym, so a typo'd synonym ("SPIRT" for "SPIRIT") still reads as close.
  for (const candidate of [answer, ...closeAnswers]) {
    const distance = levenshtein(input, candidate);
    const threshold = candidate.length <= 4 ? 1 : candidate.length <= 7 ? 2 : 3;
    if (distance > 0 && distance <= threshold) return "close";
    if (candidate.length >= 3 && input.length >= 3 && (input.includes(candidate) || candidate.includes(input))) return "close";
  }

  return "far";
}
