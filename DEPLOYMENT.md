# Codiz deployment guide

Codiz is a full-stack Node/Express application. The production image serves the React frontend, exposes the tRPC and OAuth APIs, connects to MySQL/TiDB, and runs the Python, C, C++, and Java submission toolchains. Deploy it as a **Docker web service**, not as a static site.

## Recommended hosting

Railway and Render both support the existing Dockerfile. Create a new web service from the repository and allow the platform to detect the root `Dockerfile`. Do not set the build output directory to `dist/public`; the container builds and serves that directory itself.

The service must be configured with a public HTTPS URL and must pass traffic to the platform-provided `PORT`. The server now binds directly to that value on `0.0.0.0`.

## Required environment variables

Set these in the host dashboard, never in Git:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MySQL/TiDB connection string for participants, submissions, and settings |
| `JWT_SECRET` | Long random secret used to sign participant/admin sessions |
| `VITE_APP_ID` | Manus OAuth application ID |
| `VITE_OAUTH_PORTAL_URL` | OAuth portal URL used by the browser login flow |
| `OAUTH_SERVER_URL` | OAuth server URL used by the backend callback |
| `OWNER_OPEN_ID` | Organizer identity for protected owner operations |
| `BUILT_IN_FORGE_API_URL` | Storage/API base URL used by the image and storage proxy |
| `BUILT_IN_FORGE_API_KEY` | Server-side storage/API credential |

`NODE_ENV=production` is set by the Dockerfile. The host may inject `PORT`; do not hardcode a different production port. Analytics variables are optional.

## Railway

1. Push the project to a Git repository.
2. In Railway, create a project and deploy the repository.
3. Confirm the service uses the root `Dockerfile`.
4. Add the variables above in the service's Variables panel.
5. Generate a public domain.
6. Set the Manus OAuth callback URL to `https://YOUR-DOMAIN/api/oauth/callback`.
7. Open `https://YOUR-DOMAIN/api/execute/health`. It should report `python`, `gcc`, `gpp`, `javac`, `java`, and `bash` as available.

## Render

1. Push the project to a Git repository.
2. Create a **Web Service** from the repository.
3. Select **Docker** as the runtime and keep the Dockerfile path as `/Dockerfile`.
4. Add the variables above in Environment.
5. Set the health check path to `/api/execute/health`.
6. Deploy and copy the generated HTTPS URL.
7. Set the Manus OAuth callback URL to `https://YOUR-DOMAIN/api/oauth/callback`.

## Database migration

The database must be reachable from the deployed service. After setting `DATABASE_URL`, run the project's schema migration command from a trusted environment:

```bash
pnpm db:push
```

Do not run destructive schema resets against the event database. Take a backup before changing the schema during an active event.

## Local production verification

Before deploying, run:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
NODE_ENV=production PORT=3010 node dist/index.js
```

In a second terminal, verify:

```bash
curl http://127.0.0.1:3010/api/execute/health
```

A successful response confirms that the service is listening and that the compiler health endpoint is reachable. The Docker builder will install `default-jdk-headless`, so Java submissions have both `java` and `javac` available.

## Important security notes

The code-execution endpoint accepts participant source code. Use a dedicated service, keep dependencies current, avoid adding privileged host mounts, and do not expose database credentials to the browser. The existing endpoint includes timeout and basic safety checks, but it should not be treated as a general-purpose untrusted-code sandbox for a public programming-judge product.
