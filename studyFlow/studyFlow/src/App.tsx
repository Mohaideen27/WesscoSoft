import Subject from "./components/Subject";
import Tasks from "./components/Tasks";

import type { SubjectType, Task } from "./types/types";

import { getSubject, getTask } from "./api";

import { useCallback, useEffect, useState } from "react";

const App = () => {
  const [subjectData, setSubjectData] = useState<SubjectType[]>([]);
  const [taskData, setTaskData] = useState<Task[]>([]);

  const loadData = useCallback(async () => {
    try {
      const [data, task] = await Promise.all([getSubject(), getTask()]);
      setTaskData(task);
      setSubjectData(data);
    } catch {
      alert("Connect to the database");
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const fetchInitialData = async () => {
      try {
        const [data, task] = await Promise.all([getSubject(), getTask()]);
        if (!ignore) {
          setTaskData(task);
          setSubjectData(data);
        }
      } catch {
        if (!ignore) {
          alert("Connect to the database");
        }
      }
    };

    void fetchInitialData();

    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div>
      <header>
        <h1>Study flow</h1>
      </header>
      <Subject subjectData={subjectData} onRefresh={loadData} />
      <Tasks
        subjectData={subjectData}
        taskData={taskData}
        onRefresh={loadData}
      />
    </div>
  );
};

export default App;
