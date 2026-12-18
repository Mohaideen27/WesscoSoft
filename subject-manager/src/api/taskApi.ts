import { api } from "./api";
import type {
  Task,
  CreateTaskInput,
  UpdateTaskInput,
} from "../types/task.types";

export const getTask = async (): Promise<Task[]> => {
  const response = await api.get<Task[]>("/tasks");
  return response.data;
};

export const createTask = async (data: CreateTaskInput): Promise<Task> => {
  const response = await api.post<Task>("/tasks", data);
  return response.data;
};

export const updateTask = async (data: UpdateTaskInput): Promise<Task> => {
  const response = await api.put<Task>(`/tasks/${data.id}`, {
    title: data.title,
    completed: data.completed,
  });
  return response.data;
};

export const deleteTask = async (id: number): Promise<void> => {
  await api.delete(`/tasks/${id}`);
};
