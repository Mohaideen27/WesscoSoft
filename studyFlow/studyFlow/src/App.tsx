import Subject from "./components/Subject";
import Tasks from "./components/Tasks";

import type { SubjectType, Task } from "./types/types";

import { getSubject, getTask } from "./api";

import { useEffect, useState } from "react";
const App = () => {
  const [subjectData, setSubjectData] = useState<SubjectType[]>([]);
  const [taskData, setTaskData] = useState<Task[]>([]);
  const loadData = async () => {
    try {
      const data: SubjectType[] = await getSubject();
      const task: Task[] = await getTask();
      setTaskData(task);
      setSubjectData(data);
    } catch {
      alert("connect to the database");
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div>
      <header>
        <h1>Study flow</h1>
      </header>
      <Subject subjectData={subjectData} onRefresh={loadData} />
      <Tasks subjectData={subjectData} taskData={taskData} onRefresh={loadData} />
    </div>
  );
};

export default App;
