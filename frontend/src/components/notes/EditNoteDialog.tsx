import { useEffect, useState } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

interface EditNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note: {
    id: number;
    title: string;
    content: string;
    project?: string;
    tags?: string[];
  };
  onUpdate: (updatedNote: any) => void;
}

interface Project {
  id: number;
  name: string;
}

export function EditNoteDialog({ open, onOpenChange, note, onUpdate }: EditNoteDialogProps) {
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [project, setProject] = useState(note.project || "");
  const [tags, setTags] = useState(note.tags?.join(", ") || "");
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    if (!open) return;

    const fetchProjects = async () => {
      const token = localStorage.getItem("access_token");
      const headers: HeadersInit = token ? { Authorization: `Bearer ${token}` } : {};
      try {
        const res = await fetch(`${API}/projects/`, { headers });
        const projectList = await res.json();
        const detailed = await Promise.all(
          projectList.map(async (proj: any) => {
            const r = await fetch(`${API}/projects/${proj.id}`, { headers });
            return r.ok ? await r.json() : null;
          })
        );
        setProjects(detailed.filter(Boolean));
      } catch (e) {
        console.error("Error loading projects", e);
      }
    };
    fetchProjects();
  }, [open]);

  const handleUpdate = async () => {
    const token = localStorage.getItem("access_token");
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    const payload = {
      title,
      content,
      type: "note",
      project_id: project ? parseInt(project) : null,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter((t) => t !== ""),
    };

    try {
      const res = await fetch(`${API}/notes/${note.id}`, {
        method: "PATCH",
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to update note");
      const updatedNote = await res.json();
      onUpdate(updatedNote);
      onOpenChange(false);
    } catch (err) {
      console.error("Error updating note", err);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit Note</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Content</Label>
            <Textarea value={content} onChange={(e) => setContent(e.target.value)} rows={5} />
          </div>
          <div className="space-y-2">
            <Label>Project (optional)</Label>
            <select
              value={project}
              onChange={(e) => setProject(e.target.value)}
              className="w-full p-2 border rounded-md"
            >
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Tags (comma-separated)</Label>
            <Input value={tags} onChange={(e) => setTags(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate}>Save Changes</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
