import { z } from 'zod';
import { toMoneyNumber, type CreateDealInput } from '@crm/types';

export { toMoneyNumber };

export function sumDealValues(deals: ReadonlyArray<{ value?: unknown }>): number {
  return deals.reduce((sum, deal) => sum + toMoneyNumber(deal.value), 0);
}

export function formatUsd(
  amount: unknown,
  options: { minimumFractionDigits?: number; maximumFractionDigits?: number } = {}
): string {
  const { minimumFractionDigits = 0, maximumFractionDigits = minimumFractionDigits } = options;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(toMoneyNumber(amount));
}

export function formatPercent(value: number, fractionDigits = 1): string {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Number(value.toFixed(fractionDigits));
  return `${rounded}%`;
}

export const dealFormSchema = z.object({
  name: z.string().min(1, 'Deal name is required'),
  value: z.number().min(0, 'Deal value must be positive'),
  probability: z.number().min(0).max(100),
  status: z.enum(['OPEN', 'WON', 'LOST']),
  expectedCloseDate: z
    .string()
    .refine((value) => value.trim() === '' || !Number.isNaN(Date.parse(value)), 'Invalid date/time')
    .optional(),
  source: z.string().optional(),
  description: z.string().optional(),
  companyId: z.string().min(1, 'Company is required'),
  contactId: z.string().optional(),
  ownerId: z.string().optional(),
  stageId: z.string().min(1, 'Pipeline stage is required'),
});

export type DealFormValues = z.infer<typeof dealFormSchema>;

export function buildDealPayload(
  values: DealFormValues,
  fallbackOwnerId?: string
): CreateDealInput {
  const cleanOptional = (raw?: string): string | undefined => {
    const trimmed = raw?.trim();
    return trimmed ? trimmed : undefined;
  };
  const rawDate = values.expectedCloseDate?.trim();
  const expectedCloseDate = rawDate ? new Date(rawDate).toISOString() : undefined;

  return {
    name: values.name.trim(),
    value: toMoneyNumber(values.value),
    probability: values.probability,
    status: values.status,
    expectedCloseDate,
    source: cleanOptional(values.source),
    description: cleanOptional(values.description),
    companyId: values.companyId,
    contactId: cleanOptional(values.contactId),
    ownerId: cleanOptional(values.ownerId) || fallbackOwnerId || undefined,
    stageId: values.stageId,
  };
}
