# Backend Dockerfile
FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Copy package files
COPY package.json ./

# Install only production dependencies
RUN npm install --only=production

# Copy built application from base stage
COPY --from=base /app/dist ./dist

# Expose port
EXPOSE 3000

# No health check - removed for faster deployment

# Start the application
CMD ["node", "dist/index.js"]
