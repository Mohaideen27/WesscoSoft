export interface Task {
  id: number;
  topicId: number;
  title: string;
  completed: boolean;
}

export interface CreateTaskInput {
  topicId: number;
  title: string;
  completed: boolean;
}

export interface UpdateTaskInput {
  id: number;
  title: string;
  completed: boolean;
}
