#!/bin/bash

# Install dependencies for all services
# Run this before running docker-compose for the first time

echo "📦 Installing dependencies for all services..."
echo ""

# Install gateway dependencies
echo "🔧 Installing gateway dependencies..."
cd gateway
npm install
cd ..
echo "✅ Gateway dependencies installed"
echo ""

# Install auth-service dependencies
echo "🔧 Installing auth-service dependencies..."
cd auth-service
npm install
cd ..
echo "✅ Auth service dependencies installed"
echo ""

# Install course-service dependencies
echo "🔧 Installing course-service dependencies..."
cd course-service
npm install
cd ..
echo "✅ Course service dependencies installed"
echo ""

# Install grade-service dependencies
echo "🔧 Installing grade-service dependencies..."
cd grade-service
npm install
cd ..
echo "✅ Grade service dependencies installed"
echo ""

# Install frontend dependencies
echo "🔧 Installing frontend dependencies..."
cd frontend
npm install
cd ..
echo "✅ Frontend dependencies installed"
echo ""

# Install scripts dependencies
echo "🔧 Installing scripts dependencies..."
cd scripts
npm install
cd ..
echo "✅ Scripts dependencies installed"
echo ""

echo "🎉 All dependencies installed successfully!"
echo ""
echo "Next steps:"
echo "  1. Start Docker Desktop"
echo "  2. Run: docker-compose up -d"
echo "  3. Run: cd scripts && npm run generate-seed && cd .."
echo "  4. Run: docker exec -i enrollment-db psql -U postgres -d enrollment_system < scripts/seed.sql"
echo "  5. Open: http://localhost:3000"
