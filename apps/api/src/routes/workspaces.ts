import { Router } from 'express'
import { randomUUID } from 'crypto'
import { CreateWorkspaceRequestSchema } from '@schedulist/shared'
import { db } from '../db/client.js'
import { workspaces } from '../db/schema.js'
import { asyncHandler, parseBody } from '../lib/http.js'
import { now } from '../lib/time.js'

export const workspacesRouter = Router()

workspacesRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = parseBody(CreateWorkspaceRequestSchema, req)
    const id = randomUUID()
    const t = now()

    await db.insert(workspaces).values({
      id,
      name: body.name,
      createdAt: t,
      updatedAt: t,
    })

    res.status(201).json({ id, name: body.name })
  }),
)

