# ---- Base image ----
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Copy package.json and package-lock.json first (better caching)
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Copy rest of the application
COPY . .

# Expose the app port (for local runs)
EXPOSE 3003

# Default command
CMD ["node", "index.js"]
