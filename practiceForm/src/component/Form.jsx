import React from "react";
import { Button } from "@/components/ui/button";
const Form = () => {
  return (
    <div className="text-black">
      <form action="">
        <label>user name</label>
        <input type="text" />
        <label>password</label>
        <input type="password" />
        <Button>Login</Button>
        <a href="">forgot password</a>
      </form>
    </div>
  );
};

export default Form;
