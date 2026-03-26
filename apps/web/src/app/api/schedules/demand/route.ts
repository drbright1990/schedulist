import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { SaveScheduleDemandRequestSchema } from '../../../../shared/dtos'
import { getDb } from '../../../../server/db/client'
import { scheduleSlots, schedules, slotRequirements } from '../../../../server/db/schema'
import { parseJsonBody, requireWorkspaceId } from '../../../../server/http'
import { jsonError, jsonOk } from '../../../../server/response'
import type { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const body = await parseJsonBody(req, SaveScheduleDemandRequestSchema)
    const t = new Date()

    const schedule = await db
      .select({ id: schedules.id })
      .from(schedules)
      .where(and(eq(schedules.workspaceId, workspaceId), eq(schedules.id, body.scheduleId)))
      .limit(1)

    if (schedule.length === 0) return jsonOk({ error: 'Schedule not found' }, 404)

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

    return jsonOk({ ok: true }, 200)
  } catch (err) {
    return jsonError(err)
  }
}
