import { randomUUID } from 'crypto'
import { CreateWorkspaceRequestSchema } from '../../../shared/dtos'
import { getDb } from '../../../server/db/client'
import { workspaces } from '../../../server/db/schema'
import { parseJsonBody } from '../../../server/http'
import { jsonError, jsonOk } from '../../../server/response'
import type { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const db = getDb()
    const body = await parseJsonBody(req, CreateWorkspaceRequestSchema)
    const id = randomUUID()
    const t = new Date()

    await db.insert(workspaces).values({
      id,
      name: body.name,
      createdAt: t,
      updatedAt: t,
    })

    return jsonOk({ id, name: body.name }, 201)
  } catch (err) {
    return jsonError(err)
  }
}
