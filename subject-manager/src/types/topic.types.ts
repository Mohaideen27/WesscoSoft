export interface Topic {
  id: number;
  subjectId: number;
  name: string;
}

export interface CreateTaskInput {
  subjectId: number;
  name: string;
}

export interface UpdateTaskInput {
  id: number;
  subjectId: number;
  name: string;
}
