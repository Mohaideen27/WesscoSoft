import { useState } from "react";

import { addTask, getTask } from "../api";
import type { SubmitEvent } from "react";
import type { SubjectType, Priority, Task } from "../types/types";
interface taskProps {
  subjectData: SubjectType[];
  taskData: Task[];
  onRefresh: () => Promise<void>;
}
const Tasks = ({ subjectData, onRefresh }: taskProps) => {
  const [task, setTask] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [priority, setPriority] = useState<Priority>("High");
  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    if (!task.trim() || !subjectId) {
      alert("Please enter a task and select a subject");
      return;
    }
    e.preventDefault();
    try {
      await addTask({ task, subjectId, priority });
      await onRefresh();
      setTask("");
      setSubjectId("");
      setPriority("High");
    } catch {
      alert("Unable to add task");
    }
  };

  return (
    <section>
      <div>
        <form action="" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Enter the topic"
            value={task}
            onChange={(e) => setTask(e.target.value)}
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="">Select a Subject</option>
            {subjectData.map((subject) => (
              <option value={subject.id}>{subject.subject}</option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <button type="submit">Add task</button>
        </form>
      </div>
      <div>{task}</div>
    </section>
  );
};

export default Tasks;
