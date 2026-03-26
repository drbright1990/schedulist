import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreateRoleRequestSchema } from '../../../shared/dtos'
import { getDb } from '../../../server/db/client'
import { roles } from '../../../server/db/schema'
import { parseJsonBody, requireWorkspaceId } from '../../../server/http'
import { jsonError, jsonOk } from '../../../server/response'
import type { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const rows = await db.select().from(roles).where(eq(roles.workspaceId, workspaceId))
    return jsonOk(rows)
  } catch (err) {
    return jsonError(err)
  }
}

export async function POST(req: NextRequest) {
  try {
    const db = getDb()
    const workspaceId = requireWorkspaceId(req)
    const body = await parseJsonBody(req, CreateRoleRequestSchema)

    const existing = await db
      .select({ id: roles.id })
      .from(roles)
      .where(and(eq(roles.workspaceId, workspaceId), eq(roles.name, body.name)))
      .limit(1)

    if (existing.length > 0) return jsonOk({ error: 'Role name already exists' }, 409)

    const id = randomUUID()
    const t = new Date()

    await db.insert(roles).values({
      id,
      workspaceId,
      name: body.name,
      createdAt: t,
      updatedAt: t,
    })

    return jsonOk({ id, workspaceId, name: body.name, createdAt: t, updatedAt: t }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
