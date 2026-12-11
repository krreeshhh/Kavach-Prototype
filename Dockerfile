# Bun-based multi-stage build for Next.js App Router
FROM oven/bun:latest AS builder

WORKDIR /app

# Copy dependency specifications and lockfile
COPY package.json bun.lock* ./

# Install dependencies using Bun
RUN bun install

# Copy application source
COPY . .

# Build Next.js application using Bun
ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production

RUN bun run build

# Production Runner Image
FROM oven/bun:latest AS runner

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    NEXT_TELEMETRY_DISABLED=1

# Copy built application output
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public

EXPOSE 3000

CMD ["bun", "run", "start"]
