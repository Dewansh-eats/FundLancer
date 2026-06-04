import { Card } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

type Project = {
  id: number;
  name: string;
  description?: string | null;
  status: string;
  completion_percentage?: number | string | null;
};

export function PinnedProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get(`/projects?limit=3&pinned=true`);
        const data = (res.data ?? []) as any[];
        const mapped: Project[] = data.map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description ?? "",
          status: p.status ?? "backlog",
          completion_percentage: p.completion_percentage ?? 0,
        }));
        if (!cancelled) setProjects(mapped);
      } catch (e) {
        // ignore quietly on dashboard
      } finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Pinned Projects</h3>
        <button className="text-sm text-muted-foreground hover:text-foreground" onClick={() => navigate('/app/projects')}>
          See all
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {loading && (
          <>
            <Skeleton className="h-[150px] rounded-2xl" />
            <Skeleton className="h-[150px] rounded-2xl" />
            <Skeleton className="h-[150px] rounded-2xl" />
          </>
        )}
        {projects.length === 0 && (
          <Card className="p-6 bg-muted/20 border-dashed border-2 border-muted col-span-1 md:col-span-3">
            <div className="text-center text-muted-foreground">No pinned projects. Pin some on the Projects page.</div>
          </Card>
        )}
        {projects.map((project) => {
          const progress = Number(project.completion_percentage ?? 0);
          return (
            <Card key={project.id} className="p-6 bg-overview-card text-overview-card-foreground cursor-pointer" onClick={() => navigate('/app/projects')}>
              <div className="mb-4">
                <h4 className="font-semibold text-lg mb-2">{project.name}</h4>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-2 h-2 bg-overview-card-foreground/60 rounded-full"></div>
                  <span className="text-sm opacity-80 capitalize">{String(project.status).replace('_',' ')}</span>
                </div>
                <p className="text-sm opacity-70 leading-relaxed line-clamp-3">{project.description}</p>
              </div>

              <div className="mt-auto">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs opacity-60">Progress</span>
                  <span className="text-xs opacity-60">{progress}%</span>
                </div>
                <div className="w-full bg-overview-card-foreground/20 rounded-full h-1">
                  <div
                    className="bg-overview-card-foreground/60 h-1 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 mt-4">
                <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); navigate('/app/projects'); }}>Open</Button>
                <Button size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/app/transactions?project_id=${project.id}`); }}>Finance</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
