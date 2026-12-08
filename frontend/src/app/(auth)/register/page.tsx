"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  User,
  Mail,
  Lock,
  BadgeCheck,
  Building2,
  Briefcase,
  Phone,
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { registerFacultyApi } from "@/lib/api/auth";
import { getErrorMessage } from "@/lib/api/client";

const registerSchema = z
  .object({
    full_name: z.string().min(2, "Full name must be at least 2 characters"),
    email: z.string().email("Please provide a valid academic email address"),
    faculty_id: z.string().min(1, "Faculty / Employee ID is required"),
    designation: z.string().min(1, "Designation is required"),
    department: z.string().min(1, "Department is required"),
    contact_number: z.string().optional(),
    password: z.string().min(8, "Password must be at least 8 characters long"),
    confirm_password: z.string().min(8, "Please confirm your password"),
    role: z.literal("FACULTY"),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match",
    path: ["confirm_password"],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [registeredSuccess, setRegisteredSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      faculty_id: "",
      designation: "Assistant Professor",
      department: "Artificial Intelligence and Machine Learning",
      contact_number: "",
      password: "",
      confirm_password: "",
      role: "FACULTY",
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setErrorMsg(null);
    try {
      await registerFacultyApi({
        full_name: data.full_name,
        email: data.email,
        faculty_id: data.faculty_id,
        designation: data.designation,
        department: data.department,
        contact_number: data.contact_number || undefined,
        password: data.password,
      });
      setRegisteredSuccess(true);
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err));
    }
  };

  if (registeredSuccess) {
    return (
      <div className="text-center py-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF3EF] text-[#185C4A]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-lg font-bold text-[#26332F]">
          Registration Submitted Successfully
        </h2>
        <div className="mt-3 rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-4 text-left text-xs text-[#9A6B1A]">
          <div className="flex items-center gap-2 font-bold">
            <Clock className="h-4 w-4" />
            <span>Account Status: PENDING HOD APPROVAL</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed">
            In compliance with NBA governance rules, newly registered faculty accounts must be reviewed and activated by your Department Head (HOD) before portal access is granted.
          </p>
        </div>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg bg-[#185C4A] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#124739]"
          >
            Return to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-bold text-[#26332F]">Faculty Registration</h2>
        <p className="mt-1 text-xs text-[#78847F]">
          Create a faculty member account for the AIML accreditation audit system
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-semibold text-[#26332F]">Full Name</label>
          <div className="relative mt-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
              <User className="h-4 w-4" />
            </div>
            <input
              type="text"
              {...register("full_name")}
              placeholder="Dr. Jane Smith"
              className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
            />
          </div>
          {errors.full_name && (
            <p className="mt-1 text-[11px] text-[#C65D55]">{errors.full_name.message}</p>
          )}
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-[#26332F]">
            Academic Email
          </label>
          <div className="relative mt-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
              <Mail className="h-4 w-4" />
            </div>
            <input
              type="email"
              {...register("email")}
              placeholder="jsmith@aiml.edu"
              className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-[11px] text-[#C65D55]">{errors.email.message}</p>
          )}
        </div>

        {/* Faculty ID & Designation (2 columns) */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#26332F]">Faculty ID</label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
                <BadgeCheck className="h-4 w-4" />
              </div>
              <input
                type="text"
                {...register("faculty_id")}
                placeholder="FAC-AIML-01"
                className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
              />
            </div>
            {errors.faculty_id && (
              <p className="mt-1 text-[11px] text-[#C65D55]">{errors.faculty_id.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F]">Designation</label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
                <Briefcase className="h-4 w-4" />
              </div>
              <select
                {...register("designation")}
                className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
              >
                <option value="Assistant Professor">Assistant Professor</option>
                <option value="Associate Professor">Associate Professor</option>
                <option value="Professor">Professor</option>
                <option value="Adjunct Faculty">Adjunct Faculty</option>
              </select>
            </div>
            {errors.designation && (
              <p className="mt-1 text-[11px] text-[#C65D55]">{errors.designation.message}</p>
            )}
          </div>
        </div>

        {/* Department (AIML Locked) & Contact */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#26332F]">Department</label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
                <Building2 className="h-4 w-4" />
              </div>
              <input
                type="text"
                readOnly
                {...register("department")}
                className="w-full rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] py-2 pl-9 pr-3 text-xs font-medium text-[#26332F] cursor-not-allowed"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F]">
              Contact Phone (Optional)
            </label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
                <Phone className="h-4 w-4" />
              </div>
              <input
                type="tel"
                {...register("contact_number")}
                placeholder="+91 9876543210"
                className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
              />
            </div>
          </div>
        </div>

        {/* Role Selection (Locked to Faculty) */}
        <div>
          <label className="block text-xs font-semibold text-[#26332F]">Role Requested</label>
          <div className="mt-1 flex items-center justify-between rounded-lg border border-[#E3E7DE] bg-[#F7F8F4] p-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#185C4A]">Faculty Member</span>
              <span className="rounded bg-[#EAF3EF] px-2 py-0.5 text-[10px] text-[#185C4A]">
                Default
              </span>
            </div>
            <span className="text-[11px] text-[#78847F]">
              (HOD accounts require administrative provisioning)
            </span>
          </div>
        </div>

        {/* Password & Confirm */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#26332F]">Password</label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                {...register("password")}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-8 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[#78847F] hover:text-[#26332F]"
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-[11px] text-[#C65D55]">{errors.password.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#26332F]">
              Confirm Password
            </label>
            <div className="relative mt-1">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                {...register("confirm_password")}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
              />
            </div>
            {errors.confirm_password && (
              <p className="mt-1 text-[11px] text-[#C65D55]">
                {errors.confirm_password.message}
              </p>
            )}
          </div>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-[#185C4A] py-2.5 px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#124739] focus:outline-none focus:ring-2 focus:ring-[#185C4A] focus:ring-offset-2 disabled:opacity-50 transition-colors"
          >
            {isSubmitting ? "Submitting Registration..." : "Submit Registration for Approval"}
          </button>
        </div>
      </form>

      <div className="mt-6 border-t border-[#E3E7DE] pt-4 text-center">
        <p className="text-xs text-[#78847F]">
          Already have an approved account?{" "}
          <Link href="/login" className="font-semibold text-[#185C4A] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

