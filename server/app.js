const express = require("express");
const path = require("path");
const bodyParser = require("body-parser");
const cookieParser = require("cookie-parser");
const fileUpload = require("express-fileupload");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const timeout = require("connect-timeout");
const userRouter = require("./routes/userRoute");
const notesRouter = require("./routes/notesRoute");
const ErrorHandler = require("./utils/errorHandler");
const logger = require("./utils/logger");
const requestIdMiddleware = require("./middlewares/requestId");
const apiLogger = require("./middlewares/apiLogger");
const constants = require("./constants");

const app = express();

// config
if (process.env.NODE_ENV !== "production") {
  require("dotenv").config({ path: "server/config/config.env" });
}

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false // Allow embedding if needed
}));

// Compression
app.use(compression());

// Request timeout
app.use(timeout(`${constants.SERVICE.REQUEST_TIMEOUT}ms`));
app.use((req, res, next) => {
  if (!req.timedout) next();
});

// Request ID middleware (must be early)
app.use(requestIdMiddleware);

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || 
                          [process.env.FRONTEND_URL || "http://localhost:3000"];
    
    // Allow requests with no origin (mobile apps, curl, etc.)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
  maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));

// Body parsing with size limits
app.use(express.json({ limit: constants.SERVICE.BODY_SIZE_LIMIT }));
app.use(cookieParser());
app.use(bodyParser.urlencoded({ extended: true, limit: constants.SERVICE.BODY_SIZE_LIMIT }));

// API request logging (simple custom logger)
app.use(apiLogger);

app.use('/api/user', userRouter);
app.use('/api/notes', notesRouter);
app.use(fileUpload());

// deployment
__dirname = path.resolve();
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(__dirname, "/frontend/build")));

  app.get("*", (req, res) => {
    res.sendFile(path.resolve(__dirname, "frontend", "build", "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("Server is Running! 🚀");
  });
}

// Error handling middleware
app.use((err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.message = err.message || "Internal Server Error";

  // Log error with context
  logger.error('Error occurred', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    requestId: req.id,
    statusCode: err.statusCode
  });

  // Don't leak error details in production
  const isDevelopment = process.env.NODE_ENV === "development";
  const errorResponse = {
    success: false,
    message: err.statusCode === 500 && !isDevelopment 
      ? 'Internal Server Error' 
      : err.message,
    requestId: req.id
  };

  // Only include stack trace in development
  if (isDevelopment) {
    errorResponse.stack = err.stack;
    errorResponse.path = req.path;
  }

  res.status(err.statusCode).json(errorResponse);
});

module.exports = app;
