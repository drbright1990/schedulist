import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { requireWorkspace } from './middleware/workspace.js'
import { HttpError } from './lib/http.js'
import { workspacesRouter } from './routes/workspaces.js'
import { rolesRouter } from './routes/roles.js'
import { shiftTypesRouter } from './routes/shift-types.js'
import { planningPeriodsRouter } from './routes/planning-periods.js'
import { schedulesRouter } from './routes/schedules.js'
import { scheduleDemandRouter } from './routes/schedule-demand.js'

const app = express()

app.use(express.json({ limit: '2mb' }))

const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
  : true

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
)

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/workspaces', workspacesRouter)

app.use(requireWorkspace)

app.use('/roles', rolesRouter)
app.use('/shift-types', shiftTypesRouter)
app.use('/planning-periods', planningPeriodsRouter)
app.use('/schedules', schedulesRouter)
app.use('/schedules', scheduleDemandRouter)

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const statusCode = err instanceof HttpError ? err.statusCode : 500
  const payload: { error: string; details?: unknown } = {
    error: err instanceof Error ? err.message : 'Server error',
  }
  if (err instanceof HttpError && err.details) payload.details = err.details
  res.status(statusCode).json(payload)
})

const port = Number(process.env.PORT ?? 3001)

app.listen(port, () => {
  process.stdout.write(`API listening on http://localhost:${port}\n`)
})
