# ── Stage 1: Build ────────────────────────────────────────────────
# Use Node to install dependencies and compile the React app
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first — Docker caches this layer separately
# so npm ci only re-runs when dependencies actually change
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# ── Stage 2: Serve ────────────────────────────────────────────────
# Throw away Node entirely — only copy the compiled dist/ into nginx
# Final image is ~25MB instead of ~400MB
FROM nginx:alpine AS production

# Copy compiled app from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy our custom nginx config (handles SPA routing + caching)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
