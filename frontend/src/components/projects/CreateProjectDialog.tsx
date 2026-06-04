/// <reference types="vite/client" />
import { useState, useEffect, FormEvent } from "react";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (project: any) => void;
  onUpdated?: (project: any) => void;
  onDeleted?: (id: string | number) => void;
  project?: any; // provided in edit mode
  mode?: "create" | "edit";
}

export function CreateProjectDialog({ open, onOpenChange, onCreated, onUpdated, onDeleted, project, mode = "create" }: CreateProjectDialogProps) {
  const handleDelete = async () => {
    if (mode !== "edit" || !project?.id) return;
    const ok = window.confirm("Delete this project? This action cannot be undone.");
    if (!ok) return;

    try {
      const token = localStorage.getItem("access_token");
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetch(`${API}/projects/${project.id}`, {
        method: "DELETE",
        headers,
      });

      if (!res.ok) {
        let desc = `Failed to delete: ${res.status} ${res.statusText}`;
        try {
          const data = await res.json();
          desc = (data && (data.detail || data.message)) || desc;
        } catch {}
        toast({ variant: "destructive", title: "Delete failed", description: desc });
        return;
      }

      toast({ title: "Project deleted", description: "The project was deleted successfully." });
      try { onDeleted?.(project.id); } catch {}
      onOpenChange(false);
    } catch (e) {
      toast({ variant: "destructive", title: "Delete failed", description: (e as Error).message });
    }
  };
  // Backend enums
  const STATUS_OPTIONS = [
    { label: "Backlog", value: "backlog" },
    { label: "In progress", value: "in_progress" },
    { label: "Review", value: "review" },
    { label: "Completed", value: "completed" },
  ];
  const PRIORITY_OPTIONS = [
    { label: "Low", value: "low" },
    { label: "Medium", value: "medium" },
    { label: "High", value: "high" },
    { label: "Urgent", value: "urgent" },
  ];
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<string>(STATUS_OPTIONS[0].value);
  const [priority, setPriority] = useState<string>(PRIORITY_OPTIONS[0].value);
  const [budget, setBudget] = useState<string>("");
  const [agreed_price, setAgreed_price] = useState<string>("");
  const [actual_cost, setActual_cost] = useState<string>("");
  const [completion_percentage, setCompletion_percentage] = useState<string>("");

  const [errors, setErrors] = useState<{ budget?: string; agreed_price?: string; actual_cost?: string; completion?: string }>({});

  const [is_paid, setIs_paid] = useState<boolean>(false);
  const [deadline, setDeadline] = useState<string>("");
  const [is_pinned, setIs_pinned] = useState<boolean>(false);
  const [milestones, setMilestones] = useState<string>("");

  // Prefill fields in edit mode when dialog opens
  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && project) {
      setName(project.name ?? project.title ?? "");
      setDescription(project.description ?? "");
      setStatus(project.status ?? STATUS_OPTIONS[0].value);
      setPriority(project.priority ?? PRIORITY_OPTIONS[0].value);
      setBudget(project.budget != null ? String(project.budget) : "");
      setAgreed_price(project.agreed_price != null ? String(project.agreed_price) : "");
      setActual_cost(project.actual_cost != null ? String(project.actual_cost) : "");
      setCompletion_percentage(project.completion_percentage != null ? String(project.completion_percentage) : "");
      setIs_paid(Boolean(project.is_paid));
      setDeadline(project.deadline ? String(project.deadline).slice(0, 10) : "");
      setIs_pinned(Boolean(project.is_pinned));
      const ms = Array.isArray(project.milestones)
        ? project.milestones.map((m: any) => m?.title).filter(Boolean).join(", ")
        : "";
      setMilestones(ms);
      setErrors({});
    }
  }, [open, mode, project]);

  const normalizeNumeric = (v: string) => v.replace(/[^0-9.,]/g, "");
  const toFloatOrNull = (v: string) => {
    const s = v.trim();
    if (s === "") return null;
    const n = Number(s.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const toCompletionOrZero = (v: string) => {
    const s = v.trim();
    if (s === "") return 0;
    const n = Number(s.replace(",", "."));
    if (!Number.isFinite(n)) return 0;
    return Math.min(100, Math.max(0, Math.round(n)));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newErrors: typeof errors = {};
    const b = toFloatOrNull(budget);
    const ap = toFloatOrNull(agreed_price);
    const ac = toFloatOrNull(actual_cost);
    const comp = toCompletionOrZero(completion_percentage);

    if (budget && b === null) newErrors.budget = "Enter a valid number";
    if (agreed_price && ap === null) newErrors.agreed_price = "Enter a valid number";
    if (actual_cost && ac === null) newErrors.actual_cost = "Enter a valid number";
    if (completion_percentage && (comp < 0 || comp > 100)) newErrors.completion = "0–100";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const milestonesPayload = milestones
      ? milestones
          .split(",")
          .map((m) => m.trim())
          .filter((m) => m.length > 0)
          .map((title, idx) => ({ title, status: "backlog", order_index: idx }))
      : [];

    const payload = {
      name,
      description,
      status,
      priority,
      budget: b,
      agreed_price: ap,
      actual_cost: ac,
      completion_percentage: comp,
      deadline: deadline ? deadline : null,
      is_paid,
      is_pinned,
      milestones: milestonesPayload,
    };

    try {
      const token = localStorage.getItem("access_token");
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const isEdit = mode === "edit" && project?.id;
      const url = isEdit ? `${API}/projects/${project.id}` : `${API}/projects/`;
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        let created: any = null;
        try {
          created = await res.json();
        } catch {}

        // Notify parent (e.g., Kanban board) for instant UI update
        try {
          if (created) {
            if (mode === "edit") onUpdated?.(created);
            else onCreated?.(created);
          }
        } catch {}

        toast({
          title: mode === "edit" ? "Project updated" : "Project created",
          description: mode === "edit" ? "Changes saved successfully." : "Your project has been created successfully.",
        });

        // Reset form
        setName("");
        setDescription("");
        setStatus(STATUS_OPTIONS[0].value);
        setPriority(PRIORITY_OPTIONS[0].value);
        setBudget("");
        setAgreed_price("");
        setActual_cost("");
        setCompletion_percentage("");
        setErrors({});
        setIs_paid(false);
        setDeadline("");
        setIs_pinned(false);
        setMilestones("");
        onOpenChange(false);
      } else {
        let desc = "An error occurred while creating the project.";
        try {
          const data = await res.json();
          desc = (data && (data.detail || data.message)) || desc;
        } catch {}
        toast({
          variant: "destructive",
          title: "Failed to create project",
          description: desc,
        });
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to create project",
        description: "An unexpected error occurred.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "edit" ? "Edit Project" : "Create New Project"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Info */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Basic Info</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Project Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter project name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter project description"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger id="status">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger id="priority">
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      {PRIORITY_OPTIONS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </section>

          <hr />

          {/* Budget & Pricing */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Budget & Pricing</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="budget">Budget</Label>
                <div className="relative">
                  <Input
                    id="budget"
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9.,]*"
                    value={budget}
                    onChange={(e) => setBudget(normalizeNumeric(e.target.value))}
                    placeholder="e.g. 12 500"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">INR</span>
                </div>
                {errors.budget && <p className="text-sm text-destructive">{errors.budget}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="agreed_price">Agreed Price</Label>
                <div className="relative">
                  <Input
                    id="agreed_price"
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9.,]*"
                    value={agreed_price}
                    onChange={(e) => setAgreed_price(normalizeNumeric(e.target.value))}
                    placeholder="e.g. 15 000"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">INR</span>
                </div>
                {errors.agreed_price && <p className="text-sm text-destructive">{errors.agreed_price}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="actual_cost">Actual Cost</Label>
                <div className="relative">
                  <Input
                    id="actual_cost"
                    type="text"
                    inputMode="decimal"
                    pattern="[0-9.,]*"
                    value={actual_cost}
                    onChange={(e) => setActual_cost(normalizeNumeric(e.target.value))}
                    placeholder="e.g. 4 990"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">INR</span>
                </div>
                {errors.actual_cost && <p className="text-sm text-destructive">{errors.actual_cost}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="completion_percentage">Completion %</Label>
                <div className="relative">
                  <Input
                    id="completion_percentage"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9.,]*"
                    value={completion_percentage}
                    onChange={(e) => setCompletion_percentage(normalizeNumeric(e.target.value))}
                    placeholder="0–100"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                </div>
                {errors.completion && <p className="text-sm text-destructive">{errors.completion}</p>}
              </div>
            </div>
          </section>

          <hr />

          {/* Timeline */}
          <section className="space-y-4">
            <h3 className="text-lg font-semibold">Timeline</h3>
            <div className="space-y-2 max-w-xs">
              <Label htmlFor="deadline">Deadline</Label>
              <Input
                id="deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </section>

          <hr />

          {/* Additional Options */}
          <section className="space-y-6">
            <h3 className="text-lg font-semibold">Additional Options</h3>
            <div className="flex items-center gap-4">
              <input
                id="is_paid"
                type="checkbox"
                checked={is_paid}
                onChange={(e) => setIs_paid(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="is_paid">Paid</Label>
            </div>
            <div className="flex items-center gap-4">
              <input
                id="is_pinned"
                type="checkbox"
                checked={is_pinned}
                onChange={(e) => setIs_pinned(e.target.checked)}
                className="h-4 w-4"
              />
              <Label htmlFor="is_pinned">Pinned</Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="milestones">Milestones (comma separated)</Label>
              <Input
                id="milestones"
                type="text"
                value={milestones}
                onChange={(e) => setMilestones(e.target.value)}
                placeholder="e.g. milestone1, milestone2, milestone3"
              />
            </div>
          </section>

          <div className="flex gap-3 pt-4">
            {mode === "edit" && (
              <Button type="button" variant="destructive" onClick={handleDelete} className="flex-1">
                Delete
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" className="flex-1">
              {mode === "edit" ? "Save Changes" : "Create Project"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
