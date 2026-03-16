const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024; // 10MB

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    let dest = "uploads/documents/";

    if ([".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"].includes(ext)) {
      dest = "uploads/images/";
    } else if ([".mp4", ".webm", ".ogg", ".mov", ".avi"].includes(ext)) {
      dest = "uploads/videos/";
    }

    cb(null, path.join(__dirname, "../../", dest));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    // Images
    "image/jpeg", "image/png", "image/gif", "image/webp", "image/bmp",
    // Videos
    "video/mp4", "video/webm", "video/ogg", "video/quicktime", "video/x-msvideo",
    // Documents
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain"
  ];

  const allowedExtensions = [
    ".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp",
    ".mp4", ".webm", ".ogg", ".mov", ".avi",
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".txt"
  ];

  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`File type not allowed: ${file.mimetype || ext}`), false);
  }
};

// Create multer upload instance
const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE
  },
  fileFilter
});

module.exports = upload;
