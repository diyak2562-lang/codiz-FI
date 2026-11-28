# Codiz — College Coding Competition Platform

Codiz is a full-stack platform for running a college coding competition with two rounds:

1. **MCQ round** — year-specific questions for first-, second-, and third-year participants.
2. **Coding round** — six programming problems: two easy, two medium, and two hard.

Participants can solve coding problems in Python, C, C++, or Java. Organizers get a password-protected Control Room with participant progress, result management, leaderboard controls, and integrity-event review.

## Features

- Public Codiz landing page with rules and registration flow.
- Individual participant registration with immediate organizer visibility.
- Year-specific MCQ round with timer and score tracking.
- Coding workspace with Monaco Editor and automatic syntax highlighting.
- Python, C, C++, and Java code execution with output and error console.
- One-hour coding timer, per-problem submissions, final competition submission, and locked results.
- Draft autosave indicator and organizer-controlled reopen workflow.
- Participant leaderboard with publish/hide control.
- Detailed organizer leaderboard with score, accuracy, timing, progress, and submission state.
- Integrity monitoring for tab changes, focus loss, copy/paste, and related events.
- Organizer review, disqualification, and accidental-lockout restoration workflow.
- Neon Command Center visual system using the Cobalt + Ice palette.
- Docker deployment with Python, GCC, G++, Java, and `javac` installed.
- Portable VS Code / WSL development workflow.

## Technology stack

- React 19 and TypeScript
- Vite
- Tailwind CSS 4
- Express 4
- tRPC 11
- Drizzle ORM
- MySQL/TiDB
- Monaco Editor
- Vitest
- Docker
- Manus OAuth and storage integrations

## Project structure

```text
client/
  src/
    pages/             Participant, coding, leaderboard, and admin pages
    components/       Shared UI and dashboard components
    contexts/         Theme and application contexts
    App.tsx           Route configuration
    index.css         Codiz design tokens and global styles
server/
  _core/              Express server, OAuth, storage, and Vite integration
  codeExecution.ts    Python/C/C++/Java execution endpoint
  competition.ts      Competition and submission logic
  participantProgress.ts
  registration.ts
  adminRouter.ts      Organizer login and admin routes
  db.ts               Database helpers
drizzle/
  schema.ts           Database schema
shared/
  Shared types and constants
Dockerfile             Production image with compiler toolchains
DEPLOYMENT.md          Railway and Render Docker deployment guide
VS_CODE_SETUP.md       Local WSL and VS Code setup guide
INTEGRITY_VALIDATION.md
```

## Run locally with VS Code and WSL

Codiz needs a Linux environment because the coding round executes Linux binaries. Ubuntu on WSL 2 is recommended on Windows.

Install the required system packages:

```bash
sudo apt update
sudo apt install -y build-essential python3 default-jdk curl
```

Install Node.js 22 LTS and pnpm 10. Then from the repository root:

```bash
pnpm install --frozen-lockfile
```

Create a local `.env` file. Never commit it:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://USER:PASSWORD@127.0.0.1:3306/codiz
JWT_SECRET=replace-with-a-long-random-secret
```

Create or update the database tables:

```bash
pnpm db:push
```

Start the development server:

```bash
pnpm dev
```

Then open the local URL printed in the terminal. For verification:

```bash
pnpm check
pnpm test
curl http://localhost:3000/api/execute/health
```

The compiler health endpoint should report Python, GCC, G++, Java, `javac`, and Bash as available.

For the full WSL walkthrough, see [VS_CODE_SETUP.md](./VS_CODE_SETUP.md).

## Validate a production build

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
NODE_ENV=production PORT=3010 node dist/index.js
```

In another terminal:

```bash
curl http://127.0.0.1:3010/api/execute/health
```

## Docker deployment

Codiz is a full-stack application and should be deployed as a Docker web service rather than as a static-only site. The included Dockerfile installs the execution toolchains and builds both the React frontend and Express backend.

Recommended hosting options:

- Railway
- Render
- Any Linux Docker host with a MySQL/TiDB database

The service must receive the platform-provided `PORT` environment variable. The container includes a health check at `/api/execute/health`.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Railway and Render instructions, required environment variables, OAuth callback configuration, and database migration guidance.

## Vercel deployment note

The React frontend can be hosted on Vercel, but the existing coding executor should remain on a Docker backend because it requires Linux compiler binaries and `child_process` execution. A production split deployment is:

```text
Vercel frontend → Railway/Render Express backend → MySQL/TiDB
```

Do not expose compiler execution on an untrusted public server without stronger sandboxing, resource limits, and operational monitoring.

## Environment variables

Keep secrets in the hosting provider's environment-variable dashboard. Do not commit `.env` files or credentials.

Typical production variables include:

```text
DATABASE_URL
JWT_SECRET
VITE_APP_ID
VITE_OAUTH_PORTAL_URL
OAUTH_SERVER_URL
OWNER_OPEN_ID
BUILT_IN_FORGE_API_URL
BUILT_IN_FORGE_API_KEY
```

Optional analytics variables may also be configured:

```text
VITE_ANALYTICS_ENDPOINT
VITE_ANALYTICS_WEBSITE_ID
```

## Security notes

The code execution endpoint is designed for the controlled college-event use case. It includes timeouts and basic dangerous-pattern checks, but it is not a general-purpose secure code sandbox. For a public programming-judge service, isolate executions in containers or a dedicated sandbox service, enforce CPU and memory limits, restrict network access, and run the backend separately from the database.

Keep the organizer credentials private, rotate the session secret before production, and back up the event database before schema changes.

## License

Choose and add a license before redistributing Codiz publicly. Until then, the repository is source-available for the project owner and event organizers.
