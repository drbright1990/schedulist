import { Router } from 'express'
import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { SaveScheduleDemandRequestSchema } from '@schedulist/shared'
import { db } from '../db/client.js'
import { schedules, scheduleSlots, slotRequirements } from '../db/schema.js'
import { asyncHandler, parseBody } from '../lib/http.js'
import { now } from '../lib/time.js'

function normalizeParamId(id: string | string[] | undefined): string | null {
  if (!id) return null
  return Array.isArray(id) ? id[0] ?? null : id
}

export const scheduleDemandRouter = Router()

scheduleDemandRouter.get(
  '/:scheduleId/demand',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const scheduleId = normalizeParamId(req.params.scheduleId)
    if (!scheduleId) {
      res.status(400).json({ error: 'Missing scheduleId' })
      return
    }

    const schedule = await db
      .select({ id: schedules.id })
      .from(schedules)
      .where(and(eq(schedules.workspaceId, workspaceId), eq(schedules.id, scheduleId)))
      .limit(1)

    if (schedule.length === 0) {
      res.status(404).json({ error: 'Schedule not found' })
      return
    }

    const slots = await db
      .select({
        slotId: scheduleSlots.id,
        date: scheduleSlots.date,
        shiftTypeId: scheduleSlots.shiftTypeId,
        requiredRoleId: slotRequirements.requiredRoleId,
        requiredCount: slotRequirements.requiredCount,
      })
      .from(scheduleSlots)
      .leftJoin(slotRequirements, eq(slotRequirements.slotId, scheduleSlots.id))
      .where(and(eq(scheduleSlots.workspaceId, workspaceId), eq(scheduleSlots.scheduleId, scheduleId)))

    const cellMap = new Map<string, { date: string; shiftTypeId: string; requirements: Array<{ roleId: string; count: number }> }>()
    for (const row of slots) {
      const key = `${row.date}::${row.shiftTypeId}`
      const cell = cellMap.get(key) ?? { date: row.date, shiftTypeId: row.shiftTypeId, requirements: [] }
      if (row.requiredRoleId && row.requiredCount !== null) {
        cell.requirements.push({ roleId: row.requiredRoleId, count: row.requiredCount })
      }
      cellMap.set(key, cell)
    }

    res.json({ scheduleId, cells: Array.from(cellMap.values()) })
  }),
)

scheduleDemandRouter.post(
  '/demand',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const body = parseBody(SaveScheduleDemandRequestSchema, req)
    const t = now()

    const schedule = await db
      .select({ id: schedules.id })
      .from(schedules)
      .where(and(eq(schedules.workspaceId, workspaceId), eq(schedules.id, body.scheduleId)))
      .limit(1)

    if (schedule.length === 0) {
      res.status(404).json({ error: 'Schedule not found' })
      return
    }

    await db.transaction(async (tx) => {
      for (const cell of body.cells) {
        const requirements = cell.requirements.filter((r) => r.count > 0)

        const existingSlots = await tx
          .select({ id: scheduleSlots.id })
          .from(scheduleSlots)
          .where(
            and(
              eq(scheduleSlots.workspaceId, workspaceId),
              eq(scheduleSlots.scheduleId, body.scheduleId),
              eq(scheduleSlots.shiftTypeId, cell.shiftTypeId),
              eq(scheduleSlots.date, cell.date),
            ),
          )
          .limit(1)

        const existingSlotId = existingSlots[0]?.id ?? null

        if (!existingSlotId && requirements.length === 0) continue

        const slotId = existingSlotId ?? randomUUID()

        if (!existingSlotId) {
          await tx.insert(scheduleSlots).values({
            id: slotId,
            workspaceId,
            scheduleId: body.scheduleId,
            shiftTypeId: cell.shiftTypeId,
            date: cell.date,
            createdAt: t,
            updatedAt: t,
          })
        } else {
          await tx
            .update(scheduleSlots)
            .set({ updatedAt: t })
            .where(and(eq(scheduleSlots.workspaceId, workspaceId), eq(scheduleSlots.id, slotId)))
        }

        await tx
          .delete(slotRequirements)
          .where(and(eq(slotRequirements.workspaceId, workspaceId), eq(slotRequirements.slotId, slotId)))

        if (requirements.length === 0) {
          await tx.delete(scheduleSlots).where(and(eq(scheduleSlots.workspaceId, workspaceId), eq(scheduleSlots.id, slotId)))
          continue
        }

        for (const r of requirements) {
          await tx.insert(slotRequirements).values({
            id: randomUUID(),
            workspaceId,
            slotId,
            requiredRoleId: r.roleId,
            requiredCount: r.count,
            createdAt: t,
            updatedAt: t,
          })
        }
      }
    })

    res.status(200).json({ ok: true })
  }),
)

