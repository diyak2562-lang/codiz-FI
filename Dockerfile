FROM node:22-slim

# Codiz executes Python, C, C++, and Java submissions on the server.
# The Java compiler is required for the Java round, not only the runtime.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates curl python3 \
    gcc g++ make \
    default-jdk-headless \
    && rm -rf /var/lib/apt/lists/* \
    && ln -sf /usr/bin/python3 /usr/local/bin/python

# Verify every compiler/runtime used by server/codeExecution.ts exists.
RUN test -x /usr/bin/python3 \
    && test -x /usr/bin/gcc \
    && test -x /usr/bin/g++ \
    && test -x /usr/bin/javac \
    && test -x /usr/bin/java \
    && echo "All execution toolchains verified"

WORKDIR /app
COPY . .
RUN npm install -g corepack@latest && corepack pnpm install && corepack pnpm run build
ENV NODE_ENV=production
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl --fail http://127.0.0.1:${PORT:-3000}/api/execute/health || exit 1
CMD ["node", "dist/index.js"]
