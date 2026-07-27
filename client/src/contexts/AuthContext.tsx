import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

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

const defaultMcqs = [
  { year: "All", topic: "C", text: "What is the size of an int data type in C on most systems?", options: ["2 bytes", "4 bytes", "8 bytes", "16 bytes"], answer: 1 },
  { year: "All", topic: "C", text: "Which of the following is NOT a valid C data type?", options: ["float", "double", "real", "char"], answer: 2 },
  { year: "All", topic: "C", text: "What does printf() function return?", options: ["void", "int (number of characters printed)", "string", "float"], answer: 1 },
  { year: "All", topic: "C", text: "Which operator is used for bitwise AND in C?", options: ["&&", "&", "||", "|"], answer: 1 },
  { year: "All", topic: "C", text: "What is the output of: int a=5; printf('%d', a++);", options: ["5", "6", "4", "Error"], answer: 0 },
  { year: "1st", topic: "C", text: "Which function is used to read a string in C?", options: ["scanf()", "gets()", "Both A and B", "None"], answer: 2 },
  { year: "1st", topic: "C", text: "What is a pointer in C?", options: ["A variable that stores the address of another variable", "A data type", "A function", "A keyword"], answer: 0 },
  { year: "1st", topic: "C", text: "Which loop checks the condition after execution?", options: ["for", "while", "do-while", "if"], answer: 2 },
  { year: "1st", topic: "C", text: "What is the default value of a static variable in C?", options: ["0", "1", "Garbage", "-1"], answer: 0 },
  { year: "1st", topic: "C", text: "Which header file is needed for malloc()?", options: ["stdio.h", "stdlib.h", "math.h", "string.h"], answer: 1 },
  { year: "All", topic: "Python", text: "Which keyword is used to define a function in Python?", options: ["func", "function", "def", "define"], answer: 2 },
  { year: "All", topic: "Python", text: "What is the output of: print(type([]))", options: ["<class 'list'>", "<class 'array'>", "<class 'tuple'>", "<class 'dict'>"], answer: 0 },
  { year: "All", topic: "Python", text: "Which method adds an element to the end of a list?", options: ["add()", "append()", "insert()", "push()"], answer: 1 },
  { year: "All", topic: "Python", text: "What does len() return for a string?", options: ["The last character", "Number of characters", "Byte count", "Word count"], answer: 1 },
  { year: "All", topic: "Python", text: "Which is NOT a valid Python loop?", options: ["for", "while", "do-while", "None of these"], answer: 2 },
  { year: "1st", topic: "Python", text: "What is the correct way to create a dictionary in Python?", options: ["dict = []", "dict = ()", "dict = {}", "dict = <>"], answer: 2 },
  { year: "1st", topic: "Python", text: "Which operator is used for exponentiation in Python?", options: ["^", "**", "//", "%"], answer: 1 },
  { year: "1st", topic: "Python", text: "What does 'pass' do in Python?", options: ["Exits the program", "Does nothing (placeholder)", "Skips iteration", "Returns value"], answer: 1 },
  { year: "1st", topic: "Python", text: "How do you start a comment in Python?", options: ["//", "/*", "#", "--"], answer: 2 },
  { year: "1st", topic: "Python", text: "Which data type is immutable in Python?", options: ["list", "dict", "tuple", "set"], answer: 2 },
  { year: "2nd", topic: "MySQL", text: "Which SQL keyword is used to retrieve data?", options: ["GET", "FETCH", "SELECT", "RETRIEVE"], answer: 2 },
  { year: "2nd", topic: "MySQL", text: "What does PRIMARY KEY constraint do?", options: ["Allows null values", "Uniquely identifies each record", "Sets default value", "Allows duplicates"], answer: 1 },
  { year: "2nd", topic: "MySQL", text: "Which command is used to remove a table?", options: ["DELETE", "REMOVE", "DROP", "TRUNCATE"], answer: 2 },
  { year: "2nd", topic: "MySQL", text: "What is the purpose of GROUP BY clause?", options: ["To filter rows", "To group rows with same values", "To sort data", "To join tables"], answer: 1 },
  { year: "2nd", topic: "MySQL", text: "Which join returns all rows from both tables?", options: ["INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL OUTER JOIN"], answer: 3 },
  { year: "2nd", topic: "DSA", text: "What is the time complexity of binary search?", options: ["O(n)", "O(n²)", "O(log n)", "O(1)"], answer: 2 },
  { year: "2nd", topic: "DSA", text: "Which data structure uses LIFO?", options: ["Queue", "Stack", "Array", "Linked List"], answer: 1 },
  { year: "2nd", topic: "DSA", text: "What is the worst-case time complexity of quicksort?", options: ["O(n log n)", "O(n)", "O(n²)", "O(log n)"], answer: 2 },
  { year: "2nd", topic: "DSA", text: "Which traversal visits left subtree, root, then right subtree?", options: ["Pre-order", "In-order", "Post-order", "Level-order"], answer: 1 },
  { year: "2nd", topic: "DSA", text: "What does DFS stand for?", options: ["Data Flow Structure", "Depth First Search", "Direct File System", "Dynamic Flow Search"], answer: 1 },
  { year: "3rd", topic: "Java", text: "Which keyword is used for inheritance in Java?", options: ["inherits", "extends", "implements", "super"], answer: 1 },
  { year: "3rd", topic: "Java", text: "What is the default value of a boolean in Java?", options: ["true", "false", "null", "0"], answer: 1 },
  { year: "3rd", topic: "Java", text: "Which method is the entry point of a Java program?", options: ["start()", "run()", "main()", "init()"], answer: 2 },
  { year: "3rd", topic: "Java", text: "What does 'final' keyword mean for a class?", options: ["Abstract", "Cannot be inherited", "Cannot be instantiated", "Must be abstract"], answer: 1 },
  { year: "3rd", topic: "Java", text: "Which collection allows duplicate values?", options: ["Set", "List", "Map", "All of them"], answer: 1 },
  { year: "3rd", topic: "MySQL", text: "What is a stored procedure in MySQL?", options: ["A table structure", "A pre-compiled SQL code saved in the database", "A trigger", "A view"], answer: 1 },
  { year: "3rd", topic: "MySQL", text: "Which normal form removes partial dependencies?", options: ["1NF", "2NF", "3NF", "BCNF"], answer: 1 },
  { year: "3rd", topic: "MySQL", text: "What does ACID stand for in databases?", options: ["Atomic, Consistent, Isolated, Durable", "Active, Complete, Independent, Dynamic", "Auto, Config, Index, Data", "None of these"], answer: 0 },
  { year: "3rd", topic: "MySQL", text: "Which command adds a new column to a table?", options: ["ALTER TABLE ... ADD", "UPDATE TABLE ... ADD", "MODIFY TABLE ... ADD", "INSERT TABLE ... ADD"], answer: 0 },
  { year: "3rd", topic: "MySQL", text: "What is an index in MySQL?", options: ["A table", "A data structure that improves speed of retrieval", "A constraint", "A data type"], answer: 1 },
];

