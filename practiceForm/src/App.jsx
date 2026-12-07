import React from "react";
import Nav from "./component/Nav";
import Form from "./component/Form";
import "./App.css";
const App = () => {
  return (
    <div>
      <div className="app bg-gray-900">
        <Nav />
      </div>
      <Form />
    </div>
  );
};

export default App;
