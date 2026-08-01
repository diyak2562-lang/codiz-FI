import { Router } from "express";
import { z } from "zod";

const PISTON_API_URL = "https://emkc.org/api/v2/piston";

const executeRequest = z.object({
  language: z.enum(["C", "C++", "Python", "Java"]),
  code: z.string().min(1, "Code is required"),
  stdin: z.string().optional().default(""),
  timeout: z.number().optional().default(5000),
});

const languageVersionMap: Record<string, string> = {
  C: "gcc",
  "C++": "cpp",
  Python: "python",
  Java: "java",
};

export function registerCodeExecutionRoutes(app: Router) {
  app.post("/api/execute", async (req, res) => {
    try {
      const parsed = executeRequest.parse(req.body);
      const { language, code, stdin, timeout } = parsed;

      const pistonLang = languageVersionMap[language];
      if (!pistonLang) {
        return res.status(400).json({ error: "Unsupported language" });
      }

      // Get available versions for the language
      const versionsRes = await fetch(`${PISTON_API_URL}/runtimes`);
      const runtimes = await versionsRes.json() as Array<{ language: string; version: string; aliases?: string[] }>;

      const runtime = runtimes.find(
        (r) =>
          r.language === pistonLang ||
          (r.aliases && r.aliases.includes(pistonLang))
      );

      if (!runtime) {
        return res.status(400).json({ error: `Runtime not found for ${language}` });
      }

      // Execute the code
      const execRes = await fetch(`${PISTON_API_URL}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: runtime.language,
          version: runtime.version,
          files: [{ content: code }],
          stdin: stdin || "",
          timeout: Math.min(timeout, 10000),
        }),
      });

      const result = await execRes.json() as {
        run?: {
          stdout?: string;
          stderr?: string;
          code?: number;
          signal?: string;
          timeout?: boolean;
          output?: string;
        };
        error?: string;
      };

      if (result.error) {
        return res.status(500).json({ error: result.error });
      }

      const run = result.run;
      if (!run) {
        return res.status(500).json({ error: "No run result returned" });
      }

      const output = (run.stdout || "").trim();
      const errors = (run.stderr || "").trim();
      const timedOut = run.timeout || false;

      let status: "Accepted" | "Runtime Error" | "Time Limit Exceeded" = "Accepted";
      let displayOutput = output;

      if (timedOut) {
        status = "Time Limit Exceeded";
        displayOutput = output || "Execution timed out";
      } else if (errors && !output) {
        status = "Runtime Error";
        displayOutput = errors;
      } else if (run.code !== 0) {
        status = "Runtime Error";
        displayOutput = errors || output || "Process exited with non-zero code";
      }

      return res.json({
        output: displayOutput,
        errors: errors || "",
        status,
        exitCode: run.code ?? 0,
      });
    } catch (err: any) {
      console.error("[Code Execution Error]", err);
      return res.status(500).json({
        error: "Code execution failed",
        details: err.message,
      });
    }
  });
}
