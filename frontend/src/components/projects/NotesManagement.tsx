import { useState, useEffect } from "react";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pin, Trash2, Search } from "lucide-react";
import { CreateNoteDialog } from "@/components/notes/CreateNoteDialog";
import { EditNoteDialog } from "@/components/notes/EditNoteDialog";

// API base URL
const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

// Note interface for TypeScript
interface Note {
  id: number;
  title: string;
  content: string;
  project?: string;
  isPinned: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export function NotesManagement() {
  // State variables
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProject, setSelectedProject] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // State for filtered notes
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [pinnedNotes, setPinnedNotes] = useState<Note[]>([]);
  const [regularNotes, setRegularNotes] = useState<Note[]>([]);

  const [projects, setProjects] = useState<{ id: number; name: string }[]>([]);

  // Get JWT token from local storage
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : undefined;

  // Add near the top of the NotesManagement component
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<Note | null>(null);

  const { toast } = useToast();

  // Fetch notes on component mount
  useEffect(() => {
    const fetchNotes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`${API}/notes`, {
          headers: {
            ...(authHeaders || {})
          }
        });
        const contentType = res.headers.get("content-type") || "";
        if (!res.ok || !contentType.includes("application/json")) {
          const text = await res.text();
          throw new Error("Unexpected response: " + text.slice(0, 200));
        }
        const data: Array<{
          note_id: number;
          title: string;
          content: string;
          project_id?: number;
          is_pinned: boolean;
          created_at: string;
          updated_at: string;
        }> = await res.json();

        const loadedNotes = data.map(n => ({
          id: n.note_id,
          title: n.title,
          content: n.content,
          project: n.project_id !== undefined ? String(n.project_id) : "",
          isPinned: n.is_pinned,
          tags: [],
          createdAt: n.created_at,
          updatedAt: n.updated_at
        }));
        setNotes(loadedNotes);

        const fetchProjects = async () => {
          try {
            const res = await fetch(`${API}/projects/`, {
              headers: {
                ...(authHeaders || {}),
              },
            });
            if (!res.ok) throw new Error("Failed to fetch projects");
            const projectData = await res.json();
            // Sort projects alphabetically by name
            const sorted = projectData
              .map((p: any) => ({ id: p.id, name: p.name }))
              .sort((a, b) => a.name.localeCompare(b.name));
            setProjects(sorted);
          } catch (err) {
            console.error("Failed to load projects", err);
          }
        };
        fetchProjects();

      } catch (err: any) {
        setError(err.message || "Failed to load notes");
      } finally {
        setLoading(false);
      }
    };
    fetchNotes();
  }, [token]);

  useEffect(() => {
    const filtered = notes.filter(note => {
      const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesProject = selectedProject === "all" || String(note.project) === selectedProject;
      return matchesSearch && matchesProject;
    });
    setFilteredNotes(filtered);
    setPinnedNotes(filtered.filter(note => note.isPinned));
    setRegularNotes(filtered.filter(note => !note.isPinned));
  }, [notes, searchTerm, selectedProject]);

  // Effect to refilter notes whenever notes, searchTerm or selectedProject changes
  useEffect(() => {
    // Filter notes based on search term and selected project
    const filtered = notes.filter(note => {
      const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesProject = selectedProject === "all" || String(note.project) === selectedProject;

      return matchesSearch && matchesProject;
    });
    setFilteredNotes(filtered);

    // Separate pinned and regular notes
    setPinnedNotes(filtered.filter(note => note.isPinned));
    setRegularNotes(filtered.filter(note => !note.isPinned));
  }, [notes, searchTerm, selectedProject]);

  // Toggle pin/unpin state on backend
  const togglePin = async (noteId: number) => {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    try {
      const res = await fetch(`${API}/notes/${noteId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(authHeaders || {})
        },
        body: JSON.stringify({ is_pinned: !note.isPinned })
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error("Unexpected response: " + text.slice(0, 200));
      }

      const updatedNote = await res.json();
      setNotes(notes.map(n =>
        n.id === noteId
          ? {
              ...n,
              isPinned: updatedNote.is_pinned,
              updatedAt: updatedNote.updated_at
            }
          : n
      ));
    } catch (err: any) {
      console.error("Pin toggle failed:", err);
      setError(err.message || "Failed to toggle pin");
    }
  };

  // Delete note from backend and update UI
  const deleteNote = async (noteId: number) => {
    try {
      const res = await fetch(`${API}/notes/${noteId}`, {
        method: "DELETE",
        headers: {
          ...(authHeaders || {})
        }
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error("Unexpected response: " + text.slice(0, 200));
      }

      // Update UI only if delete was successful
      setNotes(prev => prev.filter(note => note.id !== noteId));
      const deletedNote = notes.find(n => n.id === noteId);
      if (deletedNote) {
        const message = `🗑️ Deleted note: "${deletedNote.title}"`;
        console.log(message);
        toast({
          title: "Note deleted",
          description: message,
          duration: 4000
        });
      }
    } catch (err: any) {
      setError(err.message || "Failed to delete note");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Create Button */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Notes</h2>
        <CreateNoteDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onCreate={(newNote) => {
            const formattedNote: Note = {
              id: newNote.note_id,
              title: newNote.title,
              content: newNote.content,
              project: newNote.project ? String(newNote.project) : "",
              isPinned: newNote.is_pinned,
              tags: [],
              createdAt: newNote.created_at,
              updatedAt: newNote.updated_at,
            };
            setNotes(prev => [formattedNote, ...prev]);
            setSearchTerm(""); // reset search term
            setSelectedProject("all"); // optionally reset filter
            setIsDialogOpen(false); // Close modal
          }}
        />
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 border rounded-md w-full p-2"
          />
        </div>
        <select
          className="px-3 py-2 border rounded-md"
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
        >
          <option value="all">All Projects</option>
          {projects.map((project) => (
            <option key={project.id} value={String(project.id)}>
              {project.name}
            </option>
          ))}
        </select>
      </div>

      {loading && <p>Loading notes...</p>}
      {error && <p className="text-destructive">{error}</p>}

      {/* Pinned Notes */}
      {pinnedNotes.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-medium flex items-center gap-2">
            <Pin className="h-5 w-5" />
            Pinned Notes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pinnedNotes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                onTogglePin={togglePin}
                onDelete={deleteNote}
                onEdit={setNoteToEdit}
                projects={projects}
              />
            ))}
          </div>
        </div>
      )}

      {/* Regular Notes */}
      <div className="space-y-4">
        <h3 className="text-lg font-medium">All Notes</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {regularNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onTogglePin={togglePin}
              onDelete={deleteNote}
              onEdit={setNoteToEdit}
              projects={projects}
            />
          ))}
        </div>
      </div>

      {noteToEdit && (
        <EditNoteDialog
          open={true}
          note={noteToEdit}
          onOpenChange={(open) => {
            if (!open) setNoteToEdit(null);
          }}
          onUpdate={(updatedNote) => {
            setNotes((prev) =>
              prev.map((n) =>
                n.id === updatedNote.note_id
                  ? {
                      ...n,
                      title: updatedNote.title,
                      content: updatedNote.content,
                      isPinned: updatedNote.is_pinned,
                      project: updatedNote.project_id ? String(updatedNote.project_id) : "",
                      updatedAt: updatedNote.updated_at,
                    }
                  : n
              )
            );
            setNoteToEdit(null);
          }}
        />
      )}
    </div>
  );
}

// Single note card component
function NoteCard({
  note,
  onTogglePin,
  onDelete,
  onEdit,
  projects
}: {
  note: Note;
  onTogglePin: (id: number) => void;
  onDelete: (id: number) => void;
  onEdit: (note: Note) => void;
  projects: { id: number; name: string }[];
}) {
  return (
    <div
      className="group cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.98]"
      onClick={() => onEdit(note)}
    >
      <div className="rounded-xl border bg-card shadow-sm transition-shadow group-hover:shadow-md">
        <div className="flex items-start justify-between p-4 border-b">
          <div className="space-y-1">
            <h4 className="text-base font-semibold text-primary">{note.title}</h4>
            {note.project && (
              <p className="text-xs text-muted-foreground italic">
                Project: {projects.find((p) => String(p.id) === note.project)?.name ?? "Unknown"}
              </p>
            )}
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onTogglePin(note.id);
              }}
              className="h-8 w-8"
              title="Pin/Unpin"
            >
              <Pin className={`h-4 w-4 ${note.isPinned ? 'fill-primary text-primary' : 'text-muted-foreground'}`} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(note.id);
              }}
              className="h-8 w-8 text-destructive"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="p-4 space-y-3">
          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {note.tags.map((tag, index) => (
                <Badge key={index} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
          <div className="rounded-md border p-3 bg-background/50 shadow-sm">
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{note.content}</p>
          </div>
          <p className="text-xs text-right text-muted-foreground">
            Updated {new Date(note.updatedAt).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
}
