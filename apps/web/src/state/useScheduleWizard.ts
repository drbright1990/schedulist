import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type DemandRequirement = { roleId: string; count: number }
export type DemandCell = { date: string; shiftTypeId: string; requirements: DemandRequirement[] }

type PlanningPeriodDraft = {
  id: string | null
  name: string
  startDate: string
  endDate: string
}

type ScheduleDraft = {
  id: string | null
  name: string
}

type WizardState = {
  planningPeriod: PlanningPeriodDraft
  schedule: ScheduleDraft
  demandCells: Record<string, DemandCell>
  setPlanningPeriod: (patch: Partial<PlanningPeriodDraft>) => void
  setSchedule: (patch: Partial<ScheduleDraft>) => void
  upsertRequirement: (shiftTypeId: string, date: string, roleId: string) => void
  setRequirementCount: (shiftTypeId: string, date: string, roleId: string, count: number) => void
  removeRequirement: (shiftTypeId: string, date: string, roleId: string) => void
  clearCell: (shiftTypeId: string, date: string) => void
  hydrateDemandFromServer: (cells: DemandCell[]) => void
  clearDemand: () => void
}

function cellKey(shiftTypeId: string, date: string) {
  return `${shiftTypeId}::${date}`
}

export const useScheduleWizard = create<WizardState>()(
  persist(
    (set, get) => ({
      planningPeriod: { id: null, name: 'Planning Period', startDate: '', endDate: '' },
      schedule: { id: null, name: 'Draft Schedule' },
      demandCells: {},
      setPlanningPeriod: (patch) => set((s) => ({ planningPeriod: { ...s.planningPeriod, ...patch } })),
      setSchedule: (patch) => set((s) => ({ schedule: { ...s.schedule, ...patch } })),
      upsertRequirement: (shiftTypeId, date, roleId) => {
        const key = cellKey(shiftTypeId, date)
        const existing = get().demandCells[key]
        const reqs = existing?.requirements ?? []
        if (reqs.some((r) => r.roleId === roleId)) return
        const nextCell: DemandCell = { date, shiftTypeId, requirements: [...reqs, { roleId, count: 0 }] }
        set((s) => ({ demandCells: { ...s.demandCells, [key]: nextCell } }))
      },
      setRequirementCount: (shiftTypeId, date, roleId, count) => {
        const key = cellKey(shiftTypeId, date)
        const existing = get().demandCells[key] ?? { date, shiftTypeId, requirements: [] }
        const nextReqs = existing.requirements
          .map((r) => (r.roleId === roleId ? { ...r, count } : r))
          .concat(existing.requirements.some((r) => r.roleId === roleId) ? [] : [{ roleId, count }])
          .filter((r, idx, arr) => arr.findIndex((x) => x.roleId === r.roleId) === idx)
        set((s) => ({ demandCells: { ...s.demandCells, [key]: { ...existing, requirements: nextReqs } } }))
      },
      removeRequirement: (shiftTypeId, date, roleId) => {
        const key = cellKey(shiftTypeId, date)
        const existing = get().demandCells[key]
        if (!existing) return
        const nextReqs = existing.requirements.filter((r) => r.roleId !== roleId)
        if (nextReqs.length === 0) {
          set((s) => {
            const next = { ...s.demandCells }
            delete next[key]
            return { demandCells: next }
          })
          return
        }
        set((s) => ({ demandCells: { ...s.demandCells, [key]: { ...existing, requirements: nextReqs } } }))
      },
      clearCell: (shiftTypeId, date) => {
        const key = cellKey(shiftTypeId, date)
        set((s) => {
          if (!s.demandCells[key]) return s
          const next = { ...s.demandCells }
          delete next[key]
          return { demandCells: next }
        })
      },
      hydrateDemandFromServer: (cells) => {
        const map: Record<string, DemandCell> = {}
        for (const cell of cells) {
          map[cellKey(cell.shiftTypeId, cell.date)] = cell
        }
        set({ demandCells: map })
      },
      clearDemand: () => set({ demandCells: {} }),
    }),
    {
      name: 'schedulist.scheduleWizard',
      partialize: (s) => ({ planningPeriod: s.planningPeriod, schedule: s.schedule, demandCells: s.demandCells }),
    },
  ),
)
