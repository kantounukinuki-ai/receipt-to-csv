"use client";

// ============================================================
// 認証コンテキスト（Web）
// ------------------------------------------------------------
// Firebase Auth のログイン状態と、users/{uid} の利用状況（plan/残枠）を
// アプリ全体へ供給する。未構成時は「ログインなし」で安全に動く。
// ============================================================

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { doc, onSnapshot } from "firebase/firestore";
import {
  getClientAuth,
  getClientDb,
  isFirebaseConfigured,
} from "@/lib/firebase-client";
import { MONTHLY_LIMIT, USERS_COLLECTION, PLAN, type Plan } from "@/lib/firestore-schema";

type AuthState = {
  configured: boolean;
  ready: boolean;
  user: User | null;
  plan: Plan;
  usageThisMonth: number;
  limit: number;
  remaining: number;
  signInEmail: (email: string, password: string) => Promise<void>;
  signUpEmail: (email: string, password: string) => Promise<void>;
  signInGoogle: () => Promise<void>;
  signInApple: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
};

const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configured = isFirebaseConfigured();
  const [ready, setReady] = useState(!configured); // 未構成なら即 ready
  const [user, setUser] = useState<User | null>(null);
  const [plan, setPlan] = useState<Plan>(PLAN.FREE);
  const [usageThisMonth, setUsageThisMonth] = useState(0);

  // ログイン状態の購読
  useEffect(() => {
    const auth = getClientAuth();
    if (!auth) return;
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
    });
    return () => unsub();
  }, []);

  // users/{uid} の利用状況（plan/使用枚数）の購読
  useEffect(() => {
    const db = getClientDb();
    if (!db || !user) {
      setPlan(PLAN.FREE);
      setUsageThisMonth(0);
      return;
    }
    const unsub = onSnapshot(doc(db, USERS_COLLECTION, user.uid), (snap) => {
      const d = snap.data();
      setPlan(d?.plan === PLAN.PAID ? PLAN.PAID : PLAN.FREE);
      setUsageThisMonth(typeof d?.usageThisMonth === "number" ? d.usageThisMonth : 0);
    });
    return () => unsub();
  }, [user]);

  const value = useMemo<AuthState>(() => {
    const limit = MONTHLY_LIMIT[plan];
    async function requireAuth() {
      const auth = getClientAuth();
      if (!auth) throw new Error("ログイン機能がまだ設定されていません。");
      return auth;
    }
    return {
      configured,
      ready,
      user,
      plan,
      usageThisMonth,
      limit,
      remaining: Math.max(0, limit - usageThisMonth),
      async signInEmail(email, password) {
        const auth = await requireAuth();
        await signInWithEmailAndPassword(auth, email, password);
      },
      async signUpEmail(email, password) {
        const auth = await requireAuth();
        await createUserWithEmailAndPassword(auth, email, password);
      },
      async signInGoogle() {
        const auth = await requireAuth();
        await signInWithPopup(auth, new GoogleAuthProvider());
      },
      async signInApple() {
        const auth = await requireAuth();
        await signInWithPopup(auth, new OAuthProvider("apple.com"));
      },
      async signOutUser() {
        const auth = getClientAuth();
        if (auth) await signOut(auth);
      },
      async getIdToken() {
        return user ? user.getIdToken() : null;
      },
    };
  }, [configured, ready, user, plan, usageThisMonth]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth は AuthProvider の内側で使用してください。");
  return ctx;
}
