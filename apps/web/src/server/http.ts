import type { ZodType } from 'zod'
import { NextRequest } from 'next/server'

export function requireWorkspaceId(req: NextRequest): string {
  const workspaceId = req.headers.get('x-workspace-id')
  if (!workspaceId) {
    throw new HttpError(400, 'Missing x-workspace-id header')
  }
  return workspaceId
}

export class HttpError extends Error {
  statusCode: number
  details?: unknown

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message)
    this.statusCode = statusCode
    this.details = details
  }
}

export async function parseJsonBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  const json = await req.json().catch(() => null)
  const parsed = schema.safeParse(json)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
    throw new HttpError(400, 'Invalid request body', issues)
  }
  return parsed.data
}

