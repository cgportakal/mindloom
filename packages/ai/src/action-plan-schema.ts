import { z } from 'zod';

const taskTitle = z.string().trim().min(3).max(160);

export const ValidationTaskSchema = z.object({
  day: z.number().int().min(1).max(7),
  title: taskTitle,
  description: z.string().trim().min(1).max(600),
  priority: z.number().int().min(1).max(4),
  estimatedCostAmount: z.number().min(0).max(1_000_000_000).nullable(),
});

export const MilestoneSchema = z.object({
  title: taskTitle,
  successCriteria: z.string().trim().min(1).max(500),
  targetDay: z.number().int().min(1).max(120),
});

export const BudgetItemSchema = z.object({
  category: z.string().trim().min(1).max(120),
  amount: z.number().min(0).max(1_000_000_000),
  note: z.string().trim().max(300),
});

export const ActionPlanSchema = z
  .object({
    summary: z.string().trim().min(1).max(1_200),
    currency: z.string().trim().length(3),
    mvpScope: z.object({
      valueProposition: z.string().trim().min(1).max(500),
      targetCustomer: z.string().trim().min(1).max(300),
      coreFeatures: z.array(z.string().trim().min(1).max(200)).min(1).max(6),
      outOfScope: z.array(z.string().trim().min(1).max(200)).min(1).max(6),
    }),
    validationTasks: z.array(ValidationTaskSchema).length(7),
    milestones: z.array(MilestoneSchema).min(3).max(6),
    budgetItems: z.array(BudgetItemSchema).min(1).max(10),
  })
  .superRefine((value, ctx) => {
    const days = new Set(value.validationTasks.map((task) => task.day));
    if (days.size !== 7 || !Array.from({ length: 7 }, (_, index) => index + 1).every((day) => days.has(day))) {
      ctx.addIssue({
        code: 'custom',
        path: ['validationTasks'],
        message: 'Validation tasks must include exactly one task for each day from 1 to 7.',
      });
    }
  });

export type ValidationTask = z.infer<typeof ValidationTaskSchema>;
export type Milestone = z.infer<typeof MilestoneSchema>;
export type BudgetItem = z.infer<typeof BudgetItemSchema>;
export type ActionPlan = z.infer<typeof ActionPlanSchema>;
