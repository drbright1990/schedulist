import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreateDraftScheduleRequestSchema } from '../../../shared/dtos'
import { getDb } from '../../../server/db/client'
import { planningPeriods, schedules } from '../../../server/db/schema'
import { parseJsonBody, requireWorkspaceId } from '../../../server/http'
import { jsonError, jsonOk } from '../../../server/response'
import type { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const body = await parseJsonBody(req, CreateDraftScheduleRequestSchema)
    const t = new Date()

    const pp = await db
      .select({ id: planningPeriods.id })
      .from(planningPeriods)
      .where(and(eq(planningPeriods.workspaceId, workspaceId), eq(planningPeriods.id, body.planningPeriodId)))
      .limit(1)

    if (pp.length === 0) return jsonOk({ error: 'Invalid planningPeriodId' }, 400)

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

    return jsonOk({ id, workspaceId, planningPeriodId: body.planningPeriodId, name: body.name, status: 'DRAFT' }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
