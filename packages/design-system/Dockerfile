# Multi-stage build for UI Storybook
FROM node:26-alpine AS base

# Use the same pnpm release as CI.
WORKDIR /app
COPY package.json ./
RUN npm install -g "$(node -p 'require("./package.json").packageManager')"

# Install build dependencies
FROM base AS deps
WORKDIR /app

# Copy workspace configuration files
COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY patches ./patches

# Copy package.json files for all packages for proper dependency installation
COPY packages/design-system/package.json ./packages/design-system/
COPY packages/mcp-core/package.json ./packages/mcp-core/
COPY packages/configs/publishing/package.json ./packages/configs/publishing/
COPY packages/configs/playwright-config/package.json ./packages/configs/playwright-config/
COPY packages/configs/rsbuild-config/package.json ./packages/configs/rsbuild-config/
COPY packages/configs/tailwind-config/package.json ./packages/configs/tailwind-config/
COPY packages/configs/typescript-config/package.json ./packages/configs/typescript-config/
COPY packages/configs/rstest-config/package.json ./packages/configs/rstest-config/

# Install dependencies
RUN pnpm install --frozen-lockfile --filter=@wallarm-org/design-system...

# Build Storybook
FROM base AS builder
WORKDIR /app

# Copy node_modules from previous stage
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages ./packages

# Copy source code
COPY . .

# Build configs and the metadata schemas
RUN pnpm build:configs && pnpm --filter=@wallarm-org/mcp-core build

# Build Storybook
RUN pnpm --filter=@wallarm-org/design-system build-storybook

# Production stage - Nginx for static files
FROM nginx:alpine AS production

# Copy built Storybook
COPY --from=builder /app/packages/design-system/storybook-static /usr/share/nginx/html

# Nginx configuration for Storybook
COPY packages/design-system/nginx.conf /etc/nginx/conf.d/default.conf

# Configure nginx to run without root
RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chown -R nginx:nginx /var/cache/nginx && \
    touch /var/run/nginx.pid && \
    chown -R nginx:nginx /var/run/nginx.pid && \
    chmod -R 755 /usr/share/nginx/html

# Expose port
EXPOSE 80

# Start command
CMD ["nginx", "-g", "daemon off;"]
