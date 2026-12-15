import axios from "axios";
import type { SubjectType, Task } from "./types/types";

const BASE_API_URL = "http://localhost:3000";

export const getSubject = async (): Promise<SubjectType[]> => {
  const response = await axios.get<SubjectType[]>(`${BASE_API_URL}/subjects`);
  return response.data;
};

export const addSubject = async (
  data: Omit<SubjectType, "id">,
): Promise<SubjectType> => {
  const response = await axios.post<SubjectType>(
    `${BASE_API_URL}/subjects`,
    data,
  );
  return response.data;
};
export const deleteSubject = async (id: string | number): Promise<void> => {
  await axios.delete<SubjectType>(`${BASE_API_URL}/subjects/${id}`);
};

export const updateSubject = async (
  id: string | number,
  subject: Partial<SubjectType>,
): Promise<SubjectType> => {
  const response = await axios.patch<SubjectType>(
    `${BASE_API_URL}/subjects/${id}`,
    subject,
  );
  return response.data;
};

// Task API

export const addTask = async (data: Omit<Task, "id">): Promise<Task> => {
  const response = await axios.post<Task>(`${BASE_API_URL}/tasks`, data);
  return response.data;
};

export const getTask = async (): Promise<Task[]> => {
  const response = await axios.get<Task[]>(`${BASE_API_URL}/tasks`);
  return response.data;
};

export const deleteTask = async (id: string | number): Promise<void> => {
  await axios.delete<Task>(`${BASE_API_URL}/tasks/${id}`);
};

export const editTask = async (
  id: number | string,
  data: Partial<Task>,
): Promise<Task> => {
  const response = await axios.patch<Task>(`${BASE_API_URL}/tasks/${id}`, data);
  return response.data;
};
