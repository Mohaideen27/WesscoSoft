import { useQuery } from "@tanstack/react-query";
import { fetchUsers } from "../api";

const User = () => {
  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  });
  if (isPending) {
    return <h2>Loading...</h2>;
  }
  if (isError) {
    return <h2>{error.message}</h2>;
  }
  return (
    <div>
      <h1>User List</h1>
      {data.map((user) => (
        <p key={user.id}>{user.name}</p>
      ))}
    </div>
  );
};

export default User;
