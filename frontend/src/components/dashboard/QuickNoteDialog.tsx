import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";

type ProjectOpt = { id: number; name: string };

export function QuickNoteDialog({ open, onOpenChange, onSaved }: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved?: (n: any) => void;
}) {
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectOpt[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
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
        title,
        content,
        type: 'note',
        project_id: project_id === "" ? null : project_id,
      } as any;
      const res = await api.post(`/notes`, payload);
      toast({ title: 'Note created' });
      onSaved?.(res.data);
      onOpenChange(false);
      setTitle(""); setContent(""); setProjectId("");
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Save failed', description: e?.message ?? '' });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New Note</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-sm">Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Note title" />
          </div>
          <div>
            <label className="text-sm">Content</label>
            <Textarea rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write your note..." />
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
        </div>
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="flex-1" onClick={save} disabled={!title || !content}>Create</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

