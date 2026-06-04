import { Card } from "@/components/ui/card";
import { Calculator, FolderPlus, Activity, Receipt } from "lucide-react";
import { Link } from "react-router-dom";

const actions = [
  {
    icon: FolderPlus,
    title: "+ New Project",
    path: "/app/projects?new=1",
    bgColor: "bg-background",
  },
  {
    icon: Receipt,
    title: "+ New Invoice",
    path: "/app/invoices",
    bgColor: "bg-notes-bg",
  },
  {
    icon: Calculator,
    title: "Pricing Lists",
    path: "/app/pricing",
    bgColor: "bg-background",
  },
  {
    icon: Activity,
    title: "Activity Overview",
    path: "/app/projects?tab=activity",
    bgColor: "bg-purple-bg",
  },
];

export function QuickActions() {
  return (
    <div>
      <h3 className="text-lg font-semibold text-foreground mb-4">Quick actions</h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {actions.map((action, index) => {
          const Icon = action.icon;
          return (
            <Link key={index} to={action.path}>
              <Card className={`p-6 ${action.bgColor} hover:scale-105 transition-transform cursor-pointer border-0`}>
                <div className="flex flex-col items-center justify-center text-center min-h-[100px]">
                  <Icon className="w-6 h-6 mb-3 text-foreground/70" />
                  <span className="text-sm font-medium text-foreground">{action.title}</span>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
