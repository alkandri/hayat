// @ts-nocheck
import { useState, useRef, useCallback } from "react";
import {
  computeAssessment,
  AssessmentResult,
  Question,
  Answer,
} from "./calcScore";

type AnswersMap = Record<number, Answer>;
type QuizStep = "idle" | "quiz" | "computing" | "results" | "error";

// Helper to mock persistence, assuming the user's implementation
const persistAssessmentResult = (r: AssessmentResult) => {};

export function useAssessmentEngine(questions: Question[]) {
  const TOTAL = questions.length;
  const [step, setStep] = useState<QuizStep>("idle");
  const [current, setCurrent] = useState(1);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [finishError, setFinishError] = useState<string | null>(null);

  // ✅ Synchronous mirror — finish() NEVER reads stale React state (kills the Q20 race)
  const answersRef = useRef<AnswersMap>({});
  const [, forceRender] = useState(0);

  const confirmAnswer = useCallback(
    (questionId: number, optionIndex: number) => {
      const q = questions.find((x) => x.id === questionId);
      if (!q) return;
      answersRef.current[questionId] = {
        questionId,
        optionIndex,
        category: q.category ?? "عام",
        isCorrect:
          q.correctIndex !== undefined
            ? optionIndex === q.correctIndex
            : undefined,
      };
      forceRender((n) => n + 1);
    },
    [questions],
  );

  /**
   * ✅ THE FIX — finish() never silently returns:
   *  complete → full score | partial → partial score | zero → visible error | throw → error step
   */
  const finish = useCallback(() => {
    const answers = Object.values(answersRef.current);
    if (answers.length === 0) {
      setFinishError(
        "لم تُجب على أي سؤال بعد. أجب على سؤال واحد على الأقل لعرض نتيجة جزئية.",
      );
      return; // visible message — NOT a silent return
    }
    setStep("computing");
    setFinishError(null);
    requestAnimationFrame(() => {
      try {
        const r = computeAssessment(answers, questions);
        setResult(r);
        persistAssessmentResult(r);
        setStep("results"); // ✅ unconditional on success
      } catch (err) {
        console.error("[Assessment] compute failed:", err);
        setStep("error");
      }
    });
  }, [questions]);

  // eslint-disable-next-line react-hooks/refs
  const answeredCount = Object.keys(answersRef.current).length;
  return {
    step,
    current,
    setCurrent,
    result,
    finishError,
    answeredCount,
    TOTAL,
    confirmAnswer,
    finish,
  };
}
