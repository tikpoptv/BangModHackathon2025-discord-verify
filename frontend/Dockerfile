# Frontend Dockerfile
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Accept build-time environment variables
ARG VITE_API_BASE_URL
ARG VITE_NODE_ENV

# Set environment variables for build
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_NODE_ENV=$VITE_NODE_ENV

# Build for production
RUN npm run build

# Expose port
EXPOSE 5173

# No health check - removed for faster deployment

# Start preview server (serves built files) with explicit host binding
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
