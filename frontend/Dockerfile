# Build Stage
FROM m.daocloud.io/docker.io/library/node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Setup npm mirror
RUN npm config set registry https://registry.npmmirror.com

#  Fast Install with CI
RUN npm ci

# Copy source code
COPY . .

# Build for production (Vite)
# Note: vite-plugin-electron might attempt to build electron parts, 
# but we only care about the renderer (web) part for Docker.
# We skip electron build by just running vite build which outputs to dist/
RUN npm run build

# Production Stage
FROM m.daocloud.io/docker.io/library/nginx:alpine

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Expose port
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
