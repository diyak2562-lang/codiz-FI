# Run Codiz Locally in VS Code

## Recommended setup

Run this project through **VS Code with WSL 2** on Windows, or directly on a Linux computer. Codiz’s local execution engine calls Linux binaries at fixed paths, including `/usr/bin/python3`, `/usr/bin/gcc`, `/usr/bin/g++`, `/usr/bin/javac`, and `/usr/bin/java`. Native Windows PowerShell is therefore **not** the supported way to run the real C, C++, Python, and Java execution features.

> The project uses one development command. `pnpm dev` starts the Express API server and the Vite-powered React interface together. The server chooses port `3000` by default, or the next free port if `3000` is busy.

| Requirement | Recommended version or tool | Why it is needed |
|---|---:|---|
| VS Code | Current stable | Editor and integrated terminal |
| WSL 2 + Ubuntu | Ubuntu 22.04 or 24.04 | Linux runtime for the executor |
| Node.js | 22 LTS | Matches the current Codiz runtime |
| pnpm | 10.4.1 | Project package manager |
| Docker Desktop | Current stable | Easiest local MySQL option |
| MySQL | 8.x | Stores users, submissions, results, and leaderboard settings |
| Python, GCC, G++, JDK | Ubuntu packages | Enables real code execution |

Install VS Code and its **WSL** extension, then open the repository from the WSL environment. [1] [4]

## 1. Get the source code into VS Code

From Codiz’s project interface, use **Code → Download as ZIP**, extract the folder into your WSL home directory, and open it with VS Code. Alternatively, export the project to GitHub and clone it.

```bash
# Example after downloading and extracting the project
cd ~
unzip ~/Downloads/code-arena.zip -d codiz
cd ~/codiz/code-arena
code .
```

If you exported to GitHub instead, use the following equivalent flow.

```bash
git clone <YOUR-GITHUB-REPOSITORY-URL> codiz
cd codiz
code .
```

## 2. Install the Linux runtime dependencies

Open the **VS Code integrated terminal**. In WSL/Ubuntu, run the following commands exactly once.

```bash
sudo apt update
sudo apt install -y git curl build-essential python3 python3-pip default-jdk

# Confirm the exact binaries Codiz uses are present.
test -x /usr/bin/python3 && echo "Python OK"
test -x /usr/bin/gcc && echo "GCC OK"
test -x /usr/bin/g++ && echo "G++ OK"
test -x /usr/bin/javac && echo "Java compiler OK"
test -x /usr/bin/java && echo "Java runtime OK"
```

Install Node.js **22 LTS** from the official Node.js instructions if it is not already present. [2] Then activate pnpm through Corepack.

```bash
node --version
corepack enable
corepack prepare pnpm@10.4.1 --activate
pnpm --version
```

## 3. Start a local MySQL database

If Docker Desktop is installed with WSL integration enabled, this is the quickest local database setup. [5]

```bash
docker run --name codiz-mysql \
  -e MYSQL_ROOT_PASSWORD=change-this-root-password \
  -e MYSQL_DATABASE=codiz \
  -e MYSQL_USER=codiz \
  -e MYSQL_PASSWORD=change-this-app-password \
  -p 3306:3306 \
  -d mysql:8
```

Wait about 30 seconds for MySQL to initialize. You only need this command once. For later sessions, start the same database with:

```bash
docker start codiz-mysql
```

## 4. Create your local `.env` file

At the project root, create a file named exactly `.env`. Do **not** commit it to GitHub.

```bash
cat > .env <<'EOF'
NODE_ENV=development
PORT=3000
DATABASE_URL=mysql://codiz:change-this-app-password@127.0.0.1:3306/codiz
JWT_SECRET=replace-this-with-a-long-random-secret
EOF
```

Generate a safe replacement for `JWT_SECRET` and paste it into `.env`.

```bash
openssl rand -hex 32
```

For local testing, **DATABASE_URL** and **JWT_SECRET** are required. The custom organizer login works locally without configuring Manus OAuth. Manus OAuth-related values are only needed if you specifically want to reproduce that login flow outside the Manus deployment.

## 5. Install dependencies and create the tables

From the project root in the VS Code terminal, run:

```bash
pnpm install --frozen-lockfile
pnpm db:push
```

`pnpm db:push` generates and applies the Drizzle MySQL migrations, including the users table, final competition results, and leaderboard publication setting.

## 6. Run Codiz in VS Code

Use this as the normal development command:

```bash
pnpm dev
```

The terminal will report a URL similar to:

```text
Server running on http://localhost:3000/
```

Open that address in a browser. If port 3000 is already in use, Codiz automatically selects the next available port.

## 7. Verify the app and code executor

In a second VS Code terminal, run:

```bash
pnpm check
pnpm test
curl http://localhost:3000/api/execute/health
```

The health response should mark `python`, `gcc`, `gpp`, `javac`, and `java` as `true`. If `javac` is false, install the JDK again with `sudo apt install -y default-jdk`.

## 8. Optional VS Code Run/Debug button

Create `.vscode/launch.json` in the project folder with this content if you want to launch Codiz with **Run and Debug** (`F5`).

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Codiz: Start Development Server",
      "type": "node",
      "request": "launch",
      "runtimeExecutable": "pnpm",
      "runtimeArgs": ["dev"],
      "console": "integratedTerminal",
      "envFile": "${workspaceFolder}/.env"
    }
  ]
}
```

## Organizer login and security

Use the organizer credentials configured for your private deployment. Do not publish organizer credentials in this repository or share them with participants. Rotate the organizer password and `JWT_SECRET` before using a publicly reachable deployment.

Keep the development server on `localhost`; the executor compiles participant code on the same computer, so it should not be exposed to an untrusted public network without stronger isolated execution infrastructure.

## Common issues

| Symptom | Fix |
|---|---|
| `python3: command not found` or `javac: not found` | Use WSL/Linux and repeat the packages in Step 2. |
| `The results database is unavailable` | Confirm the Docker container is running with `docker ps`, then check `DATABASE_URL` in `.env`. |
| `ECONNREFUSED 127.0.0.1:3306` | Run `docker start codiz-mysql` and wait for MySQL to finish starting. |
| Port 3000 is occupied | Open the next URL printed by `pnpm dev`, or stop the conflicting process. |
| Public leaderboard is empty | Sign in as organizer, open **Admin → Settings**, and enable **Publish final rankings**. |

## References

[1]: https://code.visualstudio.com/docs "Visual Studio Code documentation"
[2]: https://nodejs.org/en/download "Node.js downloads"
[3]: https://pnpm.io/installation "pnpm installation"
[4]: https://code.visualstudio.com/docs/remote/wsl "Developing in WSL with VS Code"
[5]: https://docs.docker.com/desktop/features/wsl/ "Docker Desktop WSL 2 backend"
