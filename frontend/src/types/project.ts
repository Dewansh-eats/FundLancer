export type Status = "backlog" | "in_progress" | "review" | "completed";

export interface Project {
  id: string;
  title: string;
  description: string;
  status: Status;
  reminders: string[];
  links: string[];
  hasSecureNotes: boolean;
  activityHours: number;
}