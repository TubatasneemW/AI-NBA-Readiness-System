import React from "react";
import { User } from "@/types/auth";
import { GraduationCap, Calendar, Building2, ShieldCheck } from "lucide-react";

interface WelcomeSectionProps {
  user: User | null;
  academicYear?: string;
  department?: string;
  academicYears?: { id: string; name: string }[];
  selectedAyId?: string;
  onSelectAcademicYear?: (id: string) => void;
}

export const WelcomeSection: React.FC<WelcomeSectionProps> = ({
  user,
  academicYear = "2026–2027",
  department = "Artificial Intelligence and Machine Learning (AIML)",
  academicYears = [],
  selectedAyId,
  onSelectAcademicYear,
}) => {
  const roleName = user?.roles?.includes("HOD")
    ? "Head of Department (HOD)"
    : "Faculty Member";

  const facultyName =
    user?.faculty_profile?.full_name ||
    user?.email?.split("@")[0] ||
    "Academic Colleague";

  return (
    <div className="rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#438F83]">
            <GraduationCap className="h-4 w-4" />
            <span>Digital Twin For Virtual NBA Inspection</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#26332F]">
            Welcome back, {facultyName}
          </h2>
          <p className="mt-1 text-xs text-[#78847F] max-w-2xl leading-relaxed">
            Monitor NBA Tier-I UG accreditation readiness, audit trail compliance,
            evidence verification, and deterministic marks calculations across Criteria 3 to 6.
          </p>
        </div>

        {/* Metadata Badges & Academic Year Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3 py-2 text-xs">
            <Building2 className="h-4 w-4 text-[#185C4A]" />
            <div>
              <div className="text-[10px] uppercase font-bold text-[#78847F]">Department</div>
              <div className="font-semibold text-[#26332F]">{department}</div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] px-3 py-2 text-xs">
            <Calendar className="h-4 w-4 text-[#185C4A]" />
            <div>
              <div className="text-[10px] uppercase font-bold text-[#78847F]">Academic Year</div>
              {academicYears.length > 1 && onSelectAcademicYear ? (
                <select
                  value={selectedAyId}
                  onChange={(e) => onSelectAcademicYear(e.target.value)}
                  className="bg-transparent font-semibold text-[#26332F] text-xs focus:outline-none cursor-pointer"
                >
                  {academicYears.map((ay) => (
                    <option key={ay.id} value={ay.id}>
                      {ay.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="font-semibold text-[#26332F]">{academicYear}</div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#C2DFD7] bg-[#EAF3EF] px-3 py-2 text-xs">
            <ShieldCheck className="h-4 w-4 text-[#185C4A]" />
            <div>
              <div className="text-[10px] uppercase font-bold text-[#185C4A]">Access Role</div>
              <div className="font-semibold text-[#185C4A]">{roleName}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
