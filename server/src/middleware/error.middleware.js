// Global error handling middleware
function errorMiddleware(err, req, res, next) {
  console.error("Error:", err);

  // Default error values
  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  // Handle specific error types
  if (err.name === "ValidationError") {
    statusCode = 400;
    message = err.message;
  }

  if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  // SQLite specific errors
  if (err.message && err.message.includes("UNIQUE constraint failed")) {
    statusCode = 409;
    if (err.message.includes("users.username")) {
      message = "Username already exists";
    } else if (err.message.includes("users.email")) {
      message = "Email already exists";
    } else {
      message = "Duplicate entry";
    }
  }

  if (err.message && err.message.includes("FOREIGN KEY constraint failed")) {
    statusCode = 400;
    message = "Referenced record does not exist";
  }

  // Multer file upload errors
  if (err.code === "LIMIT_FILE_SIZE") {
    statusCode = 413;
    message = "File too large";
  }

  if (err.code === "LIMIT_UNEXPECTED_FILE") {
    statusCode = 400;
    message = "Unexpected field name";
  }

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      statusCode,
      ...(process.env.NODE_ENV === "development" && { stack: err.stack })
    }
  });
}

module.exports = errorMiddleware;
