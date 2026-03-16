const express = require("express");
const { body, param, validationResult } = require("express-validator");
const { get, all, run } = require("../config/db");
const { authenticateToken } = require("../middleware/auth.middleware");

const router = express.Router();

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

// Search users
router.get("/search", authenticateToken, async (req, res, next) => {
  try {
    const { q } = req.query;
    const currentUserId = req.user.id;

    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: {
          message: "Search query must be at least 2 characters",
          statusCode: 400
        }
      });
    }

    const searchTerm = `%${q.trim()}%`;

    const users = await all(
      `SELECT id, username, email, avatar_url, status, last_seen, created_at 
       FROM users 
       WHERE (username LIKE ? OR email LIKE ?) 
       AND id != ?
       LIMIT 20`,
      [searchTerm, searchTerm, currentUserId]
    );

    res.json({
      success: true,
      data: {
        users
      }
    });
  } catch (error) {
    next(error);
  }
});

// Get user by ID
router.get(
  "/:id",
  authenticateToken,
  [param("id").isInt().withMessage("Invalid user ID")],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const userId = parseInt(req.params.id);

      const user = await get(
        `SELECT id, username, email, avatar_url, status, last_seen, created_at 
         FROM users 
         WHERE id = ?`,
        [userId]
      );

      if (!user) {
        return res.status(404).json({
          success: false,
          error: {
            message: "User not found",
            statusCode: 404
          }
        });
      }

      res.json({
        success: true,
        data: {
          user
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get user's contacts
router.get("/contacts/list", authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;

    const contacts = await all(
      `SELECT u.id, u.username, u.email, u.avatar_url, u.status, u.last_seen, c.created_at as added_at
       FROM contacts c
       JOIN users u ON c.contact_id = u.id
       WHERE c.user_id = ?
       ORDER BY u.username ASC`,
      [userId]
    );

    res.json({
      success: true,
      data: {
        contacts
      }
    });
  } catch (error) {
    next(error);
  }
});

// Add contact
router.post(
  "/contacts/add",
  authenticateToken,
  [body("contactId").isInt().withMessage("Valid contact ID is required")],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const userId = req.user.id;
      const contactId = parseInt(req.body.contactId);

      if (userId === contactId) {
        return res.status(400).json({
          success: false,
          error: {
            message: "Cannot add yourself as a contact",
            statusCode: 400
          }
        });
      }

      // Check if contact exists
      const contact = await get("SELECT id FROM users WHERE id = ?", [contactId]);
      if (!contact) {
        return res.status(404).json({
          success: false,
          error: {
            message: "User not found",
            statusCode: 404
          }
        });
      }

      // Add contact
      await run(
        "INSERT INTO contacts (user_id, contact_id) VALUES (?, ?)",
        [userId, contactId]
      );

      res.status(201).json({
        success: true,
        message: "Contact added successfully"
      });
    } catch (error) {
      next(error);
    }
  }
);

// Remove contact
router.delete(
  "/contacts/:contactId",
  authenticateToken,
  [param("contactId").isInt().withMessage("Valid contact ID is required")],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const userId = req.user.id;
      const contactId = parseInt(req.params.contactId);

      const result = await run(
        "DELETE FROM contacts WHERE user_id = ? AND contact_id = ?",
        [userId, contactId]
      );

      if (result.changes === 0) {
        return res.status(404).json({
          success: false,
          error: {
            message: "Contact not found",
            statusCode: 404
          }
        });
      }

      res.json({
        success: true,
        message: "Contact removed successfully"
      });
    } catch (error) {
      next(error);
    }
  }
);

// Update user status
router.patch("/status", authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { status } = req.body;

    const validStatuses = ["online", "offline", "away", "busy"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: {
          message: "Invalid status value",
          statusCode: 400
        }
      });
    }

    await run(
      "UPDATE users SET status = ?, last_seen = CURRENT_TIMESTAMP WHERE id = ?",
      [status, userId]
    );

    res.json({
      success: true,
      message: "Status updated successfully"
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
