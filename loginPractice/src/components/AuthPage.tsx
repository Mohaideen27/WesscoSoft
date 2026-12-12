import { useState, type FormEvent } from "react";
import {
  BookOpen,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
} from "lucide-react";
interface FormData {
  name: string;
  email: string;
  password: string;
}

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AuthMode = "login" | "register";

const AuthPage = () => {
  const [activeTab, setActiveTab] = useState<AuthMode>("login");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [form, setForm] = useState<FormData>({
    name: "",
    email: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (activeTab === "login") {
      console.log("Login:", {
        email: form.email,
        password: form.password,
        rememberMe,
      });
      alert("Login form submitted successfully!");
    } else {
      console.log("Register:", form);
      alert("Registration form submitted successfully!");
    }
  };

  const goToAuth = (mode: AuthMode) => {
    setActiveTab(mode);
    document.getElementById("auth")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };
  return (
    <>
      <section id="auth" className="scroll-mt-28">
        <Card className="mx-auto w-full max-w-md overflow-hidden rounded-3xl border-violet-100 bg-white shadow-2xl shadow-violet-200/40">
          <div className="h-2 bg-gradient-to-r from-violet-600 via-purple-500 to-indigo-500" />

          <CardHeader className="items-center px-7 pt-8 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <BookOpen size={28} />
            </div>

            <CardTitle className="text-2xl font-bold">
              {activeTab === "login" ? "Welcome Back!" : "Create Your Account"}
            </CardTitle>

            <CardDescription className="mt-2">
              {activeTab === "login"
                ? "Sign in to continue your learning journey."
                : "Join StudyPlanner and organize your studies."}
            </CardDescription>
          </CardHeader>

          <CardContent className="px-7 pb-8">
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as AuthMode)}
              className="w-full"
            >
              <TabsList className="grid h-12 w-full grid-cols-2 rounded-xl bg-violet-50 p-1">
                <TabsTrigger
                  value="login"
                  className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-violet-700 data-[state=active]:shadow-sm"
                >
                  Login
                </TabsTrigger>

                <TabsTrigger
                  value="register"
                  className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-violet-700 data-[state=active]:shadow-sm"
                >
                  Register
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email Address</Label>

                    <div className="relative">
                      <Mail className="absolute top-3.5 left-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="login-email"
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={handleChange}
                        className="h-12 rounded-xl pl-10 focus-visible:ring-violet-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>

                    <div className="relative">
                      <LockKeyhole className="absolute top-3.5 left-3 h-4 w-4 text-slate-400" />

                      <Input
                        id="login-password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={handleChange}
                        className="h-12 rounded-xl pr-11 pl-10 focus-visible:ring-violet-500"
                        required
                        minLength={6}
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute top-3.5 right-3 text-slate-400 hover:text-violet-600"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="remember"
                        checked={rememberMe}
                        onCheckedChange={(checked) =>
                          setRememberMe(checked === true)
                        }
                      />
                      <Label
                        htmlFor="remember"
                        className="cursor-pointer text-xs font-normal text-slate-500"
                      >
                        Remember me
                      </Label>
                    </div>

                    <a
                      href="#forgot"
                      className="text-xs font-semibold text-violet-600 hover:underline"
                    >
                      Forgot password?
                    </a>
                  </div>

                  <Button
                    type="submit"
                    className="h-12 w-full rounded-xl bg-violet-600 text-base font-semibold hover:bg-violet-700"
                  >
                    Sign In <ArrowRight className="ml-2" size={17} />
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Full Name</Label>
                    <Input
                      id="register-name"
                      type="text"
                      name="name"
                      placeholder="Enter your full name"
                      value={form.name}
                      onChange={handleChange}
                      className="h-12 rounded-xl focus-visible:ring-violet-500"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email Address</Label>

                    <div className="relative">
                      <Mail className="absolute top-3.5 left-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="register-email"
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={handleChange}
                        className="h-12 rounded-xl pl-10 focus-visible:ring-violet-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>

                    <div className="relative">
                      <LockKeyhole className="absolute top-3.5 left-3 h-4 w-4 text-slate-400" />

                      <Input
                        id="register-password"
                        type={showPassword ? "text" : "password"}
                        name="password"
                        placeholder="Create a password"
                        value={form.password}
                        onChange={handleChange}
                        className="h-12 rounded-xl pr-11 pl-10 focus-visible:ring-violet-500"
                        minLength={6}
                        required
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute top-3.5 right-3 text-slate-400 hover:text-violet-600"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff size={17} />
                        ) : (
                          <Eye size={17} />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-400">
                      Use at least 6 characters.
                    </p>
                  </div>

                  <Button
                    type="submit"
                    className="h-12 w-full rounded-xl bg-violet-600 text-base font-semibold hover:bg-violet-700"
                  >
                    Create Account <ArrowRight className="ml-2" size={17} />
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
              <LockKeyhole size={13} />
              Your information is protected.
            </div>
          </CardContent>
        </Card>
      </section>
    </>
  );
};

export default AuthPage;
