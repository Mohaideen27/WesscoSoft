import React from "react";
import { useState } from "react";

const SubjectManagement = () => {
  const [subjectName, setSubjectName] = useState("");
  const handleSubjectSubmit = async (e) => {
    event.preventDefault();
    const name = subjectName.trim();
    if (!name) {
      alert("Please enter a subject name");
      return;
    }
    try {
      await addSubject({
        name,
      });
      setSubjectName("");
    } catch (error) {
      alert("Unable to Save Subject");
    }
  };
  return (
    <div>
      <section className="card">
        <h2>Manage Subjects</h2>
        <form onSubmit={handleSubjectSubmit}>
          <input
            type="text"
            placeholder="Enter subject name"
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
          />
          <button type="submit">Add Subject</button>
        </form>
      </section>
    </div>
  );
};

export default SubjectManagement;
