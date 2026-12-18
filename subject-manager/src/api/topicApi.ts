import { api } from "./api";
import type {
  Topic,
  CreateTopicInput,
  UpdateTopicInput,
} from "../types/topic.types";

export const getTopic = async (): Promise<Topic[]> => {
  const response = await api.get<Topic[]>("/topics");
  return response.data;
};

export const createTopic = async (data: CreateTopicInput): Promise<Topic> => {
  const response = await api.post<Topic>("/topics", data);
  return response.data;
};

export const updateTask = async (data: UpdateTopicInput): Promise<Topic> => {
  const response = await api.put<Topic>(`/topics/${data.id}`, {
    name: data.name,
  });
  return response.data;
};

export const deleteTask = async (id: number): Promise<void> => {
  await api.delete(`/topics/${id}`);
};
