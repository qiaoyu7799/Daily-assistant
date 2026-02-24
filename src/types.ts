import { LucideIcon } from "lucide-react";

export interface PlanTask {
  id: string;
  text: string;
  completed: boolean;
  progress: number; // 0-100
  note: string;
}

export interface WorkEntry {
  id: number;
  date: string;
  completed_work: string;
  next_day_plan: string; // JSON string of PlanTask[] or plain text
  blockers: string;
  created_at: string;
}

export interface NavItem {
  label: string;
  icon: LucideIcon;
  id: string;
}
