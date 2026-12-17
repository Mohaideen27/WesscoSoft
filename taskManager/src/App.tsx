import React from "react";
import { useQuery } from "@tanstack/react-query";

async function fetchUsers() {
  const response = await fetch("https://jsonplaceholder.typicode.com/users");
  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }
  return response.json();
}

const App = () => {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });
  if (isPending) return <p>Loading...</p>;
  if (isError) return <p>{error.message}</p>;
  return (
    <div>
      <h2>Users</h2>
      {data.map((user) => {
        <p key={user.id}>{user.name}</p>;
      })}
    </div>
  );
};

export default App;
