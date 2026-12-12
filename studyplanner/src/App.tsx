import React, { useEffect, useState } from "react";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import Progress from "./components/Progress";
import SubjectManagement from "./components/SubjectManagement";
import Tasks from "./components/Tasks";

import { getSubjects, getTasks } from "./api";
interface Subject {
  id: string | number;
  name: string;
  color?: string;
}

type Priority = "Low" | "Medium" | "High";
type Status = "Pending" | "Completed";

interface Task {
  id: string | number;
  title: string;
  subjectId: string | number;
  dueDate: string;
  priority: Priority;
  status: Status;
  estimatedMinutes: number;
}

const App = () => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [error, setError] = useState("");
  const loadData = async (): Promise<void> => {
    try {
      setError("");
      const subjectData: Subject[] = await getSubjects();
      const taskData: Task[] = await getTasks();
      setSubjects(subjectData);
      setTasks(taskData);
    } catch {
      setError("Cannot connect to backend. Please start JSON Server");
    }
  };
  useEffect(() => {
    void loadData();
  }, []);
  return (
    <div>
      <Header />
      <main>
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600  ">
            {error}
          </div>
        )}
          <section>
            <Dashboard />
          </section>
          <section>
            <Progress />
          </section>
          <section>
            <SubjectManagement />
          </section>
          <section>
            <Tasks />
          </section>

      </main>
    </div>
  );
};

export default App;
