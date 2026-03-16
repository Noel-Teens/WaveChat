const jwt = require("jsonwebtoken");
const { get } = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "your_super_secure_jwt_secret_key";

// Verify JWT token middleware
async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          message: "Access token required",
          statusCode: 401
        }
      });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);

    // Get user from database
    const user = await get(
      "SELECT id, username, email, avatar_url, status, last_seen, created_at FROM users WHERE id = ?",
      [decoded.userId]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        error: {
          message: "User not found",
          statusCode: 401
        }
      });
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        error: {
          message: "Invalid token",
          statusCode: 401
        }
      });
    }

    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        error: {
          message: "Token expired",
          statusCode: 401
        }
      });
    }

    console.error("Auth middleware error:", error);
    return res.status(500).json({
      success: false,
      error: {
        message: "Authentication error",
        statusCode: 500
      }
    });
  }
}

// Optional auth middleware (doesn't require token but attaches user if present)
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await get(
      "SELECT id, username, email, avatar_url, status, last_seen, created_at FROM users WHERE id = ?",
      [decoded.userId]
    );

    if (user) {
      req.user = user;
    }

    next();
  } catch (error) {
    // Continue without user if token is invalid
    next();
  }
}

module.exports = {
  authenticateToken,
  optionalAuth
};
