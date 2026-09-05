// Zod validation schemas: CALCULATION-ENGINE.md §4
import { z } from "zod";

export const scenarioSchema = z.object({
  growthY1Y5: z.number().min(-50).max(100),
  growthY6Y10: z.number().min(-50).max(100),
  requiredReturn: z.number().min(1).max(50),
  exitMultiple: z.number().min(1).max(100),
  probability: z.number().min(0).max(100),
});

export const assumptionsSchema = z
  .object({
    worst: scenarioSchema,
    normal: scenarioSchema,
    best: scenarioSchema,
  })
  .refine(
    (data) => {
      const total =
        data.worst.probability +
        data.normal.probability +
        data.best.probability;
      return Math.abs(total - 100) < 0.5;
    },
    { message: "Total probability must equal 100%" },
  );

export type AssumptionsInput = z.infer<typeof assumptionsSchema>;
