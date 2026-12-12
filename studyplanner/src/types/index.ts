export interface Subject {
  id: string | number;
  name: string;
  color?: string;
}

export type Priority = "Low" | "Medium" | "High";

export type Status = "Pending" | "Completed";

export interface Task {
  id: string | number;
  title: string;
  subjectId: string | number;
  dueDate: string;
  priority: Priority;
  status: Status;
  estimatedMinutes: number;
}

export interface TaskInput {
  title: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
  estimatedMinutes: number;
}
