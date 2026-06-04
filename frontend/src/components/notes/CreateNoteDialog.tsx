import { useState, useEffect } from "react";
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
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

interface CreateNoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (note: {
    title: string;
    content: string;
    project?: string;
    tags?: string[];
  }) => void;
}

interface Project {
  id: number;
  name: string;
}

export function CreateNoteDialog({ open, onOpenChange, onCreate }: CreateNoteDialogProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [project, setProject] = useState("");
  const [tags, setTags] = useState("");
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    const fetchProjects = async () => {
      const token = typeof window !== "undefined" ? window.localStorage.getItem("access_token") : null;
      const headers: HeadersInit = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      try {
        // First get list of project IDs (you may need to change this route if needed)
        const res = await fetch(`${API}/projects/`, { headers });
        const projectList = await res.json();

        // Fetch detailed project info using the route /projects/{id}
        const detailedProjects = await Promise.all(
          projectList.map(async (proj: any) => {
            const detailRes = await fetch(`${API}/projects/${proj.id}`, { headers });
            if (!detailRes.ok) return null;
            return await detailRes.json();
          })
        );

        setProjects(detailedProjects.filter(Boolean));
      } catch (error) {
        console.error("Failed to load projects", error);
      }
    };

    fetchProjects();
  }, []);

  const handleCreate = async () => {
    if (!title || !content) return;

    const token = typeof window !== "undefined" ? window.localStorage.getItem("access_token") : null;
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
      const response = await fetch(`${API}/notes/`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`Failed to create note: ${response.statusText}`);
      }

      const createdNote = await response.json();
      onCreate(createdNote);
    } catch (error) {
      console.error("Error creating note:", error);
    } finally {
      setTitle("");
      setContent("");
      setProject("");
      setTags("");
      onOpenChange(false); // Ensure modal closes after creating the note
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="default">+ New Note</Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Create New Note</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title"
            />
          </div>
          <div className="space-y-2">
            <Label>Content</Label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note here..."
              rows={5}
            />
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
            <Input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="tag1, tag2, tag3"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>Create</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
