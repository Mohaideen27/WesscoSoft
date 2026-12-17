import { useMutation, useQueryClient } from "@tanstack/react-query";

import { addUser } from "../api";

import React from "react";

const AddUser = () => {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: addUser,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["users"],
      });
    },
  });
  const handleAdduser = () => {
    mutation.mutate({
      name: "John",
      email: "john@gmail.com",
    });
  };
  return (
    <div>
      <div>
        <button onClick={handleAdduser} disabled={mutation.isPending}>
          {mutation.isPending ? "Adding..." : "Add User"}
        </button>
        {mutation.isError && <p>{mutation.error.message}</p>}
        {mutation.isSuccess && <p>User Added successfully</p>}
      </div>
    </div>
  );
};

export default AddUser;
