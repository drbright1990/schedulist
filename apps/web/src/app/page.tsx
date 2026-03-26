'use client'

import { Step1DemandDefinition } from '../features/schedule-wizard/Step1DemandDefinition'
import { WorkspaceGate } from '../features/workspace/WorkspaceGate'

export default function Page() {
  return (
    <WorkspaceGate>
      <Step1DemandDefinition />
    </WorkspaceGate>
  )
}

