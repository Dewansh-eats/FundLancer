import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Play, Pause, Square, Clock, Trash2 } from "lucide-react";

interface ActivityEntry {
  id: string;
  title: string;
  description: string;
  project: string;
  duration: number; // in minutes
  date: string;
  type: "manual" | "tracked";
}

export function ActivityLogbook() {
  const [activities, setActivities] = useState<ActivityEntry[]>([]);

  const [isTracking, setIsTracking] = useState(false);
  const [currentSession, setCurrentSession] = useState<{
    startTime: Date | null;
    project: string;
    title: string;
  }>({
    startTime: null,
    project: "",
    title: ""
  });

  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    const saved = localStorage.getItem("tracking");
    if (saved) {
      const parsed = JSON.parse(saved);
      const start = new Date(parsed.startTime);
      setCurrentSession({
        startTime: start,
        title: parsed.title,
        project: parsed.project
      });
      setElapsedTime(Math.floor((Date.now() - start.getTime()) / 1000));
      setIsTracking(true);
    }
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTracking && currentSession.startTime) {
      interval = setInterval(() => {
        const now = new Date();
        const diff = Math.floor((now.getTime() - currentSession.startTime!.getTime()) / 1000);
        setElapsedTime(diff);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTracking, currentSession.startTime]);

  const formatElapsed = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const [newActivity, setNewActivity] = useState({
    title: "",
    description: "",
    project: "",
    duration: "",
    date: new Date().toISOString().split('T')[0]
  });

  const [projects, setProjects] = useState<{ id: number; name: string }[]>([]);

  const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

  const fetchActivities = async () => {
    const token = localStorage.getItem("access_token");
    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    try {
      const res = await fetch(`${API}/activities/`, { headers });
      if (!res.ok) throw new Error("Failed to fetch activities");
      const data = await res.json();
      const activitiesWithNames = data.map((a: any) => {
        const projectName = projects.find(p => p.id === a.project_id)?.name ?? "Unknown";
        return {
          id: a.activity_id?.toString() ?? a.id?.toString() ?? crypto.randomUUID(),
          title: a.description,
          description: a.description,
          project: projectName,
          duration: Math.round(parseFloat(a.hours_logged) * 60),
          date: a.activity_date,
          type: "manual",
        };
      });

      setActivities(activitiesWithNames);
    } catch (err) {
      console.error("Error fetching activities:", err);
    }
  };

  useEffect(() => {
    const fetchProjects = async () => {
      const token = localStorage.getItem("access_token");
      const headers: HeadersInit = {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      try {
        const res = await fetch(`${API}/projects/`, { headers });
        const projectList = await res.json();
        setProjects(projectList);
      } catch (err) {
        console.error("Error fetching projects:", err);
      }
    };
    fetchProjects();
  }, []);

  useEffect(() => {
    if (projects.length > 0) {
      fetchActivities();
    }
  }, [projects]);

  const startTracking = () => {
    if (currentSession.project && currentSession.title) {
      localStorage.setItem("tracking", JSON.stringify({
        startTime: new Date().toISOString(),
        title: currentSession.title,
        project: currentSession.project
      }));
      setCurrentSession({
        ...currentSession,
        startTime: new Date()
      });
      fetchActivities(); // обновляем список сразу после запуска
      setIsTracking(true);
    }
  };

  const stopTracking = async () => {
    if (currentSession.startTime) {
      const duration = Math.round((Date.now() - currentSession.startTime.getTime()) / 60000);
      try {
        const token = localStorage.getItem("access_token");
        const headers: HeadersInit = {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        const payload = {
          project_id: parseInt(currentSession.project),
          description: currentSession.title,
          hours_logged: duration / 60,
          activity_date: new Date().toISOString().split('T')[0],
          category: "General",
          is_billable: false
        };

        const res = await fetch(`${API}/activities/`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error("Failed to log tracked activity");
        const newActivity = await res.json();
        setActivities((prev) => [
          {
            id: newActivity.activity_id?.toString() ?? crypto.randomUUID(),
            title: newActivity.description,
            description: newActivity.description,
            project: projects.find(p => p.id === newActivity.project_id)?.name ?? "Unknown",
            duration: Math.round(parseFloat(newActivity.hours_logged) * 60),
            date: newActivity.activity_date,
            type: "tracked",
          },
          ...prev,
        ]);
        await fetchActivities();
      } catch (err) {
        console.error("Error logging tracked activity:", err);
      }
    }
    setIsTracking(false);
    setCurrentSession({ startTime: null, project: "", title: "" });
    setElapsedTime(0);
    localStorage.removeItem("tracking");
  };

  const addManualActivity = async () => {
    if (newActivity.title && newActivity.project && newActivity.duration) {
      const token = localStorage.getItem("access_token");
      const headers: HeadersInit = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const payload = {
        project_id: parseInt(newActivity.project),
        description: newActivity.description || newActivity.title,
        hours_logged: parseFloat(newActivity.duration) / 60,
        activity_date: newActivity.date,
        category: "General",
        is_billable: false
      };

      try {
        const res = await fetch(`${API}/activities/`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("Failed to add activity");
        const added = await res.json();
        setActivities((prev) => [
          {
            id: added.activity_id?.toString() ?? crypto.randomUUID(),
            title: added.description,
            description: added.description,
            project: projects.find(p => p.id === added.project_id)?.name ?? "Unknown",
            duration: Math.round(parseFloat(added.hours_logged) * 60),
            date: added.activity_date,
            type: "manual",
          },
          ...prev,
        ]);
      } catch (err) {
        console.error("Error creating activity:", err);
      }

      setNewActivity({
        title: "",
        description: "",
        project: "",
        duration: "",
        date: new Date().toISOString().split('T')[0]
      });
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  // --- handleDeleteActivity function ---
  const handleDeleteActivity = async (id: string) => {
    const token = localStorage.getItem("access_token");
    const headers: HeadersInit = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    try {
      const res = await fetch(`${API}/activities/${id}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) throw new Error("Failed to delete activity");
      setActivities((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error("Error deleting activity:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Activity Logbook</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Time Tracker */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Time Tracker
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Project</label>
              <Select
                value={currentSession.project}
                onValueChange={(value) => setCurrentSession({...currentSession, project: value})}
                disabled={isTracking}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>{project.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Activity</label>
              <Input
                value={currentSession.title}
                onChange={(e) => setCurrentSession({...currentSession, title: e.target.value})}
                placeholder="What are you working on?"
                disabled={isTracking}
              />
            </div>

            <div className="flex gap-2">
              {!isTracking ? (
                <Button onClick={startTracking} className="flex-1 gap-2" disabled={!currentSession.project || !currentSession.title}>
                  <Play className="h-4 w-4" />
                  Start
                </Button>
              ) : (
                <>
                  <Button variant="outline" className="flex-1 gap-2">
                    <Pause className="h-4 w-4" />
                    Pause
                  </Button>
                  <Button onClick={stopTracking} variant="destructive" className="flex-1 gap-2">
                    <Square className="h-4 w-4" />
                    Stop
                  </Button>
                </>
              )}
            </div>

            {isTracking && currentSession.startTime && (
              <div className="text-center p-4 bg-muted rounded">
                <p className="text-sm text-muted-foreground">Tracking time for</p>
                <p className="font-medium">{currentSession.title}</p>
                <p className="text-sm text-muted-foreground">{projects.find(p => p.id.toString() === currentSession.project)?.name || "Unknown"}</p>
                <p className="text-sm font-mono text-primary mt-1">{formatElapsed(elapsedTime)}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Manual Entry */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Log Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input
                value={newActivity.title}
                onChange={(e) => setNewActivity({...newActivity, title: e.target.value})}
                placeholder="Activity title"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Project</label>
              <Select value={newActivity.project} onValueChange={(value) => setNewActivity({...newActivity, project: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>{project.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Duration (minutes)</label>
              <Input
                type="number"
                value={newActivity.duration}
                onChange={(e) => setNewActivity({...newActivity, duration: e.target.value})}
                placeholder="120"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Date</label>
              <Input
                type="date"
                value={newActivity.date}
                onChange={(e) => setNewActivity({...newActivity, date: e.target.value})}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                value={newActivity.description}
                onChange={(e) => setNewActivity({...newActivity, description: e.target.value})}
                placeholder="Optional description"
                rows={2}
              />
            </div>

            <Button onClick={addManualActivity} className="w-full">
              Add Activity
            </Button>
          </CardContent>
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Activities</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {activities.map((activity) => (
                <div key={activity.id} className="p-3 border rounded-lg space-y-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-sm">{activity.title}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-700 px-2 py-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteActivity(activity.id);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <Badge variant={activity.type === "tracked" ? "default" : "secondary"} className="text-xs">
                      {formatDuration(activity.duration)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{activity.project}</p>
                  {activity.description && (
                    <p className="text-xs text-muted-foreground">{activity.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{activity.date}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
