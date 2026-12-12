import type { FormEvent } from "react";

import { useState } from "react";
import type { Subject } from "../types";
import { addSubject, deleteSubject, updateSubject } from "../api";

interface SubjectManagementProps {
  subjects: Subject[];
  onRefresh: () => Promise<void>;
}

const SubjectManagement = ({ subjects, onRefresh }: SubjectManagementProps) => {
  const [subjectName, setSubjectName] = useState("");
  const [editingId, setEditingId] = useState<string | number | null>(null);
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = subjectName.trim();
    if (!name) {
      setEditingId(null);
      return;
    }

    try {
      if (editingId !== null) {
        await updateSubject(editingId, { name });
      } else {
        await addSubject({
          name,
          color: "#6366f1",
        });
      }
      setSubjectName("");
      await onRefresh();
    } catch {
      alert("Unable to save subject");
    }
  };
  const handleDelete = async (id: string | number) => {
    if (!window.confirm("Delete this subject?")) return;
    try {
      await deleteSubject(id);
      await onRefresh();
    } catch {
      alert("Unable to delete subjects");
    }
  };
  return (
    <>
      <div>
        <h2>Manage Subjects</h2>
        <form onSubmit={handleSubmit} className="flex gap-3">
          <input
            type="text"
            value={subjectName}
            onChange={(event) => setSubjectName(event.target.value)}
            placeholder="Enter subject Name"
            className="flex-1 rounded-xl border p-3"
          />
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-5 text-white"
          >
            {editingId !== null ? "Update" : "Add Subject"}
          </button>
        </form>
        <div className="mt-5 space-y-3">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              className="flex justify-between rounded-xl bg-gray-50 p-4"
            >
              <span>{subject.name}</span>
              <div className="flex gap-2">
                <button
                  className="text-indigo-600"
                  onClick={() => {
                    setSubjectName(subject.name);
                    setEditingId(subject.id);
                  }}
                >
                  Edit
                </button>
                <button
                  className="text-red-600"
                  onClick={() => handleDelete(subject.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default SubjectManagement;
