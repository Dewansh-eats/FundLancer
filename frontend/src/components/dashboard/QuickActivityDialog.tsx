import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";

type ProjectOpt = { id: number; name: string };

export function QuickActivityDialog({ open, onOpenChange, onSaved }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved?: (act: any) => void;
}) {
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [activity_date, setActivityDate] = useState(new Date().toISOString().slice(0,10));
  const [hours_logged, setHours] = useState<string>("1");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("work");
  const [is_billable, setBillable] = useState<boolean>(true);
  const [project_id, setProjectId] = useState<number | "">("");

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const rp = await api.get(`/projects`);
        const data = rp.data ?? [];
        setProjects((Array.isArray(data) ? data : []).map((p: any) => ({ id: p.id, name: p.name })));
      } catch {}
    })();
  }, [open]);

  async function save() {
    try {
      const payload = {
        activity_date: new Date(activity_date).toISOString(),
        hours_logged: Number((hours_logged || "0").toString().replace(",", ".")),
        description,
        category,
        is_billable,
        project_id: project_id === "" ? null : project_id,
      };
      const res = await api.post(`/activities`, payload);
      toast({ title: "Activity logged" });
      onSaved?.(res.data);
      onOpenChange(false);
      setDescription(""); setHours("1"); setProjectId("");
    } catch (e: any) {
      toast({ variant: "destructive", title: "Save failed", description: e?.message ?? "" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log Activity</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="text-sm">Date</label>
            <Input type="date" value={activity_date} onChange={(e) => setActivityDate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Hours</label>
            <Input type="number" min={0} step="0.25" value={hours_logged} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Project (optional)</label>
            <select className="w-full p-2 border rounded-md" value={project_id ?? ""} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : "") }>
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm">Category</label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="work, meeting, research" />
          </div>
          <div>
            <label className="text-sm">Description</label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What did you do?" />
          </div>
          <div className="flex items-center gap-2">
            <input id="billable" type="checkbox" checked={is_billable} onChange={(e) => setBillable(e.target.checked)} />
            <label htmlFor="billable" className="text-sm">Billable</label>
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="flex-1" onClick={save} disabled={!hours_logged}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

