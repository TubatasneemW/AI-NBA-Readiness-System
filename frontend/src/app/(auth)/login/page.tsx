"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff, Lock, Mail, AlertCircle, Clock, Info } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getErrorMessage } from "@/lib/api/client";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid academic email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean(),
});

type LoginFormData = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionExpired = searchParams.get("session_expired") === "true";
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPendingMsg, setIsPendingMsg] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setErrorMsg(null);
    setIsPendingMsg(false);

    try {
      const user = await login({ email: data.email, password: data.password });
      if (user.status === "ACTIVE") {
        router.push("/dashboard");
      } else if (user.status === "PENDING") {
        setIsPendingMsg(true);
      } else {
        setErrorMsg(`Account status: ${user.status}. Access is restricted.`);
      }
    } catch (err: unknown) {
      const msg = getErrorMessage(err);
      if (msg.toLowerCase().includes("pending approval")) {
        setIsPendingMsg(true);
      } else {
        setErrorMsg(msg);
      }
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-lg font-bold text-[#26332F]">Sign in to your account</h2>
        <p className="mt-1 text-xs text-[#78847F]">
          Enter your faculty or HOD credentials to access the accreditation portal
        </p>
      </div>

      {sessionExpired && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-3 text-xs text-[#9A6B1A]">
          <Info className="h-4 w-4 shrink-0" />
          <span>Your session has expired. Please sign in again.</span>
        </div>
      )}

      {isPendingMsg && (
        <div className="mb-4 rounded-lg border border-[#F4E1BE] bg-[#FDF6E9] p-4 text-xs text-[#9A6B1A]">
          <div className="flex items-center gap-2 font-bold">
            <Clock className="h-4 w-4" />
            <span>Account Pending HOD Approval</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed">
            Your registration has been submitted and is currently awaiting approval by the
            Department HOD or System Administrator. You will be able to access the dashboard once approved.
          </p>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-[#F2C7C4] bg-[#FBEAE9] p-3 text-xs text-[#C65D55]">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
              placeholder="faculty@aiml.edu"
              className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-3 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-[11px] text-[#C65D55]">{errors.email.message}</p>
          )}
        </div>

        {/* Password */}
        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-[#26332F]">
              Password
            </label>
            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="text-[11px] font-medium text-[#185C4A] hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative mt-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#78847F]">
              <Lock className="h-4 w-4" />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              {...register("password")}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#E3E7DE] bg-white py-2 pl-9 pr-10 text-xs text-[#26332F] placeholder-[#9EABA5] focus:border-[#185C4A] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#78847F] hover:text-[#26332F]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-[11px] text-[#C65D55]">{errors.password.message}</p>
          )}
        </div>

        {/* Remember me */}
        <div className="flex items-center">
          <input
            id="rememberMe"
            type="checkbox"
            {...register("rememberMe")}
            className="h-3.5 w-3.5 rounded border-[#E3E7DE] text-[#185C4A] focus:ring-[#185C4A]"
          />
          <label htmlFor="rememberMe" className="ml-2 block text-xs text-[#78847F]">
            Remember my credentials on this machine
          </label>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-[#185C4A] py-2.5 px-4 text-xs font-semibold text-white shadow-xs hover:bg-[#124739] focus:outline-none focus:ring-2 focus:ring-[#185C4A] focus:ring-offset-2 disabled:opacity-50 transition-colors"
        >
          {isSubmitting ? "Authenticating..." : "Sign In to Portal"}
        </button>
      </form>

      {/* Register Link */}
      <div className="mt-6 border-t border-[#E3E7DE] pt-4 text-center">
        <p className="text-xs text-[#78847F]">
          New faculty member?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#185C4A] hover:underline"
          >
            Submit Faculty Self-Registration
          </Link>
        </p>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-xl border border-[#E3E7DE] bg-white p-6 shadow-xl">
            <h3 className="text-sm font-bold text-[#26332F]">Password Recovery Policy</h3>
            <p className="mt-2 text-xs text-[#78847F] leading-relaxed">
              As per institutional accreditation security policies, faculty and HOD password resets must be processed directly by your Department HOD or System Administrator.
            </p>
            <div className="mt-4 rounded-lg bg-[#F7F8F4] p-3 text-xs text-[#26332F]">
              <strong>Department Contact:</strong> hod.aiml@institution.edu
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="rounded-lg bg-[#185C4A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124739]"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingSpinner label="Loading sign-in interface..." />}>
      <LoginForm />
    </Suspense>
  );
}
