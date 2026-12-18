import { api } from "./api";

import type {
  Subject,
  CreateSubjectInput,
  UpdateSubjectInput,
} from "../types/subject.types";

export const getSubject = async (): Promise<Subject[]> => {
  const response = await api.get<Subject[]>("/subjects");
  return response.data;
};

export const createSubject = async (
  data: CreateSubjectInput,
): Promise<Subject> => {
  const response = await api.post<Subject>("/subjects", data);
  return response.data;
};

export const updateSubject = async (
  data: UpdateSubjectInput,
): Promise<Subject> => {
  const response = await api.put<Subject>(`/subjects/${data.id}`, {
    name: data.name,
  });
  return response.data;
};

export const deleteSubject = async (id: number): Promise<void> => {
  await api.delete(`/subjects/${id}`);
};
