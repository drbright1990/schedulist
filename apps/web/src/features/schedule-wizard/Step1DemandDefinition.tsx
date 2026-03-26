import { useMutation, useQuery } from '@tanstack/react-query'
import { Plus, Save, UploadCloud } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../../components/ui/dialog'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '../../components/ui/popover'
import { ScrollArea } from '../../components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select'
import { Separator } from '../../components/ui/separator'
import { createDraftSchedule, createPlanningPeriod, createRole, createShiftType, listPlanningPeriods, listRoles, listShiftTypes, loadScheduleDemand, saveScheduleDemand } from '../../lib/api'
import { dateRange, formatShortDate } from '../../lib/dates'
import { useScheduleWizard } from '../../state/useScheduleWizard'
import { useWorkspaceSession } from '../../state/useWorkspaceSession'

type Role = { id: string; name: string }
type ShiftType = { id: string; name: string; startTime: string; endTime: string }

export function Step1DemandDefinition() {
  const { workspaceId, workspaceName } = useWorkspaceSession()
  const wizard = useScheduleWizard()

  const rolesQuery = useQuery({
    queryKey: ['roles', workspaceId],
    queryFn: () => listRoles(workspaceId!),
    enabled: !!workspaceId,
  })

  const shiftTypesQuery = useQuery({
    queryKey: ['shiftTypes', workspaceId],
    queryFn: () => listShiftTypes(workspaceId!),
    enabled: !!workspaceId,
  })

  const planningPeriodsQuery = useQuery({
    queryKey: ['planningPeriods', workspaceId],
    queryFn: () => listPlanningPeriods(workspaceId!),
    enabled: !!workspaceId,
  })

  const roles = useMemo(() => (rolesQuery.data ?? []) as Role[], [rolesQuery.data])
  const shiftTypes = useMemo(() => (shiftTypesQuery.data ?? []) as ShiftType[], [shiftTypesQuery.data])

  const roleById = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles])
  const dates = useMemo(
    () => dateRange(wizard.planningPeriod.startDate, wizard.planningPeriod.endDate),
    [wizard.planningPeriod.startDate, wizard.planningPeriod.endDate],
  )

  const createRoleMutation = useMutation({
    mutationFn: (name: string) => createRole(workspaceId!, { name }),
    onSuccess: () => rolesQuery.refetch(),
  })

  const createShiftTypeMutation = useMutation({
    mutationFn: (body: { name: string; startTime: string; endTime: string }) => createShiftType(workspaceId!, body),
    onSuccess: () => shiftTypesQuery.refetch(),
  })

  const createPlanningPeriodMutation = useMutation({
    mutationFn: (body: { name: string; startDate: string; endDate: string }) => createPlanningPeriod(workspaceId!, body),
    onSuccess: (pp) => {
      planningPeriodsQuery.refetch()
      wizard.setPlanningPeriod({ id: pp.id })
    },
  })

  const createScheduleMutation = useMutation({
    mutationFn: (body: { name: string; planningPeriodId: string }) => createDraftSchedule(workspaceId!, body),
    onSuccess: (s) => wizard.setSchedule({ id: s.id }),
  })

  const saveDemandMutation = useMutation({
    mutationFn: (payload: { scheduleId: string; cells: Array<{ date: string; shiftTypeId: string; requirements: Array<{ roleId: string; count: number }> }> }) =>
      saveScheduleDemand(workspaceId!, payload),
  })

  const loadDemandQuery = useQuery({
    queryKey: ['scheduleDemand', workspaceId, wizard.schedule.id],
    queryFn: () => loadScheduleDemand(workspaceId!, wizard.schedule.id!),
    enabled: !!workspaceId && !!wizard.schedule.id,
  })

  const [newRoleName, setNewRoleName] = useState('')
  const [newShiftTypeName, setNewShiftTypeName] = useState('')
  const [newShiftStartTime, setNewShiftStartTime] = useState('09:00')
  const [newShiftEndTime, setNewShiftEndTime] = useState('17:00')

  const canGrid = !!wizard.planningPeriod.startDate && !!wizard.planningPeriod.endDate && shiftTypes.length > 0 && roles.length > 0

  const summaries = useMemo(() => {
    const totalByDate = new Map<string, number>()
    const byRoleDate = new Map<string, Map<string, number>>()

    for (const cell of Object.values(wizard.demandCells)) {
      for (const req of cell.requirements) {
        if (req.count <= 0) continue
        totalByDate.set(cell.date, (totalByDate.get(cell.date) ?? 0) + req.count)
        const roleMap = byRoleDate.get(req.roleId) ?? new Map<string, number>()
        roleMap.set(cell.date, (roleMap.get(cell.date) ?? 0) + req.count)
        byRoleDate.set(req.roleId, roleMap)
      }
    }

    return { totalByDate, byRoleDate }
  }, [wizard.demandCells])

  useEffect(() => {
    const data = loadDemandQuery.data
    if (!data) return
    if (Object.keys(wizard.demandCells).length > 0) return
    wizard.hydrateDemandFromServer(data.cells)
  }, [loadDemandQuery.data, wizard])

  const saveDraft = async () => {
    if (!wizard.schedule.id) return
    const cells: Array<{ date: string; shiftTypeId: string; requirements: Array<{ roleId: string; count: number }> }> = []
    for (const shiftType of shiftTypes) {
      for (const date of dates) {
        const key = `${shiftType.id}::${date}`
        const existing = wizard.demandCells[key]
        cells.push({
          date,
          shiftTypeId: shiftType.id,
          requirements: existing?.requirements ?? [],
        })
      }
    }
    await saveDemandMutation.mutateAsync({ scheduleId: wizard.schedule.id, cells })
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="border-b">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-6 py-4">
          <div className="flex flex-col">
            <div className="text-sm text-muted-foreground">Workspace</div>
            <div className="text-lg font-semibold">{workspaceName ?? workspaceId}</div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (wizard.schedule.id) loadDemandQuery.refetch()
              }}
              disabled={!wizard.schedule.id || loadDemandQuery.isFetching}
            >
              <UploadCloud className="h-4 w-4" />
              Load
            </Button>
            <Button onClick={saveDraft} disabled={!wizard.schedule.id || saveDemandMutation.isPending}>
              <Save className="h-4 w-4" />
              Save draft
            </Button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1400px] grid-cols-12 gap-6 px-6 py-6">
        <div className="col-span-12 lg:col-span-4">
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Step 1 — Demand Definition</CardTitle>
                <CardDescription>Define required staffing per day, shift type, and role.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Label>Planning period</Label>
                  <Select
                    value={wizard.planningPeriod.id ?? 'new'}
                    onValueChange={(value: string) => {
                      if (value === 'new') {
                        wizard.setPlanningPeriod({ id: null })
                        return
                      }
                      const found = planningPeriodsQuery.data?.find((p) => p.id === value)
                      if (!found) return
                      wizard.setPlanningPeriod({
                        id: found.id,
                        name: found.name,
                        startDate: found.startDate,
                        endDate: found.endDate,
                      })
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select planning period" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="new">New…</SelectItem>
                      {(planningPeriodsQuery.data ?? []).map((pp) => (
                        <SelectItem key={pp.id} value={pp.id}>
                          {pp.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label htmlFor="pp-start">Start date</Label>
                    <Input
                      id="pp-start"
                      type="date"
                      value={wizard.planningPeriod.startDate}
                      onChange={(e) => wizard.setPlanningPeriod({ startDate: e.target.value })}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="pp-end">End date</Label>
                    <Input
                      id="pp-end"
                      type="date"
                      value={wizard.planningPeriod.endDate}
                      onChange={(e) => wizard.setPlanningPeriod({ endDate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor="pp-name">Planning period name</Label>
                  <Input id="pp-name" value={wizard.planningPeriod.name} onChange={(e) => wizard.setPlanningPeriod({ name: e.target.value })} />
                </div>

                <Button
                  variant="secondary"
                  onClick={() =>
                    createPlanningPeriodMutation.mutate({
                      name: wizard.planningPeriod.name,
                      startDate: wizard.planningPeriod.startDate,
                      endDate: wizard.planningPeriod.endDate,
                    })
                  }
                  disabled={
                    !!wizard.planningPeriod.id ||
                    !wizard.planningPeriod.name.trim() ||
                    !wizard.planningPeriod.startDate ||
                    !wizard.planningPeriod.endDate ||
                    createPlanningPeriodMutation.isPending
                  }
                >
                  Create planning period
                </Button>
                {createPlanningPeriodMutation.isError ? (
                  <div className="text-sm text-destructive">{(createPlanningPeriodMutation.error as Error).message}</div>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Roles</CardTitle>
                <CardDescription>Slots demand specific roles.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2">
                  {roles.map((r) => (
                    <div key={r.id} className="rounded-md border px-2 py-1 text-sm">
                      {r.name}
                    </div>
                  ))}
                  {roles.length === 0 ? <div className="text-sm text-muted-foreground">No roles yet.</div> : null}
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <Plus className="h-4 w-4" />
                      Add role
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add role</DialogTitle>
                      <DialogDescription>Create a role that can be required by slots.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2">
                      <Label htmlFor="new-role">Role name</Label>
                      <Input id="new-role" value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} />
                    </div>
                    <DialogFooter>
                      <Button
                        onClick={() => {
                          createRoleMutation.mutate(newRoleName)
                          setNewRoleName('')
                        }}
                        disabled={!newRoleName.trim() || createRoleMutation.isPending}
                      >
                        Create
                      </Button>
                    </DialogFooter>
                    {createRoleMutation.isError ? <div className="text-sm text-destructive">{(createRoleMutation.error as Error).message}</div> : null}
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Shift types</CardTitle>
                <CardDescription>Rows in the demand grid.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-col gap-2">
                  {shiftTypes.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-2">
                      <div className="flex flex-col">
                        <div className="text-sm font-medium">{s.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {s.startTime}–{s.endTime}
                        </div>
                      </div>
                    </div>
                  ))}
                  {shiftTypes.length === 0 ? <div className="text-sm text-muted-foreground">No shift types yet.</div> : null}
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <Plus className="h-4 w-4" />
                      Add shift type
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add shift type</DialogTitle>
                      <DialogDescription>Defines a row in the demand grid.</DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-3">
                      <div className="grid gap-2">
                        <Label htmlFor="new-shift">Name</Label>
                        <Input id="new-shift" value={newShiftTypeName} onChange={(e) => setNewShiftTypeName(e.target.value)} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                          <Label htmlFor="new-start">Start</Label>
                          <Input id="new-start" value={newShiftStartTime} onChange={(e) => setNewShiftStartTime(e.target.value)} />
                        </div>
                        <div className="grid gap-2">
                          <Label htmlFor="new-end">End</Label>
                          <Input id="new-end" value={newShiftEndTime} onChange={(e) => setNewShiftEndTime(e.target.value)} />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        onClick={() => {
                          createShiftTypeMutation.mutate({ name: newShiftTypeName, startTime: newShiftStartTime, endTime: newShiftEndTime })
                          setNewShiftTypeName('')
                        }}
                        disabled={!newShiftTypeName.trim() || createShiftTypeMutation.isPending}
                      >
                        Create
                      </Button>
                    </DialogFooter>
                    {createShiftTypeMutation.isError ? (
                      <div className="text-sm text-destructive">{(createShiftTypeMutation.error as Error).message}</div>
                    ) : null}
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Schedule</CardTitle>
                <CardDescription>Create a draft schedule to save demand.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="schedule-name">Schedule name</Label>
                  <Input id="schedule-name" value={wizard.schedule.name} onChange={(e) => wizard.setSchedule({ name: e.target.value })} />
                </div>
                <Button
                  variant="secondary"
                  onClick={() => createScheduleMutation.mutate({ name: wizard.schedule.name, planningPeriodId: wizard.planningPeriod.id! })}
                  disabled={!wizard.planningPeriod.id || !!wizard.schedule.id || !wizard.schedule.name.trim() || createScheduleMutation.isPending}
                >
                  Create draft schedule
                </Button>
                {wizard.schedule.id ? <div className="text-sm text-muted-foreground">Draft schedule ID: {wizard.schedule.id}</div> : null}
                {createScheduleMutation.isError ? <div className="text-sm text-destructive">{(createScheduleMutation.error as Error).message}</div> : null}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-8">
          <Card className="h-full">
            <CardHeader>
              <CardTitle>Demand grid</CardTitle>
              <CardDescription>Click a cell to add multiple role requirements for that day and shift.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {!canGrid ? (
                <div className="text-sm text-muted-foreground">
                  Add at least one role, one shift type, and a valid planning period date range.
                </div>
              ) : null}

              {canGrid ? (
                <>
                  <div className="rounded-md border">
                    <ScrollArea className="h-[420px]">
                      <div className="min-w-[980px]">
                        <div className="grid" style={{ gridTemplateColumns: `240px repeat(${dates.length}, minmax(120px, 1fr))` }}>
                          <div className="sticky left-0 z-10 border-b bg-background px-3 py-2 text-xs font-medium text-muted-foreground">
                            Shift type
                          </div>
                          {dates.map((d) => (
                            <div key={d} className="border-b px-3 py-2 text-xs font-medium">
                              <div>{formatShortDate(d)}</div>
                              <div className="text-muted-foreground">Total: {summaries.totalByDate.get(d) ?? 0}</div>
                            </div>
                          ))}

                          {shiftTypes.map((shift) => (
                            <ShiftRow
                              key={shift.id}
                              shift={shift}
                              dates={dates}
                              roles={roles}
                              roleById={roleById}
                            />
                          ))}
                        </div>
                      </div>
                    </ScrollArea>
                  </div>

                  <Separator />

                  <div className="rounded-md border">
                    <ScrollArea className="h-[260px]">
                      <div className="min-w-[980px]">
                        <div className="grid" style={{ gridTemplateColumns: `240px repeat(${dates.length}, minmax(120px, 1fr))` }}>
                          <div className="sticky left-0 z-10 border-b bg-background px-3 py-2 text-xs font-medium text-muted-foreground">
                            Role totals
                          </div>
                          {dates.map((d) => (
                            <div key={d} className="border-b px-3 py-2 text-xs font-medium">
                              {formatShortDate(d)}
                            </div>
                          ))}

                          {roles.map((role) => (
                            <div key={role.id} className="contents">
                              <div className="sticky left-0 z-10 border-b bg-background px-3 py-2 text-sm font-medium">
                                {role.name}
                              </div>
                              {dates.map((d) => {
                                const count = summaries.byRoleDate.get(role.id)?.get(d) ?? 0
                                return (
                                  <div key={`${role.id}:${d}`} className="border-b px-3 py-2 text-sm tabular-nums">
                                    {count}
                                  </div>
                                )
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    </ScrollArea>
                  </div>

                  {saveDemandMutation.isError ? (
                    <div className="text-sm text-destructive">{(saveDemandMutation.error as Error).message}</div>
                  ) : null}
                  {saveDemandMutation.isSuccess ? <div className="text-sm text-muted-foreground">Saved.</div> : null}
                </>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

function ShiftRow({
  shift,
  dates,
  roles,
  roleById,
}: {
  shift: ShiftType
  dates: string[]
  roles: Role[]
  roleById: Map<string, Role>
}) {
  const wizard = useScheduleWizard()

  return (
    <div className="contents">
      <div className="sticky left-0 z-10 border-b bg-background px-3 py-2">
        <div className="text-sm font-medium">{shift.name}</div>
        <div className="text-xs text-muted-foreground">
          {shift.startTime}–{shift.endTime}
        </div>
      </div>
      {dates.map((date) => {
        const key = `${shift.id}::${date}`
        const cell = wizard.demandCells[key]
        const visibleReqs = (cell?.requirements ?? []).filter((r) => r.count > 0)

        const usedRoleIds = new Set((cell?.requirements ?? []).map((r) => r.roleId))
        const addableRoles = roles.filter((r) => !usedRoleIds.has(r.id))

        return (
          <div key={key} className="border-b p-1">
            <Popover>
              <PopoverTrigger asChild>
                <button className="flex h-[72px] w-full flex-col gap-1 rounded-md border bg-background px-2 py-1 text-left hover:bg-accent">
                  {visibleReqs.length === 0 ? (
                    <div className="text-xs text-muted-foreground">Add role…</div>
                  ) : (
                    visibleReqs.slice(0, 3).map((r) => (
                      <div key={r.roleId} className="flex items-center justify-between gap-2 text-xs">
                        <div className="truncate">{roleById.get(r.roleId)?.name ?? r.roleId}</div>
                        <div className="tabular-nums font-medium">{r.count}</div>
                      </div>
                    ))
                  )}
                  {visibleReqs.length > 3 ? <div className="text-[11px] text-muted-foreground">+{visibleReqs.length - 3} more</div> : null}
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-[380px]" align="start">
                <div className="flex flex-col gap-3">
                  <div className="text-sm font-medium">
                    {shift.name} • {formatShortDate(date)}
                  </div>
                  <Separator />
                  <div className="flex flex-col gap-2">
                    {(cell?.requirements ?? []).length === 0 ? (
                      <div className="text-sm text-muted-foreground">No requirements yet.</div>
                    ) : null}
                    {(cell?.requirements ?? []).map((r) => (
                      <div key={r.roleId} className="grid grid-cols-12 items-center gap-2">
                        <div className="col-span-6 text-sm">{roleById.get(r.roleId)?.name ?? r.roleId}</div>
                        <div className="col-span-4">
                          <Input
                            type="number"
                            min={0}
                            value={String(r.count)}
                            onChange={(e) => wizard.setRequirementCount(shift.id, date, r.roleId, Number(e.target.value))}
                          />
                        </div>
                        <div className="col-span-2 flex justify-end">
                          <Button variant="ghost" size="icon" onClick={() => wizard.removeRequirement(shift.id, date, r.roleId)}>
                            ×
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  <div className="flex items-center gap-2">
                    <Select
                      value=""
                      onValueChange={(roleId: string) => {
                        if (!roleId) return
                        wizard.upsertRequirement(shift.id, date, roleId)
                        wizard.setRequirementCount(shift.id, date, roleId, 1)
                      }}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder="Add role…" />
                      </SelectTrigger>
                      <SelectContent>
                        {addableRoles.map((role) => (
                          <SelectItem key={role.id} value={role.id}>
                            {role.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={() => wizard.clearCell(shift.id, date)}>
                      Clear cell
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        )
      })}
    </div>
  )
}
