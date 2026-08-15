import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { trpc } from "@/lib/trpc";
import { defaultMcqBank } from "@/data/mcqData";
import { defaultCodingProblems } from "@/data/codingData";

export interface User {
  id: string;
  name: string;
  email: string;
  year: "1st" | "2nd" | "3rd";
  password: string;
  quizScore: number;
  accuracy: number;
  completionTime: number;
  status: "Registered" | "Qualified" | "Practice more" | "Coding round started" | "Coding round completed" | "Competition submitted";
  solvedProblems: number;
  role: "user" | "admin";
  registeredAt: number;
}

interface AuthState {
  currentUser: User | null;
  isAdmin: boolean;
  isAdminAuthLoading: boolean;
  users: User[];
}

interface AuthContextType extends AuthState {
  register: (name: string, email: string, password: string, year: "1st" | "2nd" | "3rd") => Promise<{ success: boolean; message: string }>;
  login: (email: string, password: string) => { success: boolean; message: string };
  adminLogin: (username: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
  updateScore: (updates: Partial<User>) => void;
}

// Admin credentials are now validated server-side via /api/admin/login
// Username: codiz_admin, Password: Codiz2026!admin
// (The old hardcoded password "Arena2026!" is replaced by the server-side validation)

const AuthContext = createContext<AuthContextType | null>(null);

function toLocalAdminUser(serverUser: { id: number; name: string | null; email: string | null }): User {
  return {
    id: `admin_${serverUser.id}`,
    name: serverUser.name || "Codiz Admin",
    email: serverUser.email || "admin@codiz",
    year: "1st",
    password: "",
    quizScore: 0,
    accuracy: 0,
    completionTime: 0,
    status: "Registered",
    solvedProblems: 0,
    role: "admin",
    registeredAt: 0,
  };
}

function generateId() {
  return Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}

const loadStored = <T,>(key: string, fallback: T): T => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
};

const saveStored = (key: string, value: unknown) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const defaultUsers: User[] = [
  {
    id: generateId(),
    name: "Aisha",
    email: "aisha@example.com",
    year: "2nd",
    password: "demo123",
    quizScore: 18,
    accuracy: 90,
    completionTime: 320,
    status: "Qualified",
    solvedProblems: 2,
    role: "user",
    registeredAt: Date.now() - 86400000,
  },
  {
    id: generateId(),
    name: "Ravi",
    email: "ravi@example.com",
    year: "3rd",
    password: "demo123",
    quizScore: 16,
    accuracy: 80,
    completionTime: 410,
    status: "Qualified",
    solvedProblems: 1,
    role: "user",
    registeredAt: Date.now() - 86400000,
  },
  {
    id: generateId(),
    name: "Priya",
    email: "priya@example.com",
    year: "1st",
    password: "demo123",
    quizScore: 19,
    accuracy: 95,
    completionTime: 280,
    status: "Qualified",
    solvedProblems: 3,
    role: "user",
    registeredAt: Date.now() - 43200000,
  },
];

// MCQ questions are loaded from @/data/mcqData
// Using a minimal fallback set — the real questions come from defaultMcqBank
const defaultMcqs = defaultMcqBank.map(({ year, topic, text, options, answer, weight }) => ({
  year,
  topic,
  text,
  options,
  answer,
  ...(weight ? { weight } : {}),
}));

