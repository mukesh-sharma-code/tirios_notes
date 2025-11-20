const express = require('express');
const {
  createNote,
  getAllNotes,
  getNoteById,
  updateNote,
  deleteNote,
  getHealth
} = require('../controllers/notesController');
const { apiLimiter, writeLimiter } = require('../middlewares/rateLimiter');
const {
  validateNote,
  validateId,
  handleValidationErrors
} = require('../helpers/notesValidation');

const router = express.Router();

// Health check endpoint
router.get('/health', getHealth);

// GET /notes - Get all notes
router.get('/', apiLimiter, getAllNotes);

// GET /notes/:id - Get a specific note
router.get('/:id', apiLimiter, validateId, handleValidationErrors, getNoteById);

// POST /notes - Create a new note
router.post(
  '/',
  writeLimiter,
  validateNote,
  handleValidationErrors,
  createNote
);

// PUT /notes/:id - Update a note
router.put(
  '/:id',
  writeLimiter,
  validateId,
  validateNote,
  handleValidationErrors,
  updateNote
);

// DELETE /notes/:id - Delete a note
router.delete(
  '/:id',
  writeLimiter,
  validateId,
  handleValidationErrors,
  deleteNote
);

module.exports = router;

