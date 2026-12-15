import { useState } from "react";
import { addSubject, deleteSubject, updateSubject } from "../api";
import type { SubmitEvent } from "react";
import type { SubjectType } from "../types/types";

interface SubjectProps {
  subjectData: SubjectType[];
  onRefresh: () => Promise<void>;
}
const Subject = ({ subjectData, onRefresh }: SubjectProps) => {
  const [subjectName, setSubjectName] = useState("");
  const [editID, setEditID] = useState<string | number | null>(null);

  const resetForm = () => {
    setEditID(null);
    setSubjectName("");
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const subject = subjectName.trim();
    if (!subject) {
      alert("Please enter a subject");
      return;
    }
    try {
      if (editID === null) {
        await addSubject({ subject });
      } else {
        await updateSubject(editID, { subject });
      }
      await onRefresh();
      resetForm();
    } catch {
      alert(
        editID === null
          ? "Unable to add the subject"
          : "Unable to update the subject",
      );
    }
  };

  const handleDelete = async (id: string | number) => {
    try {
      await deleteSubject(id);
      if (editID === id) {
        resetForm();
      }
      await onRefresh();
    } catch {
      alert("Unable to delete");
    }
  };

  return (
    <section>
      <h1>Add Subject</h1>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={subjectName}
          onChange={(e) => setSubjectName(e.target.value)}
          placeholder="Enter the Subject"
        />
        <button type="submit">
          {editID === null ? "Add Subject" : "Update"}
        </button>
        {editID !== null && (
          <button type="button" onClick={resetForm}>
            Cancel
          </button>
        )}
      </form>
      <div>
        {subjectData.map((subject) => (
          <div key={subject.id}>
            <h3>{subject.subject}</h3>
            <div>
              <button
                onClick={() => {
                  setSubjectName(subject.subject);
                  setEditID(subject.id);
                }}
              >
                Edit
              </button>
              <button onClick={() => handleDelete(subject.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default Subject;
