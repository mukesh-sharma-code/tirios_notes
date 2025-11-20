const { body, param, validationResult } = require('express-validator');
const asyncErrorHandler = require('../middlewares/helpers/asyncErrorHandler');
const ErrorHandler = require('../utils/errorHandler');

/**
 * Validation middleware for note body (title and content)
 */
const validateNote = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Content is required')
    .isLength({ min: 1, max: 5000 })
    .withMessage('Content must be between 1 and 5000 characters')
];

/**
 * Validation middleware for note ID parameter
 */
const validateId = [
  param('id')
    .notEmpty()
    .withMessage('Note ID is required')
    .matches(/^\d+$/)
    .withMessage('Note ID must be a valid number')
];

/**
 * Error handler for validation errors
 */
const handleValidationErrors = asyncErrorHandler(async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return next(new ErrorHandler(errors.array()[0].msg, 400));
  }
  next();
});

module.exports = {
  validateNote,
  validateId,
  handleValidationErrors
};

