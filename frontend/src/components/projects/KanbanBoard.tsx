import { useState, useEffect, useMemo } from "react";
import type { DragEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateProjectDialog } from "./CreateProjectDialog";
import { ProjectCard } from "./ProjectCard";
import { useToast } from "@/components/ui/use-toast";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useNavigate, useSearchParams } from "react-router-dom";


const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

interface Project {
  id: string;
  title: string;
  description: string;
  status: string;
  priority?: string | null;
  reminders: string[];
  links: string[];
  hasSecureNotes: boolean;
  activityHours: number;
  // Extra fields needed for edit dialog prefill
  budget?: number | null;
  agreed_price?: number | null;
  actual_cost?: number | null;
  completion_percentage?: number | null;
  is_paid?: boolean;
  is_pinned?: boolean;
  deadline?: string | null;
  milestones?: Array<{
    id?: number;
    title: string;
    notes?: string | null;
    status?: string;
    order_index?: number | null;
    due_date?: string | null;
    completed_at?: string | null;
  }>;
}
type Status = "backlog" | "in_progress" | "review" | "completed";

export function KanbanBoard() {
  const { user, loading: userLoading } = useCurrentUser();
  const { toast } = useToast();

  // Stable auth header from access_token (same pattern as Pricing)
  const token = typeof window !== "undefined" ? window.localStorage.getItem("access_token") : null;
  const authHeaders = useMemo<HeadersInit | undefined>(() => (
    token ? { Authorization: `Bearer ${token}` } : undefined
  ), [token]);

  const [projects, setProjects] = useState<Project[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [dragOverCol, setDragOverCol] = useState<Status | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    if (userLoading || !user || !authHeaders) return;

    let cancelled = false;

    async function fetchProjects() {
      try {
        const res = await fetch(`${API}/projects/`, {
          headers: authHeaders,
        });
        if (!res.ok) {
          throw new Error(`Failed to fetch projects: ${res.statusText}`);
        }
        const data = await res.json();
        if (!cancelled) {
          // Normalize backend payload to UI Project shape
          const normalized: Project[] = (Array.isArray(data) ? data : []).map((p: any) => ({
            id: String(p.id),
            title: p.name ?? p.title ?? "Untitled project",
            description: p.description ?? "",
            status: ((p.status ?? "backlog") as Status),
            priority: p.priority ?? null,
            reminders: [],
            links: [],
            hasSecureNotes: false,
            activityHours: Number(p.completion_percentage ?? 0),
            // extra fields for edit prefill
            budget: p.budget ?? null,
            agreed_price: p.agreed_price ?? null,
            actual_cost: p.actual_cost ?? null,
            completion_percentage: p.completion_percentage ?? null,
            is_paid: p.is_paid ?? false,
            is_pinned: p.is_pinned ?? false,
            deadline: p.deadline ?? null,
            milestones: Array.isArray(p.milestones) ? p.milestones : [],
          }));
          setProjects(normalized);
        }
      } catch (error) {
        if (!cancelled) {
          toast({
            variant: "destructive",
            title: "Error loading projects",
            description: (error as Error).message,
          });
        }
      }
    }
    fetchProjects();

    return () => {
      cancelled = true;
    };
  }, [userLoading, user, toast, authHeaders]);

  // Auto-open create dialog when URL has ?new=1
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setIsCreateDialogOpen(true);
      const sp = new URLSearchParams(searchParams);
      sp.delete('new');
      setSearchParams(sp, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const columns: { id: Status; title: string; color: string }[] = [
    { id: "backlog",     title: "Backlog",     color: "bg-slate-100" },
    { id: "in_progress", title: "In Progress", color: "bg-blue-100" },
    { id: "review",      title: "Review",      color: "bg-yellow-100" },
    { id: "completed",   title: "Completed",   color: "bg-green-100" },
  ];

  const handleDialogCreated = (created: any) => {
    const normalizedCreated: Project = {
      id: String(created.id),
      title: created.name ?? created.title ?? "Untitled project",
      description: created.description ?? "",
      status: ((created.status ?? "backlog") as Status),
      priority: created.priority ?? null,
      reminders: [],
      links: [],
      hasSecureNotes: false,
      activityHours: Number(created.completion_percentage ?? 0),
      budget: created.budget ?? null,
      agreed_price: created.agreed_price ?? null,
      actual_cost: created.actual_cost ?? null,
      completion_percentage: created.completion_percentage ?? null,
      is_paid: created.is_paid ?? false,
      is_pinned: created.is_pinned ?? false,
      deadline: created.deadline ?? null,
      milestones: Array.isArray(created.milestones) ? created.milestones : [],
    };
    setProjects(prev => [...prev, normalizedCreated]);
    setIsCreateDialogOpen(false);
  };

  const handleDialogDeleted = (id: string | number) => {
    setProjects(prev => prev.filter(p => String(p.id) !== String(id)));
    setIsEditDialogOpen(false);
    setSelectedProject(null);
  };

  const handleCardClick = (p: any) => {
    setSelectedProject(p);
    setIsEditDialogOpen(true);
  };

  const getProjectsByStatus = (status: Status) => {
    return projects.filter((project) => {
      // accept either already-normalized status or UI strings with hyphen
      const normalize = (s: string) => s.replace("-", "_").toLowerCase();
      return normalize(project.status) === normalize(status);
    });
  };

  async function persistStatus(projectId: string, newStatus: Status, prevStatus: Status) {
    try {
      const res = await fetch(`${API}/projects/${projectId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt.slice(0, 200));
      }
      // Optionally merge server response for consistency
      const updated = await res.json();
      setProjects((prev) =>
        prev.map((p) => (String(p.id) === String(projectId) ? { ...p, status: updated.status ?? newStatus } : p))
      );
    } catch (e: any) {
      // revert on error
      setProjects((prev) =>
        prev.map((p) => (String(p.id) === String(projectId) ? { ...p, status: prevStatus } : p))
      );
      toast({ variant: "destructive", title: "Failed to update status", description: e?.message ?? "" });
    }
  }

  function onDropToColumn(col: Status, ev: DragEvent<HTMLDivElement>) {
    ev.preventDefault();
    const id = ev.dataTransfer.getData("text/plain");
    setDragOverCol(null);
    setDraggingId(null);
    if (!id) return;
    // capture previous status for revert
    let previous: Status | null = null;
    setProjects((prev) =>
      prev.map((p) => (String(p.id) === String(id) ? { ...p, status: col } : p))
    );
    const found = projects.find((p) => String(p.id) === String(id));
    previous = (found?.status?.replace("-", "_").toLowerCase() as Status) || null;
    persistStatus(id, col, (previous || "backlog") as Status);
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Project Board</h2>
        <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          New Project
        </Button>
      </div>

      <div className="flex gap-6 overflow-x-auto pb-2">
        {columns.map((column) => (
          <Card
            key={column.id}
            className={`${column.color} border-0 ${dragOverCol === column.id ? 'ring-2 ring-primary' : ''} w-[360px] shrink-0`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverCol(column.id);
            }}
            onDragLeave={() => {
              setDragOverCol((curr) => (curr === column.id ? null : curr));
            }}
            onDrop={(e) => onDropToColumn(column.id, e)}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span>{column.title}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/60 text-foreground/70">
                  {getProjectsByStatus(column.id).length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {getProjectsByStatus(column.id).map((project) => (
                <div
                  key={project.id}
                  role="button"
                  tabIndex={0}
                  draggable
                  onDragStart={(e) => {
                    setDraggingId(project.id);
                    e.dataTransfer.setData("text/plain", String(project.id));
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  onClick={(e) => {
                    // prevent click if it was a drag
                    if (draggingId) return;
                    handleCardClick(project);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleCardClick(project);
                    }
                  }}
                  className={`cursor-pointer outline-none focus:ring-2 focus:ring-ring rounded-md ${draggingId === project.id ? 'opacity-60' : ''}`}
                >
                  <ProjectCard
                    project={project}
                    pinned={project.is_pinned ?? false}
                    onTogglePin={async () => {
                      try {
                        const res = await fetch(`${API}/projects/${project.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json', ...(authHeaders || {}) },
                          body: JSON.stringify({ is_pinned: !project.is_pinned }),
                        });
                        if (!res.ok) throw new Error(await res.text());
                        const updated = await res.json();
                        setProjects(prev => prev.map(p => String(p.id) === String(project.id) ? { ...p, is_pinned: updated.is_pinned } as any : p));
                      } catch (e: any) {
                        toast({ variant: 'destructive', title: 'Failed to toggle pin', description: e?.message ?? '' });
                      }
                    }}
                    onOpenFinance={() => navigate(`/app/transactions?project_id=${project.id}`)}
                  />
                </div>
              ))}
              <Button
                variant="ghost"
                className="w-full border-2 border-dashed border-muted-foreground/25 h-20 text-muted-foreground hover:border-muted-foreground/50"
                onClick={() => setIsCreateDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Project
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <CreateProjectDialog
        open={isCreateDialogOpen}
        onOpenChange={(open) => {
          setIsCreateDialogOpen(open);
          if (!open) setSelectedProject(null);
        }}
        mode="create"
        onCreated={handleDialogCreated}
      />

      <CreateProjectDialog
        open={isEditDialogOpen}
        onOpenChange={(open) => {
          setIsEditDialogOpen(open);
          if (!open) setSelectedProject(null);
        }}

        project={selectedProject}
        mode="edit"
        onUpdated={(updated) => {
          setProjects(prev => prev.map(p => (String(p.id) === String(updated.id)
            ? {
                ...p,
                title: updated.name ?? updated.title ?? p.title,
                description: updated.description ?? "",
                status: (updated.status ?? p.status) as any,
                priority: updated.priority ?? p.priority ?? null,
                activityHours: Number(updated.completion_percentage ?? p.activityHours ?? 0),
                budget: updated.budget ?? p.budget ?? null,
                agreed_price: updated.agreed_price ?? p.agreed_price ?? null,
                actual_cost: updated.actual_cost ?? p.actual_cost ?? null,
                completion_percentage: updated.completion_percentage ?? p.completion_percentage ?? null,
                is_paid: updated.is_paid ?? p.is_paid ?? false,
                is_pinned: updated.is_pinned ?? p.is_pinned ?? false,
                deadline: updated.deadline ?? p.deadline ?? null,
                milestones: Array.isArray(updated.milestones) ? updated.milestones : p.milestones,
              }
            : p
          )));
        }}
        onDeleted={handleDialogDeleted}
      />
    </div>
  );
}
