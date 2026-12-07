import { Router } from 'express';
import { ActivityType, Prisma, prisma } from '@crm/database';
import { activitySchema, updateActivitySchema } from '@crm/types';
import { AppError } from '../middleware/error.middleware';
import type { AuthRequest } from '../middleware/auth.middleware';
import { parseListQuery } from './listQuery';

const ACTIVITY_TYPES: ActivityType[] = ['EMAIL', 'CALL', 'MEETING', 'TASK', 'NOTE', 'SMS'];

export function matchingActivityTypes(query: string): ActivityType[] {
  const upper = query.trim().toUpperCase();
  if (!upper) return [];
  return ACTIVITY_TYPES.filter((type) => type.includes(upper));
}

const router = Router();

// GET /api/activities - List activities
router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const { type, dealId, contactId, dateFrom, dateTo } = req.query;
    const { page, limit, skip } = parseListQuery(req.query);

    // Build where clause
    const where: any = {};
    
    if (type) where.type = type;
    if (dealId) where.dealId = dealId;
    if (contactId) where.contactId = contactId;
    
    // Date filtering
    if (dateFrom && dateTo) {
      where.createdAt = {
        gte: new Date(dateFrom as string),
        lte: new Date(dateTo as string),
      };
    } else if (dateFrom) {
      where.createdAt = {
        gte: new Date(dateFrom as string),
      };
    } else if (dateTo) {
      where.createdAt = {
        lte: new Date(dateTo as string),
      };
    }

    const [activities, total] = await Promise.all([
      prisma.activity.findMany({
        where,
        skip,
        take: limit,
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
            },
          },
          deal: {
            select: {
              id: true,
              name: true,
              company: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.activity.count({ where }),
    ]);

    res.json({
      data: activities,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/activities/:id - Get single activity
router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const activity = await prisma.activity.findUnique({
      where: { id: req.params.id },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
        deal: {
          select: {
            id: true,
            name: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    if (!activity) {
      throw new AppError(404, 'Activity not found');
    }

    res.json(activity);
  } catch (error) {
    next(error);
  }
});

// POST /api/activities - Create activity
router.post('/', async (req: AuthRequest, res, next) => {
  try {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }
    const data = activitySchema.parse(req.body);

    const activity = await prisma.activity.create({
      data: {
        type: data.type,
        subject: data.subject,
        description: data.description,
        duration: data.duration,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
        completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
        emailFrom: data.emailFrom || req.user.email,
        emailTo: data.emailTo ?? [],
        emailCc: data.emailCc ?? [],
        emailSubject: data.emailSubject,
        emailBody: data.emailBody,
        emailThreadId: data.emailThreadId,
        metadata: data.metadata as Prisma.InputJsonValue | undefined,
        createdById: req.user.id,
        dealId: data.dealId,
        contactId: data.contactId,
        companyId: data.companyId,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
        deal: {
          select: {
            id: true,
            name: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    res.status(201).json(activity);
  } catch (error) {
    next(error);
  }
});

// PATCH /api/activities/:id - Update activity
router.patch('/:id', async (req: AuthRequest, res, next) => {
  try {
    const data = updateActivitySchema.parse(req.body);

    const activity = await prisma.activity.update({
      where: { id: req.params.id },
      data: {
        ...data,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined,
        completedAt: data.completedAt ? new Date(data.completedAt) : undefined,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
        deal: {
          select: {
            id: true,
            name: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });

    res.json(activity);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/activities/:id - Delete activity
router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    await prisma.activity.delete({
      where: { id: req.params.id },
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// GET /api/activities/search/query?q=term - Search activities
router.get('/search/query', async (req: AuthRequest, res, next) => {
  try {
    const { q } = req.query;
    
    if (!q || typeof q !== 'string') {
      return res.json([]);
    }

    const matchedTypes = matchingActivityTypes(q);

    const activities = await prisma.activity.findMany({
      where: {
        OR: [
          { subject: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          ...(matchedTypes.length > 0 ? [{ type: { in: matchedTypes } }] : []),
          { createdBy: { name: { contains: q, mode: 'insensitive' } } },
          { deal: { name: { contains: q, mode: 'insensitive' } } },
          { deal: { company: { name: { contains: q, mode: 'insensitive' } } } },
          {
            contact: {
              OR: [
                { firstName: { contains: q, mode: 'insensitive' } },
                { lastName: { contains: q, mode: 'insensitive' } },
                { email: { contains: q, mode: 'insensitive' } },
              ],
            },
          },
        ],
      },
      take: 10,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
        deal: {
          select: {
            id: true,
            name: true,
            company: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        contact: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(activities);
  } catch (error) {
    next(error);
  }
});

export default router;