// Coding problems are loaded from @/data/codingData
const defaultProblems = defaultCodingProblems;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const utils = trpc.useUtils();
  const serverUserQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  const serverLogoutMutation = trpc.auth.logout.useMutation();
  const registerParticipantMutation = trpc.registration.registerParticipant.useMutation();
  const [users, setUsers] = useState<User[]>(() => {
    const stored = loadStored<User[]>("codiz_users", []);
    if (stored.length === 0) {
      saveStored("codiz_users", defaultUsers);
      return defaultUsers;
    }
    return stored;
  });

  const [mcqs, setMcqs] = useState(() => loadStored("codiz_mcqs", defaultMcqs));
  const [problems, setProblems] = useState(() => loadStored("codiz_problems", defaultProblems));

  // The admin panel is restored only from the signed server session, never from
  // a stale localStorage record. Participant sessions remain local to the event UI.
  useEffect(() => {
    const serverUser = serverUserQuery.data;
    if (serverUser?.role === "admin") {
      const adminUser = toLocalAdminUser(serverUser);
      setCurrentUser(adminUser);
      saveStored("codiz_currentUser", adminUser);
      return;
    }

    if (serverUserQuery.isFetched) {
      setCurrentUser(previousUser => {
        if (previousUser?.role !== "admin") return previousUser;
        localStorage.removeItem("codiz_currentUser");
        return null;
      });
    }
  }, [serverUserQuery.data, serverUserQuery.isFetched]);

  // Registrations created before the organizer roster was introduced lived only
  // in the participant's browser. Upserting on their next visit safely backfills
  // those accounts without asking them to register a second time.
  useEffect(() => {
    if (!currentUser || currentUser.role === "admin") return;
    void registerParticipantMutation.mutateAsync({
      participantId: currentUser.id,
      participantName: currentUser.name,
      participantEmail: currentUser.email,
      participantYear: currentUser.year,
    }).catch(() => {
      // The register form presents persistence failures. This background
      // backfill remains silent and retries on the participant's next visit.
    });
  }, [currentUser, registerParticipantMutation]);

  const register = useCallback(
    async (name: string, email: string, password: string, year: "1st" | "2nd" | "3rd") => {
      const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        return { success: false, message: "An account with this email already exists." };
      }
      const newUser: User = {
        id: generateId(),
        name,
        email,
        password,
        year,
        quizScore: 0,
        accuracy: 0,
        completionTime: 0,
        status: "Registered",
        solvedProblems: 0,
        role: "user",
        registeredAt: Date.now(),
      };
      try {
        await registerParticipantMutation.mutateAsync({
          participantId: newUser.id,
          participantName: newUser.name,
          participantEmail: newUser.email,
          participantYear: newUser.year,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Could not save your registration. Please try again.";
        return { success: false, message };
      }
      const updatedUsers = [...users, newUser];
      setUsers(updatedUsers);
      saveStored("codiz_users", updatedUsers);
      setCurrentUser(newUser);
      saveStored("codiz_currentUser", newUser);
      return { success: true, message: "Registration successful! Welcome to Codiz." };
    },
    [registerParticipantMutation, users]
  );

  const login = useCallback(
    (email: string, password: string) => {
      const user = users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
      );
      if (!user) {
        return { success: false, message: "Invalid email or password." };
      }
      if (user.role === "admin") {
        return { success: false, message: "Please use the admin login section." };
      }
      setCurrentUser(user);
      saveStored("codiz_currentUser", user);
      return { success: true, message: `Welcome back, ${user.name}!` };
    },
    [users]
  );

  const adminLogin = useCallback(
    async (username: string, password: string) => {
      // Server-side admin login via /api/admin/login
      try {
        const response = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
          credentials: "include",
        });
        const result = await response.json();
        if (result.success) {
          // Fetch the user back through the standard authenticated endpoint so
          // local state is derived from the signed cookie rather than the form.
          const verifiedUser = await utils.auth.me.fetch();
          if (!verifiedUser || verifiedUser.role !== "admin") {
            return { success: false, message: "Could not verify the admin session. Please try again." };
          }
          const adminUser = toLocalAdminUser(verifiedUser);
          setCurrentUser(adminUser);
          saveStored("codiz_currentUser", adminUser);
          return { success: true, message: "Admin access granted." };
        } else {
          return { success: false, message: result.error || "Invalid admin credentials." };
        }
      } catch {
        return { success: false, message: "Network error. Please try again." };
      }
    },
    [utils]
  );

  const logout = useCallback(async () => {
    // The standard logout clears the same shared session cookie used by the
    // password-admin endpoint and by OAuth.
    try {
      await serverLogoutMutation.mutateAsync();
    } catch {
      // Non-critical — still clear local state
    }
    setCurrentUser(null);
    localStorage.removeItem("codiz_currentUser");
    utils.auth.me.setData(undefined, null);
  }, [serverLogoutMutation, utils]);

  const updateScore = useCallback(
    (updates: Partial<User>) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...updates };
      setCurrentUser(updated);
      saveStored("codiz_currentUser", updated);
      const updatedUsers = users.map((u) => (u.id === updated.id ? updated : u));
      setUsers(updatedUsers);
      saveStored("codiz_users", updatedUsers);
    },
    [currentUser, users]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin: currentUser?.role === "admin",
        isAdminAuthLoading: serverUserQuery.isLoading,
        users,
        register,
        login,
        adminLogin,
        logout,
        updateScore,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export const getStoredMcqs = () => loadStored("codiz_mcqs", defaultMcqs);
export const getStoredProblems = () => loadStored("codiz_problems", defaultProblems);
export const saveMcqs = (data: unknown[]) => saveStored("codiz_mcqs", data);
export const saveProblems = (data: unknown[]) => saveStored("codiz_problems", data);
