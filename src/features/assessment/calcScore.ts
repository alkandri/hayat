export interface Question { id: number; category?: string; correctIndex?: number; weight?: number; optionScores?: Record<number, number>; }
export interface Answer { questionId: number; optionIndex: number; isCorrect?: boolean; category: string; }

export interface CategoryScore { category: string; earned: number; possible: number; pct: number; }
export interface AssessmentResult {
  totalEarned: number; totalPossible: number; overallPct: number;
  categories: CategoryScore[]; answeredCount: number; totalQuestions: number;
  isPartial: boolean; recommendations: string[];
}

const safePct = (earned: number, possible: number): number =>
  possible > 0 && Number.isFinite(earned) ? Math.round((earned / possible) * 100) : 0; // ✅ never NaN

const buildRecommendations = (categories: CategoryScore[]): string[] => {
  // Placeholder implementation to satisfy types
  return categories.filter(c => c.pct < 50).map(c => `قم بتحسين أدائك في ${c.category}`);
};

export function computeAssessment(answers: Answer[], questions: Question[]): AssessmentResult {
  const valid = answers.filter(a =>
    a && Number.isInteger(a.optionIndex) && questions.some(q => q.id === a.questionId)
  ); // ✅ corrupt/undefined entries dropped

  const byCategory = new Map<string, { earned: number; possible: number }>();
  for (const q of questions) {
    const cat = q.category ?? 'عام';
    const bucket = byCategory.get(cat) ?? { earned: 0, possible: 0 };
    const ans = valid.find(a => a.questionId === q.id);
    if (ans) {
      bucket.possible += q.weight ?? 1;
      bucket.earned += ans.isCorrect ? (q.weight ?? 1)
        : (q.optionScores?.[ans.optionIndex] ?? 0); // ✅ missing map → 0, never undefined
    }
    byCategory.set(cat, bucket);
  }

  const categories: CategoryScore[] = [...byCategory.entries()]
    .filter(([, v]) => v.possible > 0)
    .map(([category, v]) => ({ category, earned: v.earned, possible: v.possible, pct: safePct(v.earned, v.possible) }));

  const totalEarned = categories.reduce((s, c) => s + c.earned, 0);
  const totalPossible = categories.reduce((s, c) => s + c.possible, 0);

  return {
    totalEarned, totalPossible,
    overallPct: safePct(totalEarned, totalPossible),
    categories,
    answeredCount: valid.length,
    totalQuestions: questions.length,
    isPartial: valid.length < questions.length,
    recommendations: buildRecommendations(categories),
  };
}
