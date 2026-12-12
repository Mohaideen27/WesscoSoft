import { useState, type FormEvent } from "react";
import Footer from "./components/Footer";
import {
  BookOpen,
  CalendarDays,
  Clock3,
  GraduationCap,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  Target,
  TrendingUp,
  ArrowRight,
  Sparkles,
  Menu,
} from "lucide-react";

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


const features = [
  {
    icon: CalendarDays,
    title: "Smart Scheduling",
    description:
      "Create personalized study schedules and organize your daily learning routine.",
  },
  {
    icon: Target,
    title: "Goal Tracking",
    description:
      "Set achievable academic goals and track your progress every day.",
  },
  {
    icon: TrendingUp,
    title: "Progress Analytics",
    description:
      "Visualize your study performance and understand your productivity.",
  },
  {
    icon: Clock3,
    title: "Time Management",
    description:
      "Manage your time effectively with focused study sessions and breaks.",
  },
];

function App() {

  return (
    <div className="min-h-screen bg-[#faf9ff] text-slate-900">
      {/* NAVBAR */}
      <header className="sticky top-0 z-50 border-b border-violet-100 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 md:px-8">
          <a href="#home" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600 text-white shadow-lg shadow-violet-200">
              <GraduationCap size={25} />
            </div>

            <span className="text-xl font-extrabold tracking-tight">
              Study<span className="text-violet-600">Planner</span>
            </span>
          </a>

          <div className="hidden items-center gap-3 md:flex">
            <Button variant="ghost" onClick={() => goToAuth("login")}>
              Login
            </Button>

            <Button
              className="rounded-xl bg-violet-600 px-6 hover:bg-violet-700"
              onClick={() => goToAuth("register")}
            >
              Get Started <ArrowRight className="ml-2" size={16} />
            </Button>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            <Menu />
          </Button>
        </div>

        {mobileMenu && (
          <div className="flex flex-col gap-4 border-t bg-white p-5 md:hidden">
            <Button variant="ghost" onClick={() => goToAuth("login")}>
              Login
            </Button>

            <Button
              className="rounded-xl bg-violet-600 px-6 hover:bg-violet-700"
              onClick={() => goToAuth("register")}
            >
              Get Started <ArrowRight className="ml-2" size={16} />
            </Button>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <main id="home" className="relative overflow-hidden">
        <div className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-violet-200/40 blur-3xl" />
        <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 py-5 md:px-8 lg:grid-cols-2 lg:py-28">
          {/* HERO CONTENT */}
          <section>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white px-4 py-2 text-xs font-bold tracking-wide text-violet-700 shadow-sm">
              <Sparkles size={15} />
              YOUR PERSONAL STUDY COMPANION
            </div>

            <h1 className="max-w-2xl text-5xl leading-[1.15] font-extrabold tracking-tight md:text-6xl lg:text-7xl">
              Plan Better.
              <br />
              Study Smarter.
              <br />
              <span className=" from-violet-600 to-indigo-500 bg-clip-text text-transparent">
                Achieve More.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-500 md:text-lg">
              Take control of your learning journey. Organize your timetable,
              manage study tasks, track your progress, and achieve your academic
              goals with StudyPlanner.
            </p>

            {/* TRUST INDICATORS */}
            <div className="mt-12 flex flex-wrap gap-8">
              <div>
                <h3 className="text-2xl font-extrabold text-violet-700">
                  24/7
                </h3>
                <p className="mt-1 text-xs text-slate-500">Access Anytime</p>
              </div>

              <div className="border-l border-violet-200 pl-8">
                <h3 className="text-2xl font-extrabold text-violet-700">
                  100%
                </h3>
                <p className="mt-1 text-xs text-slate-500">Personalized</p>
              </div>

              <div className="border-l border-violet-200 pl-8">
                <h3 className="text-2xl font-extrabold text-violet-700">∞</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Learning Possibilities
                </p>
              </div>
            </div>
          </section>
        </div>
        <Footer />
      </main>
    </div>
  );
}

export default App;
