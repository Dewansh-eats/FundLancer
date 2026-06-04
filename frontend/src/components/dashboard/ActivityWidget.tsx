import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight } from "lucide-react";

const timeOptions = ["Week", "Month", "Year"];

type Activity = { activity_id: number; activity_date: string; hours_logged: number; description?: string | null; project_id?: number | null };

export function ActivityWidget({ onNew, refreshKey }: { onNew?: () => void; refreshKey?: number | string }) {
  const [selectedTime, setSelectedTime] = useState("Month");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Activity[]>([]);
  const [offset, setOffset] = useState(0); // 0 = current period, -1 = previous, +1 = next (limited)

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const res = await api.get('/activities');
        const list: Activity[] = res.data ?? [];
        if (!cancelled) setItems(list);
      } catch {}
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [refreshKey]);

  const { start, end } = useMemo(() => {
    const now = new Date();
    let start: Date;
    let end: Date;
    if (selectedTime === 'Week') {
      // Start of current week (Mon) then apply offset in weeks
      const d = new Date(now);
      const day = (d.getDay() + 6) % 7; // Monday=0
      d.setDate(d.getDate() - day + offset * 7);
      d.setHours(0, 0, 0, 0);
      start = d;
      end = new Date(start);
      end.setDate(start.getDate() + 6);
      end.setHours(23, 59, 59, 999);
    } else if (selectedTime === 'Month') {
      // Start of current month + offset months
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      start = d;
      end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
    } else {
      // Year
      const d = new Date(now.getFullYear() + offset, 0, 1);
      start = d;
      end = new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999);
    }
    // Never go beyond today for the end bound
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);
    if (end.getTime() > todayEnd.getTime()) end = todayEnd;
    return { start, end };
  }, [selectedTime, offset]);

  const filtered = useMemo(() => {
    const s = start.getTime();
    const e = end.getTime();
    return items
      .filter((a) => {
        const t = new Date(a.activity_date).getTime();
        return t >= s && t <= e;
      })
      .sort((a, b) => new Date(b.activity_date).getTime() - new Date(a.activity_date).getTime());
  }, [items, start, end]);

  const totalHours = useMemo(() => filtered.reduce((sum, a) => sum + Number(a.hours_logged || 0), 0), [filtered]);

  return (
    <Card className="p-6 bg-activity-bg">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Your activity</h3>
        <div className="flex gap-1 bg-background/50 rounded-full p-1">
          {timeOptions.map((option) => (
            <Button
              key={option}
              variant={selectedTime === option ? "default" : "ghost"}
              size="sm"
              onClick={() => setSelectedTime(option)}
              className={`rounded-full px-4 py-1 text-xs ${
                selectedTime === option 
                  ? "bg-foreground text-background" 
                  : "text-foreground/70 hover:text-foreground"
              }`}
            >
              {option}
            </Button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm text-foreground/70">
            {selectedTime === 'Week' && (
              <>
                {start.toLocaleDateString()} – {end.toLocaleDateString()} · {totalHours}h
              </>
            )}
            {selectedTime === 'Month' && (
              <>
                {start.toLocaleString(undefined, { month: 'long', year: 'numeric' })} · {totalHours}h
              </>
            )}
            {selectedTime === 'Year' && (
              <>
                {start.getFullYear()} · {totalHours}h
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              className="p-1 rounded hover:bg-muted"
              onClick={() => setOffset((o) => o - 1)}
              aria-label="Previous period"
              title="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              className="p-1 rounded hover:bg-muted disabled:opacity-50"
              onClick={() => setOffset((o) => o + 1)}
              disabled={offset >= 0} // don't allow going into future
              aria-label="Next period"
              title="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <Button
          className="bg-foreground text-background hover:bg-foreground/90 rounded-full px-6"
          size="sm"
          onClick={() => onNew ? onNew() : navigate('/app/projects?tab=activity')}
        >
          + Log in activity
        </Button>
      </div>

      <div className="space-y-2">
        {loading && (
          <>
            <Skeleton className="h-5 rounded" />
            <Skeleton className="h-5 rounded" />
            <Skeleton className="h-5 rounded" />
          </>
        )}
        {!loading && filtered.length === 0 && (
          <div className="text-sm text-muted-foreground">No recent activity.</div>
        )}
        {!loading && filtered.slice(0, 10).map((a) => (
          <div key={a.activity_id} className="text-sm flex items-center justify-between">
            <div className="truncate max-w-[60%]">{a.description || 'Logged hours'}</div>
            <div className="text-muted-foreground">{new Date(a.activity_date).toLocaleDateString()}</div>
            <div className="font-medium">{a.hours_logged}h</div>
          </div>
        ))}
      </div>
    </Card>
  );
}
