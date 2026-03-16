const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const rateLimit = require("express-rate-limit");
const { run, get } = require("../config/db");
const { authenticateToken } = require("../middleware/auth.middleware");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "your_super_secure_jwt_secret_key";
const JWT_EXPIRE = process.env.JWT_EXPIRE || "24h";

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: {
    success: false,
    error: {
      message: "Too many attempts, please try again later",
      statusCode: 429
    }
  }
});

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        message: "Validation failed",
        statusCode: 400,
        details: errors.array()
      }
    });
  }
  next();
};

// Register endpoint
router.post(
  "/register",
  authLimiter,
  [
    body("username")
      .trim()
      .isLength({ min: 3, max: 30 })
      .withMessage("Username must be 3-30 characters")
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage("Username can only contain letters, numbers, and underscores"),
    body("email")
      .trim()
      .isEmail()
      .normalizeEmail()
      .withMessage("Valid email is required"),
    body("password")
      .isLength({ min: 6 })
      .withMessage("Password must be at least 6 characters")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { username, email, password } = req.body;

      // Hash password
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      // Insert user into database
      const result = await run(
        "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)",
        [username, email, passwordHash]
      );

      // Generate JWT token
      const token = jwt.sign(
        { userId: result.id, username, email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRE }
      );

      res.status(201).json({
        success: true,
        data: {
          user: {
            id: result.id,
            username,
            email
          },
          token
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Login endpoint
router.post(
  "/login",
  authLimiter,
  [
    body("username").trim().notEmpty().withMessage("Username is required"),
    body("password").notEmpty().withMessage("Password is required")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { username, password } = req.body;

      // Find user by username
      const user = await get(
        "SELECT id, username, email, password_hash, avatar_url, status, created_at FROM users WHERE username = ?",
        [username]
      );

      if (!user) {
        return res.status(401).json({
          success: false,
          error: {
            message: "Invalid credentials",
            statusCode: 401
          }
        });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: {
            message: "Invalid credentials",
            statusCode: 401
          }
        });
      }

      // Generate JWT token
      const token = jwt.sign(
        { userId: user.id, username: user.username, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRE }
      );

      // Remove password_hash from response
      const { password_hash, ...userWithoutPassword } = user;

      res.json({
        success: true,
        data: {
          user: userWithoutPassword,
          token
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get current user endpoint
router.get("/me", authenticateToken, async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user
    }
  });
});

// Refresh token endpoint
router.post("/refresh", authenticateToken, async (req, res, next) => {
  try {
    const { user } = req;

    // Generate new token
    const token = jwt.sign(
      { userId: user.id, username: user.username, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRE }
    );

    res.json({
      success: true,
      data: {
        token
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
