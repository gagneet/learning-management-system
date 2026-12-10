"use server";
// @featuretrace:marketing-site — WEB-5: checks a Try a question answer on the server, so the answer key never reaches the page.
// Layer: router
// Data flow: TryAQuestion → checkTryQuestion → checkSample (lib/marketing/sample-questions.ts) (global)
// Related: components/marketing/TryAQuestion.tsx
// Tests: tests/api/sample-questions.test.ts
import { checkSample } from "@/lib/marketing/sample-questions";

export async function checkTryQuestion(subject: string, year: number, answer: string): Promise<{ correct: boolean; message: string } | null> {
  return checkSample(String(subject), Number(year), String(answer).slice(0, 50));
}
