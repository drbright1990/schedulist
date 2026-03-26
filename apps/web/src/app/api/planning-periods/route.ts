import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreatePlanningPeriodRequestSchema } from '../../../shared/dtos'
import { getDb } from '../../../server/db/client'
import { planningPeriods } from '../../../server/db/schema'
import { parseJsonBody, requireWorkspaceId } from '../../../server/http'
import { jsonError, jsonOk } from '../../../server/response'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const rows = await db.select().from(planningPeriods).where(eq(planningPeriods.workspaceId, workspaceId))
    return jsonOk(rows)
  } catch (err) {
    return jsonError(err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const body = await parseJsonBody(req, CreatePlanningPeriodRequestSchema)

    const existing = await db
      .select({ id: planningPeriods.id })
      .from(planningPeriods)
      .where(and(eq(planningPeriods.workspaceId, workspaceId), eq(planningPeriods.name, body.name)))
      .limit(1)

    if (existing.length > 0) return jsonOk({ error: 'Planning period name already exists' }, 409)

    const id = randomUUID()
    const t = new Date()

    await db.insert(planningPeriods).values({
      id,
      workspaceId,
      name: body.name,
      startDate: body.startDate,
      endDate: body.endDate,
      createdAt: t,
      updatedAt: t,
    })

    return jsonOk({ id, workspaceId, ...body, createdAt: t, updatedAt: t }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
