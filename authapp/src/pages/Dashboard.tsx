import { useNavigate } from "react-router-dom";
import { getSession, logout } from "../utils/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LogOut, User } from "lucide-react";

export default function Dashboard() {
  const navigate = useNavigate();
  const user = getSession();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <nav className="flex items-center justify-between border-b bg-white px-6 py-4">
        <h1 className="text-xl font-bold">My Application</h1>

        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </Button>
      </nav>

      <main className="mx-auto max-w-5xl p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Dashboard
            </CardTitle>
          </CardHeader>

          <CardContent>
            <h2 className="text-2xl font-semibold">
              Welcome, {user?.name}!
            </h2>

            <p className="mt-2 text-muted-foreground">
              You have successfully logged in.
            </p>

            <div className="mt-6 rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-muted-foreground">
                Registered Email
              </p>
              <p className="font-medium">{user?.email}</p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}