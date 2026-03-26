import type {
  CreatePlanningPeriodRequest,
  CreateRoleRequest,
  CreateShiftTypeRequest,
  CreateWorkspaceRequest,
  SaveScheduleDemandRequest,
} from '../shared/dtos'

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? ''

export type ApiClient = {
  get<T>(path: string, workspaceId?: string): Promise<T>
  post<T>(path: string, body: unknown, workspaceId?: string): Promise<T>
}

async function request<T>(method: string, path: string, body?: unknown, workspaceId?: string): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (workspaceId) headers['x-workspace-id'] = workspaceId

  const res = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  const text = await res.text()
  const data: unknown = text ? JSON.parse(text) : null

  if (!res.ok) {
    const message =
      typeof data === 'object' && data && 'error' in data && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed: ${res.status}`

    const details =
      typeof data === 'object' && data && 'details' in data ? (data as { details?: unknown }).details : undefined

    const err = new Error(message) as Error & { details?: unknown }
    err.details = details
    throw err
  }

  return data as T
}

export const api: ApiClient = {
  get: (path, workspaceId) => request('GET', path, undefined, workspaceId),
  post: (path, body, workspaceId) => request('POST', path, body, workspaceId),
}

export type CreateWorkspaceResponse = { id: string; name: string }
export type CreateRoleResponse = { id: string; workspaceId: string; name: string }
export type CreateShiftTypeResponse = { id: string; workspaceId: string; name: string; startTime: string; endTime: string }
export type CreatePlanningPeriodResponse = {
  id: string
  workspaceId: string
  name: string
  startDate: string
  endDate: string
}
export type CreateScheduleResponse = {
  id: string
  workspaceId: string
  planningPeriodId: string
  name: string
  status: string
}

export function createWorkspace(body: CreateWorkspaceRequest) {
  return api.post<CreateWorkspaceResponse>('/api/workspaces', body)
}

export function listRoles(workspaceId: string) {
  return api.get<Array<{ id: string; name: string }>>('/api/roles', workspaceId)
}

export function createRole(workspaceId: string, body: CreateRoleRequest) {
  return api.post<CreateRoleResponse>('/api/roles', body, workspaceId)
}

export function listShiftTypes(workspaceId: string) {
  return api.get<Array<{ id: string; name: string; startTime: string; endTime: string }>>('/api/shift-types', workspaceId)
}

export function createShiftType(workspaceId: string, body: CreateShiftTypeRequest) {
  return api.post<CreateShiftTypeResponse>('/api/shift-types', body, workspaceId)
}

export function listPlanningPeriods(workspaceId: string) {
  return api.get<Array<CreatePlanningPeriodResponse>>('/api/planning-periods', workspaceId)
}

export function createPlanningPeriod(workspaceId: string, body: CreatePlanningPeriodRequest) {
  return api.post<CreatePlanningPeriodResponse>('/api/planning-periods', body, workspaceId)
}

export function createDraftSchedule(workspaceId: string, body: { name: string; planningPeriodId: string }) {
  return api.post<CreateScheduleResponse>('/api/schedules', body, workspaceId)
}

export function saveScheduleDemand(workspaceId: string, body: SaveScheduleDemandRequest) {
  return api.post<{ ok: true }>('/api/schedules/demand', body, workspaceId)
}

export function loadScheduleDemand(workspaceId: string, scheduleId: string) {
  return api.get<{ scheduleId: string; cells: Array<{ date: string; shiftTypeId: string; requirements: Array<{ roleId: string; count: number }> }> }>(
    `/api/schedules/${scheduleId}/demand`,
    workspaceId,
  )
}
