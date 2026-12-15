export interface SubjectType {
  id: string | number;
  subject: string;
}
export type Status = "Completed" | "Pending";
export type Priority = "High" | "Low" | "Medium";
export interface Task {
  id: string | number;
  task: string;
  subjectId: string | number;
  priority: Priority;
  status: Status;
}
