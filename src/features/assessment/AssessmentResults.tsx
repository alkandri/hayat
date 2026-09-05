import React from "react";
import { useAssessmentEngine } from "./useAssessmentEngine";

// Mock Spinner component to satisfy imports if missing
const Spinner = () => <div className="spinner"></div>;

export function AssessmentResults({
  engine,
}: {
  engine: ReturnType<typeof useAssessmentEngine>;
}) {
  const { step, result, finish } = engine;

  if (step === "computing")
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center gap-3 py-16"
        role="status"
      >
        <Spinner />
        <p>جارٍ تحليل إجاباتك…</p>
      </div>
    );

  if (step === "error")
    return (
      <div
        dir="rtl"
        className="rounded-xl border border-red-200 bg-red-50 p-6 text-center"
        role="alert"
      >
        <p className="font-semibold">تعذّر إنشاء التحليل</p>
        <button className="btn btn-primary mt-3" onClick={finish}>
          إعادة المحاولة
        </button>
      </div>
    );

  if (!result) return null; // guarded: never renders empty cards

  return (
    <div dir="rtl" className="space-y-6">
      <section className="card p-6 text-center">
        <h2 className="text-lg font-bold">درجتك الإجمالية</h2>
        <div className="text-4xl font-extrabold my-2">{result.overallPct}%</div>
        <p className="text-sm text-muted-foreground">
          {result.totalEarned} من {result.totalPossible} نقطة
          {result.isPartial &&
            `: نتيجة جزئية (${result.answeredCount}/${result.totalQuestions} سؤالاً)`}
        </p>
      </section>

      <section className="card p-6">
        <h3 className="font-bold mb-4">تحليل الأداء حسب الأقسام</h3>
        {result.categories.map((c) => (
          <div key={c.category} className="mb-3">
            <div className="flex justify-between text-sm mb-1">
              <span>{c.category}</span>
              <span>{c.pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${c.pct}%` }}
                role="progressbar"
                aria-valuenow={c.pct}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>
        ))}
      </section>

      <section className="card p-6">
        <h3 className="font-bold mb-3">توصيات مخصصة لك</h3>
        {result.recommendations.length > 0 ? (
          <ul className="space-y-2">
            {result.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            أداء متوازن: واصل خطتك الحالية.
          </p>
        )}
      </section>
    </div>
  );
}
