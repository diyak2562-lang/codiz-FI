import { Router } from "express";
import { z } from "zod";
import { spawn, execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const MAX_CODE_SIZE = 10000; // 10KB max
const MAX_TIMEOUT = 15000; // 15s max
const MAX_STDIN_SIZE = 1000; // 1KB max stdin

const executeRequest = z.object({
  language: z.enum(["C", "C++", "Python", "Java"]),
  code: z.string().min(1, "Code is required").max(MAX_CODE_SIZE, `Code exceeds ${MAX_CODE_SIZE} character limit`),
  stdin: z.union([z.string().max(MAX_STDIN_SIZE), z.literal("")]).optional().default(""),
  timeout: z.union([z.number().max(MAX_TIMEOUT), z.literal(5000)]).optional().default(5000),
});

// Block dangerous patterns in submitted code
const dangerousPatterns = [
  /import\s+os/, /import\s+sys/, /import\s+subprocess/, /import\s+socket/,
];

function checkCodeSafety(code: string, language: string): string | null {
  if (language === "Python") {
    for (const pattern of dangerousPatterns) {
      if (pattern.test(code)) {
        return "Unsafe code pattern detected. Importing os, sys, subprocess, or socket modules is not allowed.";
      }
    }
  }
  return null;
}

const EXEC_DIR = path.join(os.tmpdir(), "codiz-exec");

function ensureExecDir() {
  if (!fs.existsSync(EXEC_DIR)) {
    fs.mkdirSync(EXEC_DIR, { recursive: true });
  }
}

function safeRandomId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
}

// Use standard paths for Linux environments
const PYTHON_BIN = "/usr/bin/python3";
const GCC_BIN = "/usr/bin/gcc";
const GPP_BIN = "/usr/bin/g++";
const JAVAC_BIN = "/usr/bin/javac";
const JAVA_BIN = "/usr/bin/java";

// Determine which shell to use
const BASH_BIN = fs.existsSync("/bin/bash") ? "/bin/bash" : "/bin/sh";

interface ExecOptions {
  env?: Record<string, string>;
}

function executeWithTimeout(
  command: string,
  timeoutMs: number,
  stdinData: string,
  options?: ExecOptions
): Promise<ExecResult> {
  return new Promise((resolve) => {
    // We use bash/sh to handle redirects and basic piping
    // Fall back to /bin/sh if /bin/bash doesn't exist
    const proc = spawn(BASH_BIN, ["-c", command], {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, ...options?.env },
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    if (proc.stdin) {
      proc.stdin.write(stdinData);
      proc.stdin.end();
    }

    if (proc.stdout) {
      proc.stdout.on("data", (chunk: Buffer) => stdoutChunks.push(chunk));
    }
    if (proc.stderr) {
      proc.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));
    }

    let finished = false;

    const timer = setTimeout(() => {
      if (!finished) {
        finished = true;
        proc.kill("SIGKILL");
        resolve({
          stdout: Buffer.concat(stdoutChunks).toString("utf-8"),
          stderr: "Time Limit Exceeded",
          exitCode: -1,
          timedOut: true,
        });
      }
    }, timeoutMs);

    proc.on("exit", (code: number | null) => {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        resolve({
          stdout: Buffer.concat(stdoutChunks).toString("utf-8"),
          stderr: Buffer.concat(stderrChunks).toString("utf-8"),
          exitCode: code ?? 0,
          timedOut: false,
        });
      }
    });

    proc.on("error", (err: Error) => {
      if (!finished) {
        finished = true;
        clearTimeout(timer);
        resolve({
          stdout: "",
          stderr: err.message,
          exitCode: -1,
          timedOut: false,
        });
      }
    });
  });
}

