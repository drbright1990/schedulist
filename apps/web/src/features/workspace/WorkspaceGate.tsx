import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { createWorkspace } from '../../lib/api'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { useWorkspaceSession } from '../../state/useWorkspaceSession'

export function WorkspaceGate({ children }: { children: React.ReactNode }) {
  const { workspaceId, workspaceName, setWorkspace } = useWorkspaceSession()
  const [name, setName] = useState(workspaceName ?? 'My Workspace')

  const create = useMutation({
    mutationFn: () => createWorkspace({ name }),
    onSuccess: (ws) => setWorkspace(ws.id, ws.name),
  })

  if (workspaceId) return <>{children}</>

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-xl flex-col gap-6 px-6 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Schedulist</CardTitle>
            <CardDescription>Create your first workspace to start defining demand.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-2">
              <Label htmlFor="ws-name">Workspace name</Label>
              <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <Button onClick={() => create.mutate()} disabled={!name.trim() || create.isPending}>
              Create workspace
            </Button>
            {create.isError ? (
              <div className="text-sm text-destructive">{(create.error as Error).message}</div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

