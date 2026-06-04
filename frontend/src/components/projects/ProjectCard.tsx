import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Link, Shield, Pin } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  // optional extended fields for richer card display
  completion_percentage?: number | null;
  budget?: number | null;
  agreed_price?: number | null;
  actual_cost?: number | null;
  is_paid?: boolean;
  deadline?: string | null;
}

interface ProjectCardProps {
  project: Project;
  pinned?: boolean;
  onTogglePin?: () => void;
  onOpenFinance?: () => void;
}

export function ProjectCard({ project, pinned = false, onTogglePin, onOpenFinance }: ProjectCardProps) {
  const statusClass = (s: string) => {
    const v = (s || '').toLowerCase();
    if (v.includes('in_progress')) return 'bg-blue-100 text-blue-800';
    if (v.includes('review')) return 'bg-yellow-100 text-yellow-800';
    if (v.includes('completed')) return 'bg-green-100 text-green-800';
    return 'bg-slate-100 text-slate-800';
  };

  const priorityClass = (p?: string | null) => {
    const v = (p || '').toLowerCase();
    if (v === 'urgent') return 'bg-red-200 text-red-900';
    if (v === 'high') return 'bg-red-100 text-red-800';
    if (v === 'medium') return 'bg-amber-100 text-amber-800';
    if (v === 'low') return 'bg-emerald-100 text-emerald-800';
    return 'bg-slate-100 text-slate-800';
  };

  const progress = typeof project.completion_percentage === 'number' ? Number(project.completion_percentage) : undefined;
  const dueSoon = project.deadline ? (new Date(project.deadline).getTime() - Date.now()) < 3 * 24 * 60 * 60 * 1000 : false;

  return (
    <Card className="bg-background border shadow-sm hover:shadow-md transition-shadow relative">
      <CardHeader className="pb-2 pr-10">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium text-sm">{project.title}</h3>
          <span className={`text-[10px] px-2 py-0.5 rounded-full whitespace-nowrap ${statusClass(project.status)}`}>
            {String(project.status).replace('_', ' ')}
          </span>
        </div>
        {onTogglePin && (
          <button
            aria-label={pinned ? 'Unpin project' : 'Pin project'}
            title={pinned ? 'Unpin project' : 'Pin project'}
            onClick={(e) => { e.stopPropagation(); onTogglePin?.(); }}
            className={`absolute top-2 right-2 p-1 rounded-md hover:bg-muted ${pinned ? 'text-primary' : 'text-muted-foreground'}`}
          >
            <Pin className={`h-4 w-4 ${pinned ? 'fill-current' : ''}`} />
          </button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {project.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {project.description}
          </p>
        )}

        {typeof progress === 'number' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">Progress</span>
              <span className="text-[10px] text-muted-foreground">{Math.max(0, Math.min(100, progress)).toFixed(0)}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-muted">
              <div
                className="h-1.5 rounded-full bg-primary transition-all"
                style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-1">
          {project.priority && (
            <Badge variant="secondary" className={`text-xs ${priorityClass(project.priority)} border-none`}>
              {String(project.priority).charAt(0).toUpperCase() + String(project.priority).slice(1)}
            </Badge>
          )}
          {project.activityHours > 0 && (
            <Badge variant="secondary" className="text-xs">
              <Clock className="h-3 w-3 mr-1" />
              {project.activityHours}h
            </Badge>
          )}
          {project.links.length > 0 && (
            <Badge variant="secondary" className="text-xs">
              <Link className="h-3 w-3 mr-1" />
              {project.links.length}
            </Badge>
          )}
          {project.hasSecureNotes && (
            <Badge variant="secondary" className="text-xs">
              <Shield className="h-3 w-3" />
            </Badge>
          )}
          {typeof project.budget === 'number' && (
            <Badge variant="secondary" className="text-xs">Budget {Number(project.budget).toFixed(0)} {((typeof window!== 'undefined' && localStorage.getItem('settings.preferences.currency')) || 'INR')}</Badge>
          )}
        </div>

        {project.reminders.length > 0 && (
          <div className="space-y-1">
            {project.reminders.slice(0, 2).map((reminder, index) => (
              <div key={index} className="text-xs bg-muted p-1 rounded">
                {reminder}
              </div>
            ))}
            {project.reminders.length > 2 && (
              <p className="text-xs text-muted-foreground">
                +{project.reminders.length - 2} more reminders
              </p>
            )}
          </div>
        )}

        {onOpenFinance && (
          <div className="pt-1 flex justify-end">
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={(e) => { e.stopPropagation(); onOpenFinance?.(); }}
            >
              Finance
            </Button>
          </div>
        )}

        {project.deadline && (
          <div className={`text-[10px] ${dueSoon ? 'text-red-600' : 'text-muted-foreground'}`}>Due {new Date(project.deadline).toLocaleDateString()}</div>
        )}
      </CardContent>
    </Card>
  );
}