export function registerCodeExecutionRoutes(app: Router) {
  ensureExecDir();

  // Health check endpoint to verify compilers are available
  app.get("/api/execute/health", async (req, res) => {
    try {
      const checks: Record<string, boolean> = {};
      const bins = {
        python: PYTHON_BIN,
        gcc: GCC_BIN,
        gpp: GPP_BIN,
        javac: JAVAC_BIN,
        java: JAVA_BIN,
        bash: BASH_BIN,
      };
      for (const [name, bin] of Object.entries(bins)) {
        try {
          execSync(`test -x "${bin}"`, { stdio: "ignore" });
          checks[name] = true;
        } catch {
          checks[name] = false;
        }
      }
      res.json({ status: "ok", compilers: checks });
    } catch (err: any) {
      res.status(500).json({ status: "error", message: err.message });
    }
  });

  app.post("/api/execute", async (req, res) => {
    try {
      const parsed = executeRequest.parse(req.body);
      const { language, code, stdin, timeout } = parsed;

      // Safety check for dangerous code patterns
      const safetyIssue = checkCodeSafety(code, language);
      if (safetyIssue) {
        return res.json({
          output: "",
          errors: safetyIssue,
          status: "Runtime Error",
          exitCode: -1,
        });
      }

      const id = safeRandomId();
      const workDir = path.join(EXEC_DIR, id);
      fs.mkdirSync(workDir, { recursive: true });

      let result: ExecResult;

      switch (language) {
        case "Python": {
          const pyFile = path.join(workDir, "solution.py");
          fs.writeFileSync(pyFile, code);
          result = await executeWithTimeout(
            `"${PYTHON_BIN}" "${pyFile}"`,
            timeout,
            stdin
          );
          break;
        }
        case "C": {
          const cFile = path.join(workDir, "solution.c");
          const binFile = path.join(workDir, "solution");
          fs.writeFileSync(cFile, code);
          // Compile
          const compileResult = await executeWithTimeout(
            `"${GCC_BIN}" -o "${binFile}" "${cFile}" -lm -std=c11 -O2`,
            10000,
            ""
          );
          if (compileResult.exitCode !== 0 || compileResult.stderr.trim()) {
            const errMsg = compileResult.stderr.trim() || compileResult.stdout;
            try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
            return res.json({
              output: "",
              errors: errMsg,
              status: "Compilation Error" as const,
              exitCode: compileResult.exitCode,
            });
          }
          // Run
          result = await executeWithTimeout(
            `"${binFile}"`,
            timeout,
            stdin
          );
          break;
        }
        case "C++": {
          const cppFile = path.join(workDir, "solution.cpp");
          const binFile = path.join(workDir, "solution");
          fs.writeFileSync(cppFile, code);
          // Compile
          const compileResult = await executeWithTimeout(
            `"${GPP_BIN}" -o "${binFile}" "${cppFile}" -std=c++17 -O2`,
            10000,
            ""
          );
          if (compileResult.exitCode !== 0 || compileResult.stderr.trim()) {
            const errMsg = compileResult.stderr.trim() || compileResult.stdout;
            try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
            return res.json({
              output: "",
              errors: errMsg,
              status: "Compilation Error" as const,
              exitCode: compileResult.exitCode,
            });
          }
          // Run
          result = await executeWithTimeout(
            `"${binFile}"`,
            timeout,
            stdin
          );
          break;
        }
        case "Java": {
          const javaFile = path.join(workDir, "Main.java");
          fs.writeFileSync(javaFile, code);
          // Compile
          const compileResult = await executeWithTimeout(
            `"${JAVAC_BIN}" "${javaFile}" -d "${workDir}"`,
            10000,
            ""
          );
          if (compileResult.exitCode !== 0 || compileResult.stderr.trim()) {
            const errMsg = compileResult.stderr.trim() || compileResult.stdout;
            try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}
            return res.json({
              output: "",
              errors: errMsg,
              status: "Compilation Error" as const,
              exitCode: compileResult.exitCode,
            });
          }
          // Run
          result = await executeWithTimeout(
            `"${JAVA_BIN}" -cp "${workDir}" Main`,
            timeout,
            stdin
          );
          break;
        }
      }

      // Clean up work directory
      try { fs.rmSync(workDir, { recursive: true, force: true }); } catch {}

      const output = (result.stdout || "").trim();
      const errors = (result.stderr || "").trim();
      const timedOut = result.timedOut;

      let status: "Accepted" | "Runtime Error" | "Time Limit Exceeded" | "Compilation Error" = "Accepted";
      let displayOutput = output;

      if (timedOut) {
        status = "Time Limit Exceeded";
        displayOutput = output || "Execution timed out";
      } else if (errors && !output && result.exitCode !== 0) {
        status = "Runtime Error";
        displayOutput = errors;
      } else if (result.exitCode !== 0) {
        status = "Runtime Error";
        displayOutput = errors || output || "Process exited with non-zero code";
      } else if (errors && !output) {
        status = "Runtime Error";
        displayOutput = errors;
      }

      return res.json({
        output: displayOutput,
        errors: errors || "",
        status,
        exitCode: result.exitCode,
      });
    } catch (err: any) {
      console.error("[Code Execution Error]", err);
      return res.status(500).json({
        output: "",
        errors: err.message || "Code execution failed",
        status: "Runtime Error",
        exitCode: -1,
      });
    }
  });
}
