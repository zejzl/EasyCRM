import { z } from 'zod';

export function toMoneyNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return 0;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value !== null && typeof value === 'object' && 'toString' in value) {
    const parsed = Number(String(value));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

const optionalNonEmptyString = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional()
);

/** Accepts empty string (-> undefined), ISO datetimes, or HTML datetime-local inputs. */
export const optionalDateTimeString = z.preprocess(
  (value) => {
    if (value === undefined || value === null) return undefined;
    if (typeof value === 'string' && value.trim() === '') return undefined;
    return value;
  },
  z
    .string()
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Invalid date/time')
    .transform((value) => new Date(value).toISOString())
    .optional()
);

// ============================================
// CORE ENTITIES
// ============================================

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  teamId?: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  accessToken: string;
  refreshToken: string;
}

export interface Company {
  id: string;
  name: string;
  domain: string;
  industry?: string;
  size?: string;
  revenue?: number;
  website?: string;
  linkedinUrl?: string;
  description?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  logoUrl?: string;
  phone?: string;
  ownerId?: string;
  createdById: string;
  updatedById: string;
  deals?: Deal[];
  contacts?: Contact[];
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  mobile?: string;
  title?: string;
  department?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
  isPrimary: boolean;
  companyId?: string;
  dealId?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

export interface Deal {
  id: string;
  name: string;
  value: number;
  probability: number;
  status: 'OPEN' | 'WON' | 'LOST';
  expectedCloseDate?: string;
  actualCloseDate?: string;
  source?: string;
  description?: string;
  notes?: string;
  companyId?: string;
  contactId?: string;
  ownerId?: string;
  stageId?: string;
  stage?: {
    id: string;
    name: string;
    probability: number;
    order: number;
    isActive: boolean;
    color: string;
  };
  activities?: Activity[];
}

export interface Activity {
  id: string;
  type: 'EMAIL' | 'CALL' | 'MEETING' | 'TASK' | 'NOTE' | 'SMS';
  subject: string;
  description?: string;
  duration?: number;
  scheduledAt?: string;
  completedAt?: string;
  emailFrom?: string;
  emailTo?: string[];
  emailCc?: string[];
  emailSubject?: string;
  emailBody?: string;
  emailThreadId?: string;
  contactId?: string;
  dealId?: string;
  companyId?: string;
  metadata?: Record<string, any>;
  createdById: string;
  isCompleted?: boolean;
  isPinned?: boolean;
}

// ============================================
// ANALYTICS & METRICS
// ============================================

export const analyticsDealsOverviewSchema = z.object({
  totalDeals: z.number(),
  totalValue: z.number(),
  openDeals: z.number(),
  wonDeals: z.number(),
  lostDeals: z.number(),
  averageDealSize: z.number(),
  winRate: z.number(),
  conversionRate: z.number(),
});

export const teamMetricsSchema = z.object({
  totalUsers: z.number(),
  teamMetrics: z.array(
    z.object({
      userId: z.string(),
      userName: z.string(),
      email: z.string().optional(),
      role: z.string().optional(),
      totalActivities: z.number(),
      completedActivities: z.number(),
      averageActivitiesPerDay: z.number(),
    })
  ),
  topPerformer: z
    .object({
      userId: z.string(),
      userName: z.string(),
      totalActivities: z.number(),
      completedActivities: z.number(),
      averageActivitiesPerDay: z.number(),
    })
    .nullable()
    .optional(),
});

export const analyticsOverviewResponseSchema = z.object({
  overview: z.object({
    deals: analyticsDealsOverviewSchema,
    activities: z.object({
      totalActivities: z.number(),
      completedActivities: z.number(),
    }),
    team: teamMetricsSchema,
  }),
  performance: z.object({
    totalDeals: z.number(),
    totalValue: z.number(),
    winRate: z.number(),
    averageDealSize: z.number(),
    conversionRate: z.number(),
  }),
  forecast: z.object({
    projectedRevenue: z.number(),
    confidence: z.number(),
  }),
});

export const pipelineAnalyticsResponseSchema = z.object({
  dateRange: z.object({
    dateFrom: z.string().optional(),
    dateTo: z.string().optional(),
  }),
  stages: z.array(
    z.object({
      stageId: z.string(),
      stageName: z.string(),
      dealCount: z.number(),
      totalValue: z.number(),
      averageDealSize: z.number(),
      probability: z.number(),
    })
  ),
});

export type AnalyticsOverviewResponse = z.infer<typeof analyticsOverviewResponseSchema>;
export type PipelineAnalyticsResponse = z.infer<typeof pipelineAnalyticsResponseSchema>;

export interface AnalyticsOverview {
  deals: z.infer<typeof analyticsDealsOverviewSchema>;
  activities: {
    totalActivities: number;
    completedActivities: number;
  };
  team: TeamMetrics;
  performance: Performance;
  forecast: Forecast;
}

export interface Performance {
  totalDeals: number;
  totalValue: number;
  winRate: number;
  averageDealSize: number;
  conversionRate: number;
}

export interface PipelineStage {
  stageId: string;
  stageName: string;
  dealCount: number;
  totalValue: number;
  averageDealSize: number;
  probability: number;
}

export interface TeamMetrics {
  totalUsers: number;
  teamMetrics: Array<{
    userId: string;
    userName: string;
    email?: string;
    role?: string;
    totalActivities: number;
    completedActivities: number;
    averageActivitiesPerDay: number;
  }>;
  topPerformer?: {
    userId: string;
    userName: string;
    totalActivities: number;
    completedActivities: number;
    averageActivitiesPerDay: number;
  } | null;
}

export interface Forecast {
  projectedRevenue: number;
  confidence: number;
}

// ============================================
// ZOD SCHEMAS
// ============================================

export const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const createCompanySchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  domain: z.string().optional(),
  industry: z.string().optional(),
  size: z.enum(['STARTUP', 'SMALL', 'MEDIUM', 'LARGE', 'ENTERPRISE']).optional(),
  revenue: z.number().optional(),
  website: z.string().url().optional().or(z.literal('')),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  description: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  postalCode: z.string().optional(),
  phone: z.string().optional(),
});

