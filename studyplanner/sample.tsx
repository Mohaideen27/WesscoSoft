
import { useEffect, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";

import {
  getSubjects,
  addSubject,
  updateSubject,
  deleteSubject,
  getTasks,
  addTask,
  updateTask,
  deleteTask,
} from "./api";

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

interface TaskInput {
  title: string;
  subjectId: string;
  dueDate: string;
  priority: Priority;
  estimatedMinutes: number;
}

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

const buttonClass =
  "rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "rounded-xl bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200";

const smallButton =
  "rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100";

const dangerButton =
  "rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100";

function App() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  const [subjectName, setSubjectName] = useState("");
  const [editingSubjectId, setEditingSubjectId] =
    useState<string | number | null>(null);

  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [estimatedMinutes, setEstimatedMinutes] = useState(30);
  const [editingTaskId, setEditingTaskId] =
    useState<string | number | null>(null);

  const [search, setSearch] = useState("");
  const [filterSubject, setFilterSubject] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterPriority, setFilterPriority] = useState("All");

  const [error, setError] = useState("");

  const loadData = async (): Promise<void> => {
    try {
      setError("");

      const subjectData: Subject[] = await getSubjects();
      const taskData: Task[] = await getTasks();

      setSubjects(subjectData);
      setTasks(taskData);
    } catch {
      setError("Cannot connect to backend. Please start JSON Server.");
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  // Dashboard statistics
  const totalSubjects = subjects.length;

  const completedTasks = tasks.filter(
    (task) => task.status === "Completed"
  ).length;

  const pendingTasks = tasks.filter(
    (task) => task.status === "Pending"
  ).length;

  const progress =
    tasks.length === 0
      ? 0
      : Math.round((completedTasks / tasks.length) * 100);

  // Subject submit
  const handleSubjectSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    const name = subjectName.trim();

    if (!name) {
      alert("Please enter a subject name.");
      return;
    }

    try {
      if (editingSubjectId !== null) {
        await updateSubject(editingSubjectId, { name });
      } else {
        await addSubject({
          name,
          color: "#6366f1",
        });
      }

      setSubjectName("");
      setEditingSubjectId(null);

      await loadData();
    } catch {
      alert("Unable to save subject.");
    }
  };
  
  const handleEditSubject = (subject: Subject): void => {
    setSubjectName(subject.name);
    setEditingSubjectId(subject.id);
  };

  const handleDeleteSubject = async (
    id: string | number
  ): Promise<void> => {
    const relatedTasks = tasks.filter(
      (task) => String(task.subjectId) === String(id)
    );

    if (relatedTasks.length > 0) {
      alert("Delete or move this subject's tasks before deleting it.");
      return;
    }

    if (!window.confirm("Are you sure you want to delete this subject?")) {
      return;
    }

    try {
      await deleteSubject(id);
      await loadData();
    } catch {
      alert("Unable to delete subject.");
    }
  };

  // Task form
  const resetTaskForm = (): void => {
    setTitle("");
    setSubjectId("");
    setDueDate("");
    setPriority("Medium");
    setEstimatedMinutes(30);
    setEditingTaskId(null);
  };

  const handleTaskSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    if (!title.trim() || !subjectId || !dueDate) {
      alert("Please fill in all required task fields.");
      return;
    }

    if (estimatedMinutes < 1 || !Number.isFinite(estimatedMinutes)) {
      alert("Study time must be at least 1 minute.");
      return;
    }

    const taskData: TaskInput = {
      title: title.trim(),
      subjectId,
      dueDate,
      priority,
      estimatedMinutes: Number(estimatedMinutes),
    };

    try {
      if (editingTaskId !== null) {
        await updateTask(editingTaskId, taskData);
      } else {
        await addTask({
          ...taskData,
          status: "Pending",
        });
      }

      resetTaskForm();
      await loadData();
    } catch {
      alert("Unable to save task.");
    }
  };

  const handleEditTask = (task: Task): void => {
    setTitle(task.title);
    setSubjectId(String(task.subjectId));
    setDueDate(task.dueDate);
    setPriority(task.priority);
    setEstimatedMinutes(task.estimatedMinutes);
    setEditingTaskId(task.id);
  };

  const handleToggleStatus = async (task: Task): Promise<void> => {
    const newStatus: Status =
      task.status === "Completed" ? "Pending" : "Completed";

    try {
      await updateTask(task.id, { status: newStatus });
      await loadData();
    } catch {
      alert("Unable to update task status.");
    }
  };

  const handleDeleteTask = async (
    id: string | number
  ): Promise<void> => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await deleteTask(id);
      await loadData();
    } catch {
      alert("Unable to delete task.");
    }
  };

  // Search, filter and sort
  const filteredTasks = tasks
    .filter((task) => {
      const matchesSearch = task.title
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesSubject =
        filterSubject === "All" ||
        String(task.subjectId) === filterSubject;

      const matchesStatus =
        filterStatus === "All" || task.status === filterStatus;

      const matchesPriority =
        filterPriority === "All" || task.priority === filterPriority;

      return (
        matchesSearch &&
        matchesSubject &&
        matchesStatus &&
        matchesPriority
      );
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const getSubjectName = (id: string | number): string => {
    const subject = subjects.find(
      (item) => String(item.id) === String(id)
    );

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
    <div className="min-h-screen bg-gray-50 text-gray-800">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-indigo-600">
              📚 StudyFlow
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Your personal study planner
            </p>
          </div>

          <div className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-600">
            Stay Focused ✨
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8">
        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Dashboard */}
        <section>
          <div className="mb-5">
            <h2 className="text-xl font-bold">Dashboard</h2>
            <p className="text-sm text-gray-500">
              Track your study performance
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total Subjects",
                value: totalSubjects,
                icon: "📚",
                color: "bg-indigo-100",
              },
              {
                label: "Total Tasks",
                value: tasks.length,
                icon: "📝",
                color: "bg-blue-100",
              },
              {
                label: "Pending Tasks",
                value: pendingTasks,
                icon: "⏳",
                color: "bg-amber-100",
              },
              {
                label: "Completed Tasks",
                value: completedTasks,
                icon: "✅",
                color: "bg-green-100",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    {stat.label}
                  </p>
                  <span className={`rounded-xl p-3 ${stat.color}`}>
                    {stat.icon}
                  </span>
                </div>

                <h3 className="mt-4 text-3xl font-bold">
                  {stat.value}
                </h3>
              </div>
            ))}
          </div>
        </section>

        {/* Progress */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Study Progress</h2>
              <p className="mt-1 text-sm text-gray-500">
                Overall completion
              </p>
            </div>

            <span className="text-2xl font-bold text-indigo-600">
              {progress}%
            </span>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-gray-100">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          <p className="mt-3 text-xs text-gray-500">
            {completedTasks} of {tasks.length} tasks completed
          </p>
        </section>

        {/* Forms */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Subject Management */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-bold">
              📚 Manage Subjects
            </h2>

            <form
              onSubmit={handleSubjectSubmit}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                placeholder="Enter subject name"
                value={subjectName}
                onChange={(event: ChangeEvent<HTMLInputElement>) =>
                  setSubjectName(event.target.value)
                }
                className={inputClass}
              />

              <button type="submit" className={buttonClass}>
                {editingSubjectId !== null ? "Update" : "Add Subject"}
              </button>

              {editingSubjectId !== null && (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={() => {
                    setSubjectName("");
                    setEditingSubjectId(null);
                  }}
                >
                  Cancel
                </button>
              )}
            </form>

            <div className="mt-6 space-y-3">
              {subjects.map((subject) => (
                <div
                  key={subject.id}
                  className="flex items-center justify-between rounded-xl bg-gray-50 p-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-full bg-indigo-500" />
                    <span className="font-medium">{subject.name}</span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEditSubject(subject)}
                      className={smallButton}
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteSubject(subject.id)}
                      className={dangerButton}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}

              {subjects.length === 0 && (
                <p className="py-5 text-center text-sm text-gray-400">
                  No subjects added yet.
                </p>
              )}
            </div>
          </div>

          {/* Task Form */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-bold">
              {editingTaskId !== null
                ? "✏️ Edit Task"
                : "➕ Add New Task"}
            </h2>

            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Task Title
                </label>
                <input
                  type="text"
                  placeholder="Example: Learn React Hooks"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(event) => setSubjectId(event.target.value)}
                  className={inputClass}
                  required
                >
                  <option value="">Select Subject</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(event) =>
                      setPriority(event.target.value as Priority)
                    }
                    className={inputClass}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Study Time (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={estimatedMinutes}
                    onChange={(event) =>
                      setEstimatedMinutes(Number(event.target.value))
                    }
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              <button type="submit" className={`${buttonClass} w-full`}>
                {editingTaskId !== null ? "Update Task" : "Add Task"}
              </button>

              {editingTaskId !== null && (
                <button
                  type="button"
                  onClick={resetTaskForm}
                  className={`${secondaryButton} w-full`}
                >
                  Cancel Edit
                </button>
              )}
            </form>
          </div>
        </section>

        {/* Tasks */}
        <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-bold">📝 My Study Tasks</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage and track your study activities
            </p>
          </div>

          {/* Filters */}
          <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              placeholder="🔍 Search tasks..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={inputClass}
            />

            <select
              value={filterSubject}
              onChange={(event) => setFilterSubject(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
            </select>

            <select
              value={filterPriority}
              onChange={(event) => setFilterPriority(event.target.value)}
              className={inputClass}
            >
              <option value="All">All Priorities</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Task List */}
          <div className="space-y-4">
            {filteredTasks.map((task) => (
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
                    <span>📚 {getSubjectName(task.subjectId)}</span>
                    <span>📅 {task.dueDate}</span>
                    <span>⏱️ {task.estimatedMinutes} minutes</span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${getPriorityClass(
                        task.priority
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

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleToggleStatus(task)}
                    className={smallButton}
                  >
                    {task.status === "Completed"
                      ? "Mark Pending"
                      : "Complete"}
                  </button>

                  <button
                    onClick={() => handleEditTask(task)}
                    className={secondaryButton}
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className={dangerButton}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}

            {filteredTasks.length === 0 && (
              <div className="rounded-xl bg-gray-50 py-12 text-center">
                <p className="text-4xl">📭</p>
                <p className="mt-3 font-semibold text-gray-700">
                  No tasks found
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Try adding a task or changing the filters.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-400">
        Made with ❤️ using React, TypeScript & Tailwind CSS
      </footer>
    </div>
  );
}

export default App;
