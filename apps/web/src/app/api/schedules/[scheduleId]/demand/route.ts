import { and, eq } from 'drizzle-orm'
import { getDb } from '../../../../../server/db/client'
import { scheduleSlots, schedules, slotRequirements } from '../../../../../server/db/schema'
import { requireWorkspaceId } from '../../../../../server/http'
import { jsonError, jsonOk } from '../../../../../server/response'
import type { NextRequest } from 'next/server'

function normalizeParamId(id: string | string[] | undefined): string | null {
  if (!id) return null
  return Array.isArray(id) ? id[0] ?? null : id
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ scheduleId?: string | string[] }> }) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const params = await ctx.params
    const scheduleId = normalizeParamId(params.scheduleId)
    if (!scheduleId) return jsonOk({ error: 'Missing scheduleId' }, 400)

    const schedule = await db
      .select({ id: schedules.id })
      .from(schedules)
      .where(and(eq(schedules.workspaceId, workspaceId), eq(schedules.id, scheduleId)))
      .limit(1)

    if (schedule.length === 0) return jsonOk({ error: 'Schedule not found' }, 404)

    const rows = await db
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

    const cellMap = new Map<
      string,
      { date: string; shiftTypeId: string; requirements: Array<{ roleId: string; count: number }> }
    >()

    for (const row of rows) {
      const key = `${row.date}::${row.shiftTypeId}`
      const cell =
        cellMap.get(key) ??
        ({ date: row.date, shiftTypeId: row.shiftTypeId, requirements: [] as Array<{ roleId: string; count: number }> })
      if (row.requiredRoleId && row.requiredCount !== null) {
        cell.requirements.push({ roleId: row.requiredRoleId, count: row.requiredCount })
      }
      cellMap.set(key, cell)
    }

    return jsonOk({ scheduleId, cells: Array.from(cellMap.values()) }, 200)
  } catch (err) {
    return jsonError(err)
  }
}
