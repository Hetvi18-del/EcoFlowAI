/**
 * Multer Upload Middleware
 * Handles file uploads for complaints, waste images, and profiles
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const ensureDir = (dir) => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

const storage = (dest) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadPath = path.join(__dirname, `../../uploads/${dest}`);
      ensureDir(uploadPath);
      cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname);
      const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
      cb(null, name);
    },
  });

const imageFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);

  if (ext && mime) {
    return cb(null, true);
  }

  cb(new Error('Only images (jpeg, jpg, png, webp) are allowed'));
};

const audioFilter = (req, file, cb) => {
  const allowed = /mp3|wav|ogg|webm|m4a/;

  if (allowed.test(path.extname(file.originalname).toLowerCase())) {
    return cb(null, true);
  }

  cb(new Error('Only audio files are allowed'));
};

// Complaint Images
const uploadComplaintImages = multer({
  storage: storage('complaints'),
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 5,
  },
}).array('images', 5);

// Completion Images (NEW)
const uploadCompletionImages = multer({
  storage: storage('completions'),
  fileFilter: imageFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 5,
  },
}).array('images', 5);

// Waste Image
const uploadWasteImage = multer({
  storage: storage('waste-images'),
  fileFilter: imageFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
}).single('wasteImage');

// Avatar
const uploadAvatar = multer({
  storage: storage('avatars'),
  fileFilter: imageFilter,
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
  },
}).single('avatar');

// Voice Note
const uploadVoice = multer({
  storage: storage('voice-notes'),
  fileFilter: audioFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
}).single('voiceNote');

const handleUpload = (uploader) => (req, res, next) => {
  uploader(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({
        success: false,
        message: `Upload error: ${err.message}`,
      });
    }

    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    next();
  });
};

module.exports = {
  uploadComplaintImages: handleUpload(uploadComplaintImages),
  uploadCompletionImages: handleUpload(uploadCompletionImages), // <-- Added
  uploadWasteImage: handleUpload(uploadWasteImage),
  uploadAvatar: handleUpload(uploadAvatar),
  uploadVoice: handleUpload(uploadVoice),
};