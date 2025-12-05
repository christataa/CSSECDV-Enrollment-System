# STDISCM - Student Enrollment Management System (Phase 4)

A university course enrollment and grade management system built with microservices architecture using gRPC.

## Prerequisites

- Docker and Docker Compose
- Node.js 18+ (for local development)
- PostgreSQL 15 (if running without Docker)

## Quick Start (Docker)

```bash
# Start all services
docker-compose up --build
```

This will automatically set up PostgreSQL with the correct credentials.

## PostgreSQL Setup (Local Development)

If you're running the services locally without Docker, you need to set up PostgreSQL with the following credentials:

### Database Credentials

| Setting | Value |
|---------|-------|
| **Host** | `localhost` |
| **Port** | `5432` |
| **Database** | `enrollment_system` |
| **Username** | `postgres` |
| **Password** | `postgres` |

### Connection String

```
postgresql://postgres:postgres@localhost:5432/enrollment_system
```

### Setup Steps

1. Install PostgreSQL 15 on your machine

2. Create the database:
   ```bash
   psql -U postgres -c "CREATE DATABASE enrollment_system;"
   ```

3. Run the seed script to populate test data:
   ```bash
   psql -U postgres -d enrollment_system -f scripts/seed.sql
   ```

4. Set the environment variable for each service:
   ```bash
   export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/enrollment_system
   ```

## Test Credentials

All test users have the same password: `pass123`

| Role | Username | Password |
|------|----------|----------|
| Student | `student1` - `student10` | `pass123` |
| Faculty | `faculty1`, `faculty2` | `pass123` |

## Services & Ports

| Service | Port | URL |
|---------|------|-----|
| Frontend | 3000 | http://localhost:3000 |
| API Gateway | 4000 | http://localhost:4000 |
| Auth Service | 5001 | gRPC |
| Course Service | 5002 | gRPC |
| Grade Service | 5003 | gRPC |
| PostgreSQL | 5432 | - |

## Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/enrollment_system
JWT_SECRET=your-secret-key-change-in-production
HOST_IP=localhost
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Running Individual Services (Local Development)

```bash
# Install dependencies for all services
./install-all.sh

# Or manually for each service:
cd auth-service && npm install
cd course-service && npm install
cd grade-service && npm install
cd gateway && npm install
cd frontend && npm install
```

## Health Check

Verify the gateway is running:
```bash
curl http://localhost:4000/health
```
