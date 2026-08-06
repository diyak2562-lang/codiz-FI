import { Router } from "express";
import { z } from "zod";
import { spawn } from "child_process";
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
  /system\s*\(/, /popen\s*\(/, /exec\s*\(/, /eval\s*\(.*system/,
  /rm\s+/, /\beject\b/, /\bfork\b/, /\bexec\s*\(/,
  /#include\s+<\s*unistd\.h\s*>/, /#include\s+<\s*stdlib\.h\s*>/,
];

function checkCodeSafety(code: string, language: string): string | null {
  // Only check Python for dangerous imports
  if (language === "Python") {
    for (const pattern of dangerousPatterns.slice(0, 4)) {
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

function executeWithTimeout(
  command: string,
  timeoutMs: number,
  stdinData: string
): Promise<ExecResult> {
  return new Promise((resolve) => {
    // Use shell: true only for build commands; pass the command as a single string
    // to avoid injection. The code is already written to a temp file and passed
    // via quoted paths, minimizing shell injection risk.
    // Add resource limits: 256MB memory, 10s CPU time
    const limitedCommand = `ulimit -v 262144 -t 10; ${command}`;
    const proc = spawn('bash', ['-c', limitedCommand], {
      stdio: ['pipe', 'pipe', 'pipe'],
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
            `python3 "${pyFile}"`,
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
            `gcc -o "${binFile}" "${cFile}" -lm -std=c11 -O2 2>&1`,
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
            `g++ -o "${binFile}" "${cppFile}" -std=c++17 -O2 2>&1`,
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
            `javac "${javaFile}" -d "${workDir}" 2>&1`,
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
            `java -cp "${workDir}" Main`,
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
