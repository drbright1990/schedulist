import { Router } from 'express'
import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreateDraftScheduleRequestSchema } from '@schedulist/shared'
import { db } from '../db/client.js'
import { planningPeriods, schedules } from '../db/schema.js'
import { asyncHandler, parseBody } from '../lib/http.js'
import { now } from '../lib/time.js'

export const schedulesRouter = Router()

schedulesRouter.get(
  '/:scheduleId',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const scheduleIdRaw = req.params.scheduleId
    const scheduleId = Array.isArray(scheduleIdRaw) ? scheduleIdRaw[0] : scheduleIdRaw
    if (!scheduleId) {
      res.status(400).json({ error: 'Missing scheduleId' })
      return
    }

    const rows = await db
      .select()
      .from(schedules)
      .where(and(eq(schedules.workspaceId, workspaceId), eq(schedules.id, scheduleId)))
      .limit(1)

    if (rows.length === 0) {
      res.status(404).json({ error: 'Schedule not found' })
      return
    }

    res.json(rows[0])
  }),
)

schedulesRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const body = parseBody(CreateDraftScheduleRequestSchema, req)
    const t = now()

    const pp = await db
      .select({ id: planningPeriods.id })
      .from(planningPeriods)
      .where(and(eq(planningPeriods.workspaceId, workspaceId), eq(planningPeriods.id, body.planningPeriodId)))
      .limit(1)

    if (pp.length === 0) {
      res.status(400).json({ error: 'Invalid planningPeriodId' })
      return
    }

    const id = randomUUID()
    await db.insert(schedules).values({
      id,
      workspaceId,
      planningPeriodId: body.planningPeriodId,
      name: body.name,
      status: 'DRAFT',
      createdAt: t,
      updatedAt: t,
    })

    res.status(201).json({ id, workspaceId, planningPeriodId: body.planningPeriodId, name: body.name, status: 'DRAFT' })
  }),
)
