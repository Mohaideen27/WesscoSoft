
import React from "react";
import { CheckCircle2, GraduationCap } from "lucide-react";

const Footer = (): React.JSX.Element => {
  return (
    <footer
      id="about"
      className="bg-slate-950 px-5 py-10 text-white md:px-8"
    >
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row">

        {/* Logo and brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600">
            <GraduationCap size={23} />
          </div>

          <span className="text-xl font-extrabold">
            StudyPlanner
          </span>
        </div>

        {/* Copyright */}
        <p className="text-center text-sm text-slate-400">
          Make every study session count. © 2026 StudyPlanner.
        </p>

        {/* Tagline */}
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <CheckCircle2 size={16} className="text-violet-400" />
          Learn. Plan. Achieve.
        </div>

      </div>
    </footer>
  );
};

export default Footer;
