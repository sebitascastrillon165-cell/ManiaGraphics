const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const express = require('express');
const multer = require('multer');
const { ApiError } = require('../utils');

const MIME_EXT = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif'
};

module.exports = function uploadRoutes({ uploadsDir, authenticate, requireRole }) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadsDir),
    filename: (_req, file, cb) => {
      const ext = MIME_EXT[file.mimetype] || path.extname(file.originalname || '').toLowerCase() || '.png';
      cb(null, `img-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
  });
  const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (_req, file, cb) => {
      if (!MIME_EXT[file.mimetype]) {
        return cb(new ApiError(400, 'Formato no permitido. Sube una imagen PNG, JPG, WEBP o GIF.'));
      }
      return cb(null, true);
    }
  });

  const router = express.Router();
  router.post('/', authenticate, requireRole('admin', 'gestor'), (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          const message = err.code === 'LIMIT_FILE_SIZE' ? 'La imagen supera el límite de 5 MB' : `Error al subir la imagen: ${err.message}`;
          return next(new ApiError(400, message));
        }
        return next(err);
      }
      if (!req.file) return next(new ApiError(400, 'Debes seleccionar una imagen para subir'));
      return res.status(201).json({
        url: `/uploads/${req.file.filename}`,
        filename: req.file.filename,
        size: req.file.size,
        message: 'Imagen subida correctamente'
      });
    });
  });

  return router;
};
