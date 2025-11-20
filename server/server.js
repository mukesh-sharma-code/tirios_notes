const cluster = require('cluster');
const os = require('os');
const app = require('./app');
const connectDatabase = require('./config/database');
const { connectRedis, disconnectRedis } = require('./config/redis');
const cloudinary = require('cloudinary');

const PORT = process.env.PORT || 3099;
const numCPUs = process.env.NODE_ENV === 'production' ? os.cpus().length : 1;
const ENABLE_CLUSTERING = process.env.ENABLE_CLUSTERING === 'true' || false;

// UncaughtException Error
process.on('uncaughtException', (err) => {
    console.log(`Error: ${err.message}`);
    process.exit(1);
});

// Unhandled Promise Rejection
process.on('unhandledRejection', (err) => {
    console.log(`Error: ${err.message}`);
});

// Graceful shutdown
const gracefulShutdown = async (signal) => {
    console.log(`\n${signal} received. Starting graceful shutdown...`);
    
    try {
        await disconnectRedis();
        process.exit(0);
    } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
    }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Cloudinary config
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Start server function
const startServer = async () => {
    try {
        // Connect to Redis
        await connectRedis();
        
        // connectDatabase(); // Uncomment if needed

const server = app.listen(PORT, () => {
            console.log(`🚀 Server running on port ${PORT}`);
            console.log(`📦 Worker PID: ${process.pid}`);
            console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
        });

        // Handle server errors
        server.on('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                console.error(`Port ${PORT} is already in use`);
                process.exit(1);
            }
            throw error;
        });

        return server;
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

// Clustering setup
const isPrimary = cluster.isPrimary || cluster.isMaster; // Support both old and new Node.js versions

if (ENABLE_CLUSTERING && isPrimary) {
    console.log(`👑 Primary process ${process.pid} is running`);
    console.log(`🔄 Starting ${numCPUs} workers...`);

    // Fork workers
    for (let i = 0; i < numCPUs; i++) {
        cluster.fork();
    }

    // Handle worker exit
    cluster.on('exit', (worker, code, signal) => {
        console.log(`❌ Worker ${worker.process.pid} died (${signal || code}). Restarting...`);
        cluster.fork();
    });

    // Handle worker online
    cluster.on('online', (worker) => {
        console.log(`✅ Worker ${worker.process.pid} is online`);
});
} else {
    // Worker process or single process mode
    startServer();
}
