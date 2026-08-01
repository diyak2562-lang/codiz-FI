/**
 * Code Arena — Coding Problems Bank
 * 6 problems: 2 Easy, 2 Medium, 2 Hard
 * Each with title, description, sample input, expected output, and points
 */

export interface CodingProblem {
  id: string;
  year: string;
  difficulty: "Easy" | "Medium" | "Hard";
  title: string;
  description: string;
  sampleInput: string;
  expectedOutput: string;
  points: number;
  constraints?: string;
}

export const defaultCodingProblems: CodingProblem[] = [
  // ==================== EASY PROBLEMS (10 pts each) ====================
  {
    id: "prob_e1",
    year: "All",
    difficulty: "Easy",
    title: "Reverse a String",
    description:
      "Write a program to reverse a given string. Read the string from input and print the reversed string.\n\nExample: If the input is 'hello', the output should be 'olleh'.",
    sampleInput: "hello",
    expectedOutput: "olleh",
    points: 10,
    constraints: "1 ≤ length of string ≤ 100",
  },
  {
    id: "prob_e2",
    year: "All",
    difficulty: "Easy",
    title: "Sum of Digits",
    description:
      "Given a positive integer N, calculate and print the sum of all its digits.\n\nExample: If N = 12345, the output should be 15 (1+2+3+4+5).",
    sampleInput: "12345",
    expectedOutput: "15",
    points: 10,
    constraints: "1 ≤ N ≤ 10^9",
  },

  // ==================== MEDIUM PROBLEMS (20 pts each) ====================
  {
    id: "prob_m1",
    year: "All",
    difficulty: "Medium",
    title: "Palindrome Check",
    description:
      "Given a string S, check if it is a palindrome. A palindrome reads the same forwards and backwards.\n\nPrint 'Yes' if the string is a palindrome, 'No' otherwise.\n\nExample: 'racecar' is a palindrome, 'hello' is not.",
    sampleInput: "racecar",
    expectedOutput: "Yes",
    points: 20,
    constraints: "1 ≤ length of string ≤ 1000, lowercase letters only",
  },
  {
    id: "prob_m2",
    year: "All",
    difficulty: "Medium",
    title: "Fibonacci Series",
    description:
      "Print the first N terms of the Fibonacci series, separated by spaces.\n\nThe Fibonacci sequence starts with 0 and 1, and each subsequent number is the sum of the two preceding ones.\n\nExample: If N = 7, the output should be '0 1 1 2 3 5 8'.",
    sampleInput: "7",
    expectedOutput: "0 1 1 2 3 5 8",
    points: 20,
    constraints: "1 ≤ N ≤ 30",
  },

  // ==================== HARD PROBLEMS (30 pts each) ====================
  {
    id: "prob_h1",
    year: "All",
    difficulty: "Hard",
    title: "Prime Number Check",
    description:
      "Given a positive integer N, determine if it is a prime number.\n\nA prime number is a number greater than 1 that has no positive divisors other than 1 and itself.\n\nPrint 'Prime' if the number is prime, 'Not Prime' otherwise.\n\nExample: 29 is prime, 15 is not prime.",
    sampleInput: "29",
    expectedOutput: "Prime",
    points: 30,
    constraints: "2 ≤ N ≤ 10^6",
  },
  {
    id: "prob_h2",
    year: "All",
    difficulty: "Hard",
    title: "Matrix Transpose",
    description:
      "Given a 3x3 matrix as 9 space-separated integers (row-wise), print its transpose.\n\nThe transpose of a matrix is obtained by swapping rows with columns.\n\nExample: Input '1 2 3 4 5 6 7 8 9' represents:\n1 2 3\n4 5 6\n7 8 9\n\nOutput should be:\n1 4 7\n2 5 8\n3 6 9",
    sampleInput: "1 2 3 4 5 6 7 8 9",
    expectedOutput: "1 4 7\n2 5 8\n3 6 9",
    points: 30,
    constraints: "All elements are integers between 0 and 999",
  },
];

export const problemSummary = {
  easy: 2,
  medium: 2,
  hard: 2,
  totalProblems: 6,
  totalPoints: 120,
  timeLimit: "60 minutes",
};
