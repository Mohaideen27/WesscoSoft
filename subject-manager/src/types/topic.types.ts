export interface Topic {
  id: number;
  subjectId: number;
  name: string;
}

export interface CreateTopicInput {
  subjectId: number;
  name: string;
}

export interface UpdateTopicInput {
  id: number;
  subjectId: number;
  name: string;
}
