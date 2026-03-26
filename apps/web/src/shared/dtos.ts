import { z } from 'zod'

export const IdSchema = z.string().min(1)
export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

export const CreateWorkspaceRequestSchema = z.object({
  name: z.string().min(1).max(120),
})
export type CreateWorkspaceRequest = z.infer<typeof CreateWorkspaceRequestSchema>

export const CreateRoleRequestSchema = z.object({
  name: z.string().min(1).max(80),
})
export type CreateRoleRequest = z.infer<typeof CreateRoleRequestSchema>

export const CreateShiftTypeRequestSchema = z.object({
  name: z.string().min(1).max(80),
  startTime: z.string().min(1).max(10),
  endTime: z.string().min(1).max(10),
})
export type CreateShiftTypeRequest = z.infer<typeof CreateShiftTypeRequestSchema>

export const CreatePlanningPeriodRequestSchema = z.object({
  name: z.string().min(1).max(120),
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
})
export type CreatePlanningPeriodRequest = z.infer<typeof CreatePlanningPeriodRequestSchema>

export const CreateDraftScheduleRequestSchema = z.object({
  name: z.string().min(1).max(120),
  planningPeriodId: IdSchema,
})
export type CreateDraftScheduleRequest = z.infer<typeof CreateDraftScheduleRequestSchema>

export const SlotDemandEntrySchema = z.object({
  roleId: IdSchema,
  count: z.number().int().min(0).max(999),
})

export const SlotDemandCellSchema = z.object({
  date: IsoDateSchema,
  shiftTypeId: IdSchema,
  requirements: z.array(SlotDemandEntrySchema),
})

export const SaveScheduleDemandRequestSchema = z.object({
  scheduleId: IdSchema,
  cells: z.array(SlotDemandCellSchema),
})
export type SaveScheduleDemandRequest = z.infer<typeof SaveScheduleDemandRequestSchema>

