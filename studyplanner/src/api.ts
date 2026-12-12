
import axios from "axios";

const API_URL = "http://localhost:3000";

export interface Subject {
  id: string | number;
  name: string;
  color?: string;
}

export interface Task {
  id: string | number;
  title: string;
  subjectId: string | number;
  dueDate: string;
  priority: "Low" | "Medium" | "High";
  status: "Pending" | "Completed";
  estimatedMinutes: number;
}

export const getSubjects = async (): Promise<Subject[]> => {
  const response = await axios.get<Subject[]>(`${API_URL}/subjects`);
  return response.data;
};

export const addSubject = async (
  data: Omit<Subject, "id">
): Promise<Subject> => {
  const response = await axios.post<Subject>(
    `${API_URL}/subjects`,
    data
  );
  return response.data;
};

export const updateSubject = async (
  id: string | number,
  data: Partial<Subject>
): Promise<Subject> => {
  const response = await axios.patch<Subject>(
    `${API_URL}/subjects/${id}`,
    data
  );
  return response.data;
};

export const deleteSubject = async (
  id: string | number
): Promise<void> => {
  await axios.delete(`${API_URL}/subjects/${id}`);
};

export const getTasks = async (): Promise<Task[]> => {
  const response = await axios.get<Task[]>(`${API_URL}/tasks`);
  return response.data;
};

export const addTask = async (
  data: Omit<Task, "id">
): Promise<Task> => {
  const response = await axios.post<Task>(
    `${API_URL}/tasks`,
    data
  );
  return response.data;
};

export const updateTask = async (
  id: string | number,
  data: Partial<Task>
): Promise<Task> => {
  const response = await axios.patch<Task>(
    `${API_URL}/tasks/${id}`,
    data
  );
  return response.data;
};

export const deleteTask = async (
  id: string | number
): Promise<void> => {
  await axios.delete(`${API_URL}/tasks/${id}`);
};
