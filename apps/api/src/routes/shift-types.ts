import { Router } from 'express'
import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreateShiftTypeRequestSchema } from '@schedulist/shared'
import { db } from '../db/client.js'
import { shiftTypes } from '../db/schema.js'
import { asyncHandler, parseBody } from '../lib/http.js'
import { now } from '../lib/time.js'

export const shiftTypesRouter = Router()

shiftTypesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const rows = await db.select().from(shiftTypes).where(eq(shiftTypes.workspaceId, workspaceId))
    res.json(rows)
  }),
)

shiftTypesRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const body = parseBody(CreateShiftTypeRequestSchema, req)

    const existing = await db
      .select({ id: shiftTypes.id })
      .from(shiftTypes)
      .where(and(eq(shiftTypes.workspaceId, workspaceId), eq(shiftTypes.name, body.name)))
      .limit(1)

    if (existing.length > 0) {
      res.status(409).json({ error: 'Shift type name already exists' })
      return
    }

    const id = randomUUID()
    const t = now()
    await db.insert(shiftTypes).values({
      id,
      workspaceId,
      name: body.name,
      startTime: body.startTime,
      endTime: body.endTime,
      createdAt: t,
      updatedAt: t,
    })

    res.status(201).json({ id, workspaceId, ...body, createdAt: t, updatedAt: t })
  }),
)

