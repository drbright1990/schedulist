import type { ScheduleSlot, SlotRequirement, ValidationResult } from '@schedulist/shared'

export type ScheduleContext = {
  workspaceId: string
  scheduleId: string
}

export type ScheduleDemandModel = {
  slots: ScheduleSlot[]
  requirements: SlotRequirement[]
}

export type DraftScheduleValidationInput = {
  context: ScheduleContext
  demand: ScheduleDemandModel
}

export type DraftScheduleValidationOutput = ValidationResult
