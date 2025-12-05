FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Expose gRPC port
EXPOSE 5001

# Start the service
CMD ["node", "src/index.js"]
