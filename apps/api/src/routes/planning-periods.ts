import { Router } from 'express'
import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreatePlanningPeriodRequestSchema } from '@schedulist/shared'
import { db } from '../db/client.js'
import { planningPeriods } from '../db/schema.js'
import { asyncHandler, parseBody } from '../lib/http.js'
import { now } from '../lib/time.js'

export const planningPeriodsRouter = Router()

planningPeriodsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const rows = await db.select().from(planningPeriods).where(eq(planningPeriods.workspaceId, workspaceId))
    res.json(rows)
  }),
)

planningPeriodsRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const body = parseBody(CreatePlanningPeriodRequestSchema, req)

    const existing = await db
      .select({ id: planningPeriods.id })
      .from(planningPeriods)
      .where(and(eq(planningPeriods.workspaceId, workspaceId), eq(planningPeriods.name, body.name)))
      .limit(1)

    if (existing.length > 0) {
      res.status(409).json({ error: 'Planning period name already exists' })
      return
    }

    const id = randomUUID()
    const t = now()
    await db.insert(planningPeriods).values({
      id,
      workspaceId,
      name: body.name,
      startDate: body.startDate,
      endDate: body.endDate,
      createdAt: t,
      updatedAt: t,
    })

    res.status(201).json({ id, workspaceId, ...body, createdAt: t, updatedAt: t })
  }),
)

