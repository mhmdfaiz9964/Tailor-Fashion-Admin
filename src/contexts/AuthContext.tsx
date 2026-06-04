"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export type Role = "Super Admin" | "Admin" | "Staff";

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  role: Role;
  status: "Active" | "Inactive";
  profileImage?: string;
  permissions?: Record<string, Record<string, boolean>>;
}

interface AuthContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  can: (module: string, action: string) => boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  can: () => false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        try {
          const docRef = doc(db, "users", currentUser.uid);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setProfile(null);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const can = (module: string, action: string): boolean => {
    if (!profile) return false;
    if (profile.role === "Super Admin") return true;
    if (profile.role === "Admin") {
      if (module === "users" && action === "delete") return false;
      if (module === "settings" && action === "critical") return false;
      return true;
    }
    // Staff logic based on permissions object
    if (profile.role === "Staff" && profile.permissions) {
      return !!profile.permissions[module]?.[action];
    }
    return false;
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, can }}>
      {children}
    </AuthContext.Provider>
  );
};
