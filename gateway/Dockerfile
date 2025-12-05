FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Expose HTTP port
EXPOSE 4000

# Start the gateway
CMD ["node", "src/index.js"]
