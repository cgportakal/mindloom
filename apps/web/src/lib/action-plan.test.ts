import { describe, expect, it } from 'vitest';
import type { ActionPlan, ActionPlanResult } from '@mindloom/ai';
import {
  actionPlanBudgetTotal,
  actionPlanMarker,
  addDaysToDateString,
  buildActionPlanAnalysisRow,
  buildActionPlanMarkdown,
  buildProjectTaskRowsFromPlan,
  formatActionPlanMoney,
  parseStoredActionPlanRow,
  stripActionPlanMarker,
} from './action-plan';

function makePlan(): ActionPlan {
  return {
    summary: 'Yedi günlük doğrulama planı.',
    currency: 'TRY',
    mvpScope: {
      valueProposition: 'Hızlı ve şeffaf deneyim.',
      targetCustomer: 'Genç profesyoneller',
      coreFeatures: ['Temel akış'],
      outOfScope: ['Otomasyon'],
    },
    validationTasks: Array.from({ length: 7 }, (_, index) => ({
      day: index + 1,
      title: `Görev ${index + 1}`,
      description: 'Müşteriyle görüş ve kanıt topla.',
      priority: 1,
      estimatedCostAmount: index === 0 ? 0 : null,
    })),
    milestones: [
      { title: 'Problem doğrulandı', successCriteria: '6/10 görüşme', targetDay: 7 },
      { title: 'İlk ödeme', successCriteria: '2 ön ödeme', targetDay: 30 },
      { title: 'Tekrar eden kanal', successCriteria: 'Ölçülebilir dönüşüm', targetDay: 60 },
    ],
    budgetItems: [
      { category: 'Pilot', amount: 10000, note: 'Kurulum' },
      { category: 'Pazarlama', amount: 15000, note: 'Kampanya' },
    ],
  };
}

describe('action plan helpers', () => {
  it('adds days to a date string in UTC', () => {
    expect(addDaysToDateString('2026-12-15', 0)).toBe('2026-12-15');
    expect(addDaysToDateString('2026-12-15', 1)).toBe('2026-12-16');
    expect(addDaysToDateString('2026-12-30', 2)).toBe('2027-01-01');
  });

  it('strips plan markers and computes budget total', () => {
    const marker = actionPlanMarker('01a279ea-5652-7cd4-b263-538b0a1705b2');
    expect(stripActionPlanMarker(`Metin\n\n${marker}`)).toBe('Metin');
    expect(actionPlanBudgetTotal(makePlan())).toBe(25000);
  });

  it('formats money by locale and falls back on invalid currency', () => {
    expect(formatActionPlanMoney(150000, 'TRY', 'tr')).toContain('150.000');
    expect(formatActionPlanMoney(100, 'INVALID', 'en')).toBe('100 INVALID');
  });
});

describe('buildProjectTaskRowsFromPlan', () => {
  it('builds 7 validation tasks, milestones and budget items with markers and due dates', () => {
    const analysisId = '01a279ea-5652-7cd4-b263-538b0a1705b2';
    const rows = buildProjectTaskRowsFromPlan({
      analysisId,
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: 'branch-1',
      plan: makePlan(),
      locale: 'tr',
      baseDate: '2026-12-15',
    });

    expect(rows).toHaveLength(12);
    expect(rows[0]?.title).toBe('Gün 1: Görev 1');
    expect(rows[0]?.due_date).toBe('2026-12-15');
    expect(rows[6]?.due_date).toBe('2026-12-21');
    expect(rows[7]?.title).toBe('Kilometre taşı: Problem doğrulandı');
    expect(rows[7]?.due_date).toBe('2026-12-21');
    expect(rows[10]).toMatchObject({
      title: 'Bütçe: Pilot',
      estimated_cost_amount: 10000,
      due_date: null,
    });
    expect(rows.every((row) => row.description_md.includes(`[plan:${analysisId}]`))).toBe(true);
    expect(rows.map((row) => row.sort_order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('localizes task titles to English', () => {
    const rows = buildProjectTaskRowsFromPlan({
      analysisId: 'analysis-1',
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: null,
      plan: makePlan(),
      locale: 'en',
      baseDate: '2026-12-15',
    });
    expect(rows[0]?.title).toBe('Day 1: Görev 1');
    expect(rows[7]?.title).toBe('Milestone: Problem doğrulandı');
    expect(rows[10]?.title).toBe('Budget: Pilot');
  });
});

describe('analysis row build and parse', () => {
  const result: ActionPlanResult = {
    plan: makePlan(),
    provider: 'fake',
    model: 'google/gemini-2.5-flash',
    usage: { promptTokens: 800, completionTokens: 700 },
    estimatedCostUsd: 0.0018,
    billingSource: 'platform_credit',
  };

  it('builds action_plan_mvp ledger row and parses it back', () => {
    const row = buildActionPlanAnalysisRow({
      workspaceId: 'ws-1',
      nodeId: 'node-1',
      branchId: 'branch-1',
      userId: 'user-1',
      result,
      researchAnalysisId: 'research-1',
      advisoryAnalysisId: 'board-1',
      locale: 'tr',
      at: '2026-12-15T13:00:00.000Z',
    });

    expect(row).toMatchObject({
      analysis_type: 'action_plan_mvp',
      status: 'completed',
      provider_model: 'google/gemini-2.5-flash',
      prompt_tokens: 800,
      completion_tokens: 700,
      completed_at: '2026-12-15T13:00:00.000Z',
    });
    expect(row.result_structured.advisory_analysis_id).toBe('board-1');
    expect(row.result_markdown).toContain('İlk 7 günlük doğrulama görevleri');

    const parsed = parseStoredActionPlanRow({
      id: 'plan-1',
      provider_model: 'google/gemini-2.5-flash',
      estimated_cost_usd: 0.0018,
      created_at: '2026-12-15T13:00:00.000Z',
      result_structured: row.result_structured,
    });
    expect(parsed).not.toBeNull();
    expect(parsed?.plan.validationTasks).toHaveLength(7);
    expect(parsed?.usedStub).toBe(false);
  });

  it('rejects malformed rows and renders markdown sections', () => {
    expect(parseStoredActionPlanRow(null)).toBeNull();
    expect(
      parseStoredActionPlanRow({
        id: 'plan-2',
        created_at: '2026-12-15T13:00:00.000Z',
        result_structured: { summary: 'x' },
      }),
    ).toBeNull();
    const markdown = buildActionPlanMarkdown(makePlan());
    expect(markdown).toContain('# MVP ve Doğrulama Planı');
    expect(markdown).toContain('- Gün 7: Görev 7');
    expect(markdown).toContain('- Pilot: 10000 TRY');
  });
});
