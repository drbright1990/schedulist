import type { NextFunction, Request, Response } from 'express'

export function requireWorkspace(req: Request, res: Response, next: NextFunction) {
  const workspaceId = req.header('x-workspace-id')
  if (!workspaceId) {
    res.status(400).json({ error: 'Missing x-workspace-id header' })
    return
  }
  req.workspaceId = workspaceId
  next()
}

