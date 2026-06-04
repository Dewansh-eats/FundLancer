import { OverviewWidget } from "@/components/dashboard/OverviewWidget";
import { ActivityWidget } from "@/components/dashboard/ActivityWidget";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { NotesReminders } from "@/components/dashboard/NotesReminders";
import { PinnedProjects } from "@/components/dashboard/PinnedProjects";
import { QuickInvoiceDialog } from "@/components/dashboard/QuickInvoiceDialog";
import { QuickActivityDialog } from "@/components/dashboard/QuickActivityDialog";
import { QuickNoteDialog } from "@/components/dashboard/QuickNoteDialog";
import { useState } from "react";
import { Bell, Search, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom"; 
import { useCurrentUser } from "@/hooks/useCurrentUser";

export default function Dashboard() {
  const { user } = useCurrentUser();
  const firstName = (user?.full_name || user?.email || 'there').split(' ')[0];
  const [openInvoice, setOpenInvoice] = useState(false);
  const [openNote, setOpenNote] = useState(false);
  const [openActivity, setOpenActivity] = useState(false);
  const [activityReload, setActivityReload] = useState(0);
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-background">
        <div className="flex items-center justify-between px-8 py-4">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-foreground">Welcome, {firstName}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={() => setOpenNote(true)}>+ Note</Button>
            <Button size="sm" variant="secondary" onClick={() => setOpenInvoice(true)}>+ Invoice</Button>
            <Button variant="ghost" size="icon" className="rounded-full">
              <Bell className="h-5 w-5" />
            </Button>
            <Link to="/app/projects">
              <Button variant="ghost" size="icon" className="rounded-full bg-muted" title="Go to Projects">
                <Search className="h-5 w-5" />
              </Button>
            </Link>
            {/* Profile */}
            <Link to="/app/profile">
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full bg-primary text-primary-foreground"
              >
                <User className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-8">
        <div className="grid grid-cols-12 gap-8">
          {/* Left Column */}
          <div className="col-span-8 space-y-8">
            <OverviewWidget />
            <QuickActions />
            <PinnedProjects />
          </div>

          {/* Right Column */}
          <div className="col-span-4 space-y-8">
            <ActivityWidget onNew={() => setOpenActivity(true)} refreshKey={activityReload} />
            <NotesReminders />
          </div>
        </div>
      </main>

      {/* Quick dialogs */}
      <QuickInvoiceDialog open={openInvoice} onOpenChange={setOpenInvoice} />
      <QuickActivityDialog
        open={openActivity}
        onOpenChange={setOpenActivity}
        onSaved={() => setActivityReload((c) => c + 1)}
      />
      <QuickNoteDialog open={openNote} onOpenChange={setOpenNote} />
    </div>
  );
}
