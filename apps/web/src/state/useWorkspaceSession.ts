import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type WorkspaceSessionState = {
  workspaceId: string | null
  workspaceName: string | null
  setWorkspace: (id: string, name: string) => void
  clearWorkspace: () => void
}

export const useWorkspaceSession = create<WorkspaceSessionState>()(
  persist(
    (set) => ({
      workspaceId: null,
      workspaceName: null,
      setWorkspace: (workspaceId, workspaceName) => set({ workspaceId, workspaceName }),
      clearWorkspace: () => set({ workspaceId: null, workspaceName: null }),
    }),
    { name: 'schedulist.workspaceSession' },
  ),
)

