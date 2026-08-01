import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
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
  status: "Registered" | "Qualified" | "Practice more" | "Coding round started" | "Coding round completed";
  solvedProblems: number;
  role: "user" | "admin";
  registeredAt: number;
}

interface AuthState {
  currentUser: User | null;
  isAdmin: boolean;
  users: User[];
}

interface AuthContextType extends AuthState {
  register: (name: string, email: string, password: string, year: "1st" | "2nd" | "3rd") => { success: boolean; message: string };
  login: (email: string, password: string) => { success: boolean; message: string };
  adminLogin: (username: string, password: string) => { success: boolean; message: string };
  logout: () => void;
  updateScore: (updates: Partial<User>) => void;
}

const ADMIN_USERNAME = "codearena_admin";
const ADMIN_PASSWORD = "Arena2026!";

const AuthContext = createContext<AuthContextType | null>(null);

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
  const [users, setUsers] = useState<User[]>(() => {
    const stored = loadStored<User[]>("codeArena_users", []);
    if (stored.length === 0) {
      saveStored("codeArena_users", defaultUsers);
      return defaultUsers;
    }
    return stored;
  });

  const [mcqs, setMcqs] = useState(() => loadStored("codeArena_mcqs", defaultMcqs));
  const [problems, setProblems] = useState(() => loadStored("codeArena_problems", defaultProblems));

  const register = useCallback(
    (name: string, email: string, password: string, year: "1st" | "2nd" | "3rd") => {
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
      const updatedUsers = [...users, newUser];
      setUsers(updatedUsers);
      saveStored("codeArena_users", updatedUsers);
      setCurrentUser(newUser);
      saveStored("codeArena_currentUser", newUser);
      return { success: true, message: "Registration successful! Welcome to Code Arena." };
    },
    [users]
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
      saveStored("codeArena_currentUser", user);
      return { success: true, message: `Welcome back, ${user.name}!` };
    },
    [users]
  );

  const adminLogin = useCallback(
    (username: string, password: string) => {
      if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
        const adminUser: User = {
          id: "admin_001",
          name: "Admin",
          email: "admin@codearena",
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
        setCurrentUser(adminUser);
        saveStored("codeArena_currentUser", adminUser);
        return { success: true, message: "Admin access granted." };
      }
      return { success: false, message: "Invalid admin credentials." };
    },
    []
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
    localStorage.removeItem("codeArena_currentUser");
  }, []);

  const updateScore = useCallback(
    (updates: Partial<User>) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...updates };
      setCurrentUser(updated);
      saveStored("codeArena_currentUser", updated);
      const updatedUsers = users.map((u) => (u.id === updated.id ? updated : u));
      setUsers(updatedUsers);
      saveStored("codeArena_users", updatedUsers);
    },
    [currentUser, users]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAdmin: currentUser?.role === "admin",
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

export const getStoredMcqs = () => loadStored("codeArena_mcqs", defaultMcqs);
export const getStoredProblems = () => loadStored("codeArena_problems", defaultProblems);
export const saveMcqs = (data: unknown[]) => saveStored("codeArena_mcqs", data);
export const saveProblems = (data: unknown[]) => saveStored("codeArena_problems", data);
