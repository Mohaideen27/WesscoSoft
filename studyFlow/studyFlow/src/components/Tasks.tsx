import { useState } from "react";

import { addTask, deleteTask, editTask } from "../api";
import type { SubmitEvent } from "react";
import type { SubjectType, Priority, Task } from "../types/types";
interface TaskProps {
  subjectData: SubjectType[];
  taskData: Task[];
  onRefresh: () => Promise<void>;
}

const Tasks = ({ subjectData, taskData, onRefresh }: TaskProps) => {
  const [task, setTask] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [priority, setPriority] = useState<Priority>("High");
  const [editId, setEditId] = useState<string | number | null>(null);

  const resetForm = () => {
    setEditId(null);
    setTask("");
    setSubjectId("");
    setPriority("High");
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedTask = task.trim();
    if (!trimmedTask || !subjectId) {
      alert("Please enter a task and select a subject");
      return;
    }
    try {
      if (editId !== null) {
        await editTask(editId, { task: trimmedTask, subjectId, priority });
      } else {
        await addTask({
          task: trimmedTask,
          subjectId,
          priority,
          status: "Pending",
        });
      }
      await onRefresh();
      resetForm();
    } catch {
      alert(editId !== null ? "Unable to update task" : "Unable to add task");
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await deleteTask(id);
      if (editId === id) {
        resetForm();
      }
      await onRefresh();
    } catch {
      alert("Unable to delete the task");
    }
  };

  const handleToggleComplete = async (item: Task) => {
    const nextStatus = item.status === "Completed" ? "Pending" : "Completed";
    try {
      await editTask(item.id, { status: nextStatus });
      await onRefresh();
    } catch {
      alert("Unable to update task status");
    }
  };

  return (
    <section>
      <div>
        <form onSubmit={handleSubmit}>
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
              <option key={subject.id} value={subject.id}>
                {subject.subject}
              </option>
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
          <button type="submit">
            {editId !== null ? "Update task" : "Add task"}
          </button>
          {editId !== null && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </form>
      </div>
      <div>
        {taskData.map((item) => {
          const isCompleted = item.status === "Completed";
          const subjectName = subjectData.find(
            (s) => String(s.id) === String(item.subjectId),
          )?.subject;

          return (
            <div
              key={item.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                marginTop: "8px",
              }}
            >
              <input
                type="checkbox"
                checked={isCompleted}
                aria-label={`Mark ${item.task} as ${isCompleted ? "pending" : "completed"}`}
                onChange={() => handleToggleComplete(item)}
              />
              <span
                style={{
                  textDecoration: isCompleted ? "line-through" : "none",
                  opacity: isCompleted ? 0.6 : 1,
                }}
              >
                {item.task}
              </span>
              {subjectName && <span>({subjectName})</span>}
              <span>{item.priority}</span>
              <span>{item.status ?? "Pending"}</span>
              <button
                onClick={() => {
                  const hasSubject = subjectData.some(
                    (s) => String(s.id) === String(item.subjectId),
                  );
                  setEditId(item.id);
                  setTask(item.task);
                  setSubjectId(hasSubject ? String(item.subjectId) : "");
                  setPriority(item.priority);
                }}
              >
                Edit
              </button>
              <button onClick={() => handleDelete(item.id)}>Delete</button>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default Tasks;
