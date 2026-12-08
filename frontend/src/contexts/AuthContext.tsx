"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { FacultyRegisterRequest, LoginRequest, User } from "@/types/auth";
import { getCurrentUserApi, loginApi, registerFacultyApi } from "@/lib/api/auth";
import {
  clearAuth,
  getStoredToken,
  getStoredUser,
  setStoredToken,
  setStoredUser,
} from "@/lib/auth/authUtils";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isPending: boolean;
  login: (credentials: LoginRequest) => Promise<User>;
  register: (payload: FacultyRegisterRequest) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const router = useRouter();

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return null;
    }
    try {
      const currentUser = await getCurrentUserApi();
      setUser(currentUser);
      setStoredUser(currentUser);
      return currentUser;
    } catch {
      clearAuth();
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials: LoginRequest): Promise<User> => {
    setIsLoading(true);
    try {
      const tokenData = await loginApi(credentials);
      setStoredToken(tokenData.access_token);
      const currentUser = await getCurrentUserApi();
      setUser(currentUser);
      setStoredUser(currentUser);
      return currentUser;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (payload: FacultyRegisterRequest): Promise<User> => {
    setIsLoading(true);
    try {
      const newUser = await registerFacultyApi(payload);
      return newUser;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    clearAuth();
    setUser(null);
    router.push("/login");
  };

  const isPending = user?.status === "PENDING";
  const isAuthenticated = !!user && user.status === "ACTIVE";

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        isPending,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
