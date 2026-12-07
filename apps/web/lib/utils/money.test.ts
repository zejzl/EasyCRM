import { describe, expect, it } from 'vitest';
import { createDealSchema } from '@crm/types';
import {
  buildDealPayload,
  dealFormSchema,
  formatPercent,
  formatUsd,
  sumDealValues,
  toMoneyNumber,
} from './money';

describe('money helpers & deal Decimal normalization', () => {
  it('parses Prisma Decimal strings and sums deal values numerically instead of concatenating', () => {
    expect(toMoneyNumber('5000')).toBe(5000);
    expect(toMoneyNumber('2500.50')).toBe(2500.5);
    expect(toMoneyNumber(null)).toBe(0);
    expect(toMoneyNumber('not-a-number')).toBe(0);

    const decimalDeals = [{ value: '5000' }, { value: '2500' }, { value: null }];
    expect(sumDealValues(decimalDeals)).toBe(7500);
    expect(formatUsd(sumDealValues(decimalDeals))).toBe('$7,500');
    expect(formatPercent(33.333333333333336)).toBe('33.3%');
  });

  it('normalizes DealForm datetime-local and empty fields so createDealSchema accepts the payload', () => {
    const raw = dealFormSchema.parse({
      name: '  Enterprise Renewal  ',
      value: 12000,
      probability: 50,
      status: 'OPEN',
      expectedCloseDate: '2026-12-15T10:30',
      source: '',
      description: '',
      companyId: 'comp_1',
      contactId: '',
      ownerId: '',
      stageId: 'stage_1',
    });

    const payload = buildDealPayload(raw, 'user_1');
    const apiParsed = createDealSchema.parse(payload);

    expect(apiParsed).toEqual({
      name: 'Enterprise Renewal',
      value: 12000,
      probability: 50,
      status: 'OPEN',
      expectedCloseDate: new Date('2026-12-15T10:30').toISOString(),
      source: undefined,
      description: undefined,
      companyId: 'comp_1',
      contactId: undefined,
      ownerId: 'user_1',
      stageId: 'stage_1',
    });
  });

  it('omits blank expectedCloseDate instead of sending an empty string', () => {
    const raw = dealFormSchema.parse({
      name: 'Quick Deal',
      value: 500,
      probability: 25,
      status: 'OPEN',
      expectedCloseDate: '',
      companyId: 'comp_1',
      stageId: 'stage_1',
    });

    const payload = buildDealPayload(raw);
    expect(payload.expectedCloseDate).toBeUndefined();
    expect(() => createDealSchema.parse(payload)).not.toThrow();
  });
});
