import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KanbanBoard } from "@/components/projects/KanbanBoard";
import { ActivityLogbook } from "@/components/projects/ActivityLogbook";
import { NotesManagement } from "@/components/projects/NotesManagement";
import { LinksLibrary } from "@/components/projects/LinksLibrary";

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const tabFromUrl = searchParams.get("tab") ?? "board";
  const [tab, setTab] = useState(tabFromUrl);

  useEffect(() => {
    setSearchParams({ tab });
    localStorage.setItem("projects-tab", tab);
  }, [tab, setSearchParams]);

  useEffect(() => {
    const saved = localStorage.getItem("projects-tab");
    if (saved && saved !== tab) {
      setTab(saved);
    }
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Projects</h1>

      <Tabs value={tab} onValueChange={setTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="board">Board</TabsTrigger>
          <TabsTrigger value="notes">Notes</TabsTrigger>
          <TabsTrigger value="activity">Activity Logbook</TabsTrigger>
          <TabsTrigger value="links">Links Library</TabsTrigger>
        </TabsList>
        
        <TabsContent value="board" className="space-y-4">
          <KanbanBoard />
        </TabsContent>
        
        <TabsContent value="notes" className="space-y-4">
          <NotesManagement />
        </TabsContent>
        
        <TabsContent value="activity" className="space-y-4">
          <ActivityLogbook />
        </TabsContent>
        
        <TabsContent value="links" className="space-y-4">
          <LinksLibrary />
        </TabsContent>
      </Tabs>
    </div>
  );
}