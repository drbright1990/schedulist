export type Id<Brand extends string> = string & { readonly __brand: Brand }

export type IsoDate = string & { readonly __brand: 'IsoDate' }
export type IsoDateTime = string & { readonly __brand: 'IsoDateTime' }

export type WorkspaceId = Id<'WorkspaceId'>
export type RoleId = Id<'RoleId'>
export type WorkerId = Id<'WorkerId'>
export type ShiftTypeId = Id<'ShiftTypeId'>
export type PlanningPeriodId = Id<'PlanningPeriodId'>
export type ScheduleId = Id<'ScheduleId'>
export type ScheduleSlotId = Id<'ScheduleSlotId'>
export type SlotRequirementId = Id<'SlotRequirementId'>

export type ScheduleStatus = 'DRAFT' | 'GENERATING' | 'GENERATED' | 'PUBLISHED' | 'ARCHIVED'

export type ScheduleAssignmentState =
  | 'ASSIGNED'
  | 'LOCKED'
  | 'SICK'
  | 'SWAP_PENDING'
  | 'SWAPPED'
  | 'REMOVED'

export type Severity = 'HARD' | 'SOFT'

export type Workspace = {
  id: WorkspaceId
  name: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type Role = {
  id: RoleId
  workspaceId: WorkspaceId
  name: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type ShiftType = {
  id: ShiftTypeId
  workspaceId: WorkspaceId
  name: string
  startTime: string
  endTime: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type PlanningPeriod = {
  id: PlanningPeriodId
  workspaceId: WorkspaceId
  name: string
  startDate: IsoDate
  endDate: IsoDate
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type Schedule = {
  id: ScheduleId
  workspaceId: WorkspaceId
  planningPeriodId: PlanningPeriodId
  name: string
  status: ScheduleStatus
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type ScheduleSlot = {
  id: ScheduleSlotId
  workspaceId: WorkspaceId
  scheduleId: ScheduleId
  shiftTypeId: ShiftTypeId
  date: IsoDate
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type SlotRequirement = {
  id: SlotRequirementId
  workspaceId: WorkspaceId
  slotId: ScheduleSlotId
  requiredRoleId: RoleId
  requiredCount: number
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type SlotDemandEntry = {
  roleId: RoleId
  count: number
}

export type SlotDemandCell = {
  date: IsoDate
  shiftTypeId: ShiftTypeId
  requirements: SlotDemandEntry[]
}