const defaultProblems = [
  {
    id: generateId(),
    year: "All",
    difficulty: "Easy",
    title: "Reverse a String",
    description: "Write a program to reverse a given string. Input: a single string. Output: the reversed string.",
    sampleInput: "hello",
    expectedOutput: "olleh",
    points: 10,
  },
  {
    id: generateId(),
    year: "All",
    difficulty: "Easy",
    title: "Sum of Digits",
    description: "Given a positive integer, calculate the sum of all its digits. Input: a single integer. Output: the sum of its digits.",
    sampleInput: "12345",
    expectedOutput: "15",
    points: 10,
  },
  {
    id: generateId(),
    year: "All",
    difficulty: "Medium",
    title: "Palindrome Check",
    description: "Check if a given string is a palindrome. A palindrome reads the same forwards and backwards. Input: a string. Output: 'Yes' if palindrome, 'No' otherwise.",
    sampleInput: "racecar",
    expectedOutput: "Yes",
    points: 20,
  },
  {
    id: generateId(),
    year: "All",
    difficulty: "Medium",
    title: "Fibonacci Series",
    description: "Print the first N terms of the Fibonacci series. Input: a single integer N. Output: N Fibonacci numbers separated by spaces.",
    sampleInput: "7",
    expectedOutput: "0 1 1 2 3 5 8",
    points: 20,
  },
  {
    id: generateId(),
    year: "All",
    difficulty: "Hard",
    title: "Prime Number Check",
    description: "Check if a given number is prime. Input: a single integer. Output: 'Prime' if the number is prime, 'Not Prime' otherwise.",
    sampleInput: "29",
    expectedOutput: "Prime",
    points: 30,
  },
  {
    id: generateId(),
    year: "All",
    difficulty: "Hard",
    title: "Matrix Transpose",
    description: "Given a 3x3 matrix, print its transpose. Input: 9 integers representing a 3x3 matrix row-wise. Output: the transposed matrix.",
    sampleInput: "1 2 3 4 5 6 7 8 9",
    expectedOutput: "1 4 7\\n2 5 8\\n3 6 9",
    points: 30,
  },
];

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
