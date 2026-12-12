import React from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import SubjectManagement from "./components/SubjectManagement";
import Tasks from "./components/Tasks";
import TaskManagement from "./components/TaskManagement";
import NotFound from "./components/NotFound";
import "./App.css";

const App = () => {
  return (
    <div>
      <h1>Study Planner</h1>
      <BrowserRouter>
        <nav>
          <ul className="flex gap-5 font-bold text-blue-500">
            <Link to="/">Tasks</Link>
            <Link to="/subjects">Subjects</Link>
            <Link to="/taskManagement">Task Management</Link>
          </ul>
        </nav>
        <Routes>
          <Route path="/" element={<Tasks />}></Route>
          <Route path="/taskManagement" element={<TaskManagement />}></Route>
          <Route path="/subjects" element={<SubjectManagement />}></Route>
          <Route path="*" element={<NotFound />}></Route>
        </Routes>
      </BrowserRouter>
    </div>
  );
};

export default App;
