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
  const [editID, setEditID] = useState<string | number | null>("");
  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const subject = subjectName.trim();
    if (!subject) {
      setEditID(null);
      return;
    }
    try {
      if (!editID) {
        await addSubject({ subject });
      } else {
        await updateSubject(editID, { subject });
      }
      await onRefresh();
      setEditID(null);
      setSubjectName("");
    } catch {
      alert("Unable to add the subject");
    }
  };
  const handleDelete = async (id: string | number) => {
    try {
      await deleteSubject(id);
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
        <button type="submit">{!editID ? "Add Subject" : "Update"}</button>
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
