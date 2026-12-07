import { describe, expect, it } from 'vitest';
import {
  analyticsOverviewResponseSchema,
  createDealSchema,
  pipelineAnalyticsResponseSchema,
  toMoneyNumber,
  updateDealSchema,
} from '@crm/types';
import { matchingActivityTypes } from './activity.routes';

describe('API contracts & schemas (items 1-3)', () => {
  it('defaults status and probability on createDealSchema, rejects notes, and accepts datetime-local', () => {
    const created = createDealSchema.parse({
      name: 'New Logo',
      value: 5000,
      companyId: 'c1',
      stageId: 's1',
      expectedCloseDate: '2026-12-20T14:00',
    });

    expect(created.status).toBe('OPEN');
    expect(created.probability).toBe(50);
    expect(created.expectedCloseDate).toBe(new Date('2026-12-20T14:00').toISOString());
    expect((created as Record<string, unknown>).notes).toBeUndefined();
  });

  it('does not inject status or probability defaults on partial updateDealSchema', () => {
    const updated = updateDealSchema.parse({ name: 'Renamed Deal' });
    expect(updated).toEqual({ name: 'Renamed Deal' });
    expect(updated.status).toBeUndefined();
    expect(updated.probability).toBeUndefined();
  });

  it('validates overview and pipeline analytics payloads against shared schemas', () => {
    const overview = {
      overview: {
        deals: {
          totalDeals: 3,
          totalValue: 15000,
          openDeals: 2,
          wonDeals: 1,
          lostDeals: 0,
          averageDealSize: 7500,
          winRate: 33.33,
          conversionRate: 33.33,
        },
        activities: {
          totalActivities: 5,
          completedActivities: 2,
        },
        team: {
          totalUsers: 1,
          teamMetrics: [
            {
              userId: 'u1',
              userName: 'Rep',
              totalActivities: 5,
              completedActivities: 2,
              averageActivitiesPerDay: 7,
            },
          ],
          topPerformer: {
            userId: 'u1',
            userName: 'Rep',
            totalActivities: 5,
            completedActivities: 2,
            averageActivitiesPerDay: 7,
          },
        },
      },
      performance: {
        totalDeals: 3,
        totalValue: 15000,
        winRate: 33.33,
        averageDealSize: 7500,
        conversionRate: 33.33,
      },
      forecast: {
        projectedRevenue: 18000,
        confidence: 0.7,
      },
    };
    expect(() => analyticsOverviewResponseSchema.parse(overview)).not.toThrow();

    const pipeline = {
      dateRange: { dateFrom: undefined, dateTo: undefined },
      stages: [
        {
          stageId: 's1',
          stageName: 'Lead',
          dealCount: 2,
          totalValue: 10000,
          averageDealSize: 5000,
          probability: 20,
        },
      ],
    };
    expect(() => pipelineAnalyticsResponseSchema.parse(pipeline)).not.toThrow();
  });

  it('matches Prisma ActivityType enum substrings case-insensitively and converts Decimal values', () => {
    expect(matchingActivityTypes('cal')).toEqual(['CALL']);
    expect(matchingActivityTypes('e')).toEqual(['EMAIL', 'MEETING', 'NOTE']);
    expect(matchingActivityTypes('zzz')).toEqual([]);
    expect(toMoneyNumber({ toString: () => '4250.75' })).toBe(4250.75);
  });
});
