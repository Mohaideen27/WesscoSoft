import { useEffect, useState } from "react";
import Header from "./components/Header";
import Dashboard from "./components/Dashboard";
import Progress from "./components/Progress";
import SubjectManagement from "./components/SubjectManagement";
import Tasks from "./components/Tasks";

import { getSubjects, getTasks } from "./api";
import type { Subject, Task } from "./types";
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
          <SubjectManagement subjects={subjects} onRefresh={loadData} />
        </section>
        <section>
          <Tasks subjects={subjects} tasks={tasks} onRefresh={loadData} />
        </section>
      </main>
    </div>
  );
};

export default App;