export const updateCompanySchema = createCompanySchema.partial();

export const createContactSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email format'),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  title: z.string().optional(),
  department: z.string().optional(),
  linkedinUrl: z.string().url().optional().or(z.literal('')),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  isPrimary: z.boolean().default(false),
  companyId: z.string(),
});

export const updateContactSchema = createContactSchema.partial();

const dealFieldsShape = {
  name: z.string().min(1, 'Deal name is required'),
  value: z.number().min(0, 'Deal value must be positive'),
  probability: z.number().min(0).max(100),
  status: z.enum(['OPEN', 'WON', 'LOST']),
  expectedCloseDate: optionalDateTimeString,
  source: optionalNonEmptyString,
  description: z.string().optional(),
  companyId: z.string().min(1, 'Company is required'),
  contactId: optionalNonEmptyString,
  ownerId: optionalNonEmptyString,
  stageId: z.string().min(1, 'Pipeline stage is required'),
};

export const createDealSchema = z.object({
  ...dealFieldsShape,
  probability: dealFieldsShape.probability.default(50),
  status: dealFieldsShape.status.default('OPEN'),
});

export const updateDealSchema = z.object(dealFieldsShape).partial();

export const moveDealStageSchema = z.object({
  stageId: z.string(),
});

export const closeDealSchema = z.object({
  status: z.enum(['WON', 'LOST']),
  lostReason: z.string().optional(),
  actualCloseDate: z.string().datetime().optional(),
});

export const activitySchema = z.object({
  type: z.enum(['EMAIL', 'CALL', 'MEETING', 'TASK', 'NOTE', 'SMS']),
  subject: z.string().min(1, 'Subject is required'),
  description: z.string().optional(),
  duration: z.number().optional(),
  scheduledAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  emailFrom: z.string().email().optional(),
  emailTo: z.array(z.string()).optional(),
  emailCc: z.array(z.string()).optional(),
  emailSubject: z.string().optional(),
  emailBody: z.string().optional(),
  emailThreadId: z.string().optional(),
  dealId: z.string().optional(),
  contactId: z.string().optional(),
  companyId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const createActivitySchema = activitySchema;
export const updateActivitySchema = activitySchema.partial();

export const createNoteSchema = z.object({
  content: z.string().min(1, 'Note content is required'),
  isPinned: z.boolean().optional(),
  contactId: z.string().optional(),
  dealId: z.string().optional(),
  companyId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export const updateNoteSchema = createNoteSchema.partial();

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required'),
});

export const createUserSchema = z.object({
  email: z.string().email('Invalid email'),
  name: z.string().min(1, 'Name is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['ADMIN', 'SALES_MANAGER', 'SALES_REP', 'VIEWER']),
  teamId: z.string().optional(),
});

export const updateUserSchema = createUserSchema.partial();

// ============================================
// TYPE INFERENCE
// ============================================

export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type CreateDealInput = z.infer<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
