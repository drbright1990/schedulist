import { Router } from 'express'
import { randomUUID } from 'crypto'
import { and, eq } from 'drizzle-orm'
import { CreateRoleRequestSchema } from '@schedulist/shared'
import { db } from '../db/client.js'
import { roles } from '../db/schema.js'
import { asyncHandler, parseBody } from '../lib/http.js'
import { now } from '../lib/time.js'

export const rolesRouter = Router()

rolesRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const rows = await db.select().from(roles).where(eq(roles.workspaceId, workspaceId))
    res.json(rows)
  }),
)

rolesRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const workspaceId = req.workspaceId!
    const body = parseBody(CreateRoleRequestSchema, req)

    const existing = await db
      .select({ id: roles.id })
      .from(roles)
      .where(and(eq(roles.workspaceId, workspaceId), eq(roles.name, body.name)))
      .limit(1)

    if (existing.length > 0) {
      res.status(409).json({ error: 'Role name already exists' })
      return
    }

    const id = randomUUID()
    const t = now()
    await db.insert(roles).values({
      id,
      workspaceId,
      name: body.name,
      createdAt: t,
      updatedAt: t,
    })

    res.status(201).json({ id, workspaceId, name: body.name, createdAt: t, updatedAt: t })
  }),
)

