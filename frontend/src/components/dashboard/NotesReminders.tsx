import { Card } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";

type Note = {
  note_id: number;
  title: string;
  content: string;
  due_date?: string | null;
  is_pinned?: boolean;
  created_at: string;
};

export function NotesReminders() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/notes');
        const list: Note[] = (res.data ?? []) as any[];
        if (cancelled) return;
        // take next 3 with due_date or pinned first
        const sorted = list
          .slice()
          .sort((a, b) => {
            const ad = a.due_date ? new Date(a.due_date).getTime() : Infinity;
            const bd = b.due_date ? new Date(b.due_date).getTime() : Infinity;
            return ad - bd;
          })
          .slice(0, 3);
        setNotes(sorted);
      } catch {}
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  const now = Date.now();
  const soonMs = 2 * 24 * 60 * 60 * 1000;

  function isUrgent(n: Note) {
    if (!n.due_date) return false;
    const d = new Date(n.due_date).getTime();
    return d - now <= soonMs;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Notes & Reminders</h3>
        <button className="text-sm text-muted-foreground hover:text-foreground" onClick={() => navigate('/app/projects?tab=notes')}>
          Open all
        </button>
      </div>

      <div className="space-y-4">
        {loading && (
          <>
            <Skeleton className="h-[64px] rounded-xl" />
            <Skeleton className="h-[64px] rounded-xl" />
            <Skeleton className="h-[64px] rounded-xl" />
          </>
        )}
        {notes.map((note) => (
          <Card key={note.note_id} className="p-4 bg-background border border-border cursor-pointer" onClick={() => navigate('/app/projects?tab=notes')}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-medium text-foreground mb-1">{note.title}</h4>
                <p className="text-sm text-muted-foreground line-clamp-2">{note.content}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      isUrgent(note)
                        ? 'bg-foreground text-background'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {note.due_date ? new Date(note.due_date).toLocaleDateString() : 'No due date'}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        ))}

        <Card className="p-6 bg-muted/20 border-dashed border-2 border-muted hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => navigate('/app/projects?tab=notes')}>
          <div className="flex items-center justify-center text-muted-foreground">
            <Plus className="w-5 h-5 mr-2" />
            <span className="font-medium">Add Note</span>
          </div>
        </Card>
      </div>
    </div>
  );
}
