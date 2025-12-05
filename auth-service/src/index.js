const grpc = require('@grpc/grpc-js');
require('dotenv').config();

const { createServer } = require('./grpc-server');
const { runMigrations, closePool } = require('./db/connection');

const GRPC_PORT = process.env.GRPC_PORT || 5001;

/**
 * Start the Auth Service
 */
async function start() {
  console.log('🚀 Starting Auth Service...\n');

  try {
    // Run database migrations
    await runMigrations();
    console.log('');

    // Create gRPC server
    const server = createServer();

    // Bind server to port
    server.bindAsync(
      `0.0.0.0:${GRPC_PORT}`,
      grpc.ServerCredentials.createInsecure(),
      (error, port) => {
        if (error) {
          console.error('❌ Failed to bind server:', error);
          process.exit(1);
        }

        console.log(`✅ Auth Service listening on port ${port}`);
        console.log(`📡 gRPC server ready to accept connections\n`);
        console.log('Service Details:');
        console.log(`  - Protocol: gRPC`);
        console.log(`  - Port: ${port}`);
        console.log(`  - Environment: ${process.env.NODE_ENV || 'development'}`);
        console.log(`  - JWT Secret: ${process.env.JWT_SECRET ? '***configured***' : '⚠️  using default'}`);
        console.log('');
      }
    );
  } catch (error) {
    console.error('❌ Failed to start Auth Service:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
function shutdown() {
  console.log('\n📴 Shutting down Auth Service...');

  closePool()
    .then(() => {
      console.log('✅ Auth Service shut down successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Error during shutdown:', error);
      process.exit(1);
    });
}

// Handle shutdown signals
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Handle uncaught errors
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
  shutdown();
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  shutdown();
});

// Start the service
start();
