import type { DraftScheduleValidationInput, DraftScheduleValidationOutput } from './types.js'

export function validateDraftSchedule(_input: DraftScheduleValidationInput): DraftScheduleValidationOutput {
  return {
    isValid: true,
    hardViolations: [],
    warnings: [],
    blockingReasons: [],
  }
}
