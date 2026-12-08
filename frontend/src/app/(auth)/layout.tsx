import React from "react";
import { GraduationCap } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F7F8F4] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#185C4A] text-white shadow-md">
          <GraduationCap className="h-7 w-7 text-emerald-200" />
        </div>
        <h1 className="mt-3 text-xl font-bold tracking-tight text-[#26332F]">
          AI-Driven NBA Readiness System
        </h1>
        <p className="mt-1 text-xs text-[#78847F] uppercase tracking-wider font-semibold">
          Department of AIML • Virtual NBA Inspection Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-sm border border-[#E3E7DE] sm:rounded-xl sm:px-10">
          {children}
        </div>
        <div className="mt-6 text-center text-xs text-[#78847F]">
          Internal Academic Accreditation Platform • Tier-I UG Compliance
        </div>
      </div>
    </div>
  );
}

