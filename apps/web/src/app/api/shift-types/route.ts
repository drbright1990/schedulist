import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreateShiftTypeRequestSchema } from '../../../shared/dtos'
import { getDb } from '../../../server/db/client'
import { shiftTypes } from '../../../server/db/schema'
import { parseJsonBody, requireWorkspaceId } from '../../../server/http'
import { jsonError, jsonOk } from '../../../server/response'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const rows = await db.select().from(shiftTypes).where(eq(shiftTypes.workspaceId, workspaceId))
    return jsonOk(rows)
  } catch (err) {
    return jsonError(err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const body = await parseJsonBody(req, CreateShiftTypeRequestSchema)

    const existing = await db
      .select({ id: shiftTypes.id })
      .from(shiftTypes)
      .where(and(eq(shiftTypes.workspaceId, workspaceId), eq(shiftTypes.name, body.name)))
      .limit(1)

    if (existing.length > 0) return jsonOk({ error: 'Shift type name already exists' }, 409)

    const id = randomUUID()
    const t = new Date()

    await db.insert(shiftTypes).values({
      id,
      workspaceId,
      name: body.name,
      startTime: body.startTime,
      endTime: body.endTime,
      createdAt: t,
      updatedAt: t,
    })

    return jsonOk({ id, workspaceId, ...body, createdAt: t, updatedAt: t }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
