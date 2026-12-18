export interface Subject {
  id: number;
  name: string;
}

export interface CreateSubjectInput {
  name: string;
}

export interface UpdateSubjectInput {
  id: number;
  name: string;
}
