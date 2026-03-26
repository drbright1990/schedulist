export type ValidationViolation = {
  type: string
  message: string
  affectedWorkerIds?: string[]
  affectedSlotIds?: string[]
}

export type ValidationResult = {
  isValid: boolean
  hardViolations: ValidationViolation[]
  warnings: ValidationViolation[]
  blockingReasons: string[]
}
