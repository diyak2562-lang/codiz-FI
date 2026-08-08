FROM node:22-slim

# Install Python, C/C++ compilers, and Java runtime in one layer
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip python3-dev \
    gcc g++ make \
    default-jre \
    && rm -rf /var/lib/apt/lists/* \
    && ln -sf /usr/bin/python3 /usr/local/bin/python

# Verify compilers exist at expected paths
RUN test -x /usr/bin/python3 && test -x /usr/bin/gcc && test -x /usr/bin/g++ && test -x /usr/bin/java && echo "All binaries verified"

WORKDIR /app
COPY . .
RUN npm install -g corepack@latest && corepack pnpm install && corepack pnpm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "dist/index.js"]
