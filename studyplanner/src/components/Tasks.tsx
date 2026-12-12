import type { Subject, Task, Priority } from "../types";
import { addTask } from "../api";
import { smallButton, dangerButton, secondaryButton } from "../styles/style";

interface Props {
  subjects: Subject[];
  tasks: Task[];
  onRefresh: () => Promise<void>;
}
const Tasks = ({ subjects, tasks, onRefresh }: Props) => {
  const getSubjectName = (id: string | number) => {
    const subject = subjects.find((item) => String(item.id) === String(id));
    return subject ? subject.name : "Unknown Subject";
  };

  const getPriorityClass = (value: Priority): string => {
    switch (value) {
      case "High":
        return "bg-red-100 text-red-700";
      case "Medium":
        return "bg-amber-100 text-amber-700";
      case "Low":
        return "bg-green-100 text-green-700";
    }
  };
  return (
    <>
      <div>
        <h2>My Study Tasks</h2>
        <p>Manage and track your study activities</p>
      </div>
      <div>Filter</div>
      <div className="space-y-4">
        {tasks.map((task) => (
          <div
            key={task.id}
            className="flex flex-col gap-5 rounded-xl border border-gray-100 bg-gray-50 p-5 transition hover:border-indigo-200 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <h3
                className={`break-words text-base font-semibold ${
                  task.status === "Completed"
                    ? "text-gray-400 line-through"
                    : "text-gray-800"
                }`}
              >
                {task.title}
              </h3>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
                <span>{getSubjectName(task.subjectId)}</span>
                <span>{task.dueDate}</span>
                <span>{task.estimatedMinutes} minutes</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityClass(
                    task.priority,
                  )}`}
                >
                  {task.priority} Priority
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    task.status === "Completed"
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {task.status}
                </span>
              </div>
            </div>
            <div>
              <button className={`${smallButton}`}>
                {task.status === "Completed" ? "Mark Pending" : "Complete"}
              </button>
              <button className={`${secondaryButton}`}>Edit</button>
              <button className={`${dangerButton}`}>Delete</button>
            </div>
          </div>
        ))}
      </div>
      {tasks.length === 0 && (
        <div>
          <p>No task found</p>
        </div>
      )}
    </>
  );
};

export default Tasks;
