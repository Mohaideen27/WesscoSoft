import { Navigate, Outlet } from "react-router-dom";
import { getSession } from "../utils/auth";

export default function ProtectedRoute() {
  const user = getSession();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
