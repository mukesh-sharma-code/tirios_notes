const notesService = require('../services/notesService');
const { getRedisClient } = require('../config/redis');
const validator = require('validator');
const constants = require('../constants');
const logger = require('../utils/logger');
const {
  sendSuccess,
  sendError
} = require('../utils/responseHandler');
const {
  cacheNote,
  deleteCachedNote,
  initializeNotesList,
  getPaginatedNotesFromRedis
} = require('../helpers/notesHelper');

// Create a new note
exports.createNote = async (req, res) => {
  const FUNCTION_NAME = 'createNote';
  try {
    const { title, content } = req.body;

    // Validation
    if (!title || !title.trim()) {
      return sendError(req, res, constants.RES_MESSAGES.VALIDATION.TITLE_REQUIRED, constants.STATUS_CODES.BAD_REQUEST);
    }
    if (!content || !content.trim()) {
      return sendError(req, res, constants.RES_MESSAGES.VALIDATION.CONTENT_REQUIRED, constants.STATUS_CODES.BAD_REQUEST);
    }

    // Sanitize input to prevent XSS
    const sanitizedTitle = validator.escape(title.trim());
    const sanitizedContent = validator.escape(content.trim());

    // Create note with sanitized input
    const note = notesService.createNote(sanitizedTitle, sanitizedContent);
    
    logger.info('Note created', { noteId: note.id, requestId: req.id });

    // Update Redis cache (add to list + cache note)
    const redisClient = getRedisClient();
    if (redisClient) {
      await cacheNote(redisClient, note, req.id, true); // true = add to list
    }

    return sendSuccess(req, res, note, constants.RES_MESSAGES.NOTE.CREATED, constants.STATUS_CODES.CREATED);
  } catch (error) {
    logger.error(`Error in ${FUNCTION_NAME}`, { error: error.message, requestId: req.id });
    return sendError(req, res, 'Internal server error', constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
};

// Get all notes with pagination
exports.getAllNotes = async (req, res) => {
  const FUNCTION_NAME = 'getAllNotes';
  try {
    const page = parseInt(req.query.page) || constants.PAGINATION.DEFAULT_PAGE;
    const limit = Math.min(
      parseInt(req.query.limit) || constants.PAGINATION.DEFAULT_LIMIT,
      constants.PAGINATION.MAX_LIMIT
    );

    const redisClient = getRedisClient();
    let result = null;

    // Try to get from Redis cache
    if (redisClient) {
      // Initialize list if empty
      await initializeNotesList(redisClient, req.id);
      
      // Get paginated notes from Redis
      result = await getPaginatedNotesFromRedis(redisClient, page, limit, req.id);
    }

    // Fallback to service if Redis unavailable or cache miss
    if (!result) {
      const allNotes = notesService.getAllNotes();
      const total = allNotes.length;
      const offset = (page - 1) * limit;
      const notes = allNotes.slice(offset, offset + limit);
      const totalPages = Math.ceil(total / limit);

      result = {
        notes,
        total,
        page,
        limit,
        totalPages
      };
    }

    return sendSuccess(req, res, {
      notes: result.notes,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages
      }
    });
  } catch (error) {
    logger.error(`Error in ${FUNCTION_NAME}`, { error: error.message, requestId: req.id });
    return sendError(req, res, 'Internal server error', constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
};

// Get a specific note by ID
exports.getNoteById = async (req, res) => {
  const FUNCTION_NAME = 'getNoteById';
  try {
    const { id } = req.params;
    const redisClient = getRedisClient();
    let note = null;

    // Try to get from cache
    if (redisClient) {
      try {
        const cached = await redisClient.get(constants.CACHE.KEYS.NOTE(id));
        if (cached) {
          note = JSON.parse(cached);
        }
      } catch (error) {
        logger.error('Redis cache read error', { error: error.message, requestId: req.id });
      }
    }

    // If not in cache, get from service
    if (!note) {
      note = notesService.getNoteById(id);
      if (!note) {
        return sendError(req, res, constants.RES_MESSAGES.NOTE.NOT_FOUND, constants.STATUS_CODES.NOT_FOUND);
      }
      // Cache it for next time
      await cacheNote(redisClient, note, req.id);
    }

    return sendSuccess(req, res, note);
  } catch (error) {
    logger.error(`Error in ${FUNCTION_NAME}`, { error: error.message, requestId: req.id });
    return sendError(req, res, 'Internal server error', constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
};

// Update a note
exports.updateNote = async (req, res) => {
  const FUNCTION_NAME = 'updateNote';
  try {
    const { id } = req.params;
    const { title, content } = req.body;

    // Check if note exists
    const existingNote = notesService.getNoteById(id);
    if (!existingNote) {
      return sendError(req, res, constants.RES_MESSAGES.NOTE.NOT_FOUND, constants.STATUS_CODES.NOT_FOUND);
    }

    // Validation
    if (!title || !title.trim()) {
      return sendError(req, res, constants.RES_MESSAGES.VALIDATION.TITLE_REQUIRED, constants.STATUS_CODES.BAD_REQUEST);
    }
    if (!content || !content.trim()) {
      return sendError(req, res, constants.RES_MESSAGES.VALIDATION.CONTENT_REQUIRED, constants.STATUS_CODES.BAD_REQUEST);
    }

    // Sanitize input
    const sanitizedTitle = validator.escape(title.trim());
    const sanitizedContent = validator.escape(content.trim());

    // Update note with sanitized input
    const note = notesService.updateNote(id, sanitizedTitle, sanitizedContent);
    
    logger.info('Note updated', { noteId: note.id, requestId: req.id });

    // Update cache with new note data
    await cacheNote(getRedisClient(), note, req.id);

    return sendSuccess(req, res, note, constants.RES_MESSAGES.NOTE.UPDATED);
  } catch (error) {
    logger.error(`Error in ${FUNCTION_NAME}`, { error: error.message, requestId: req.id });
    return sendError(req, res, 'Internal server error', constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
};

// Delete a note
exports.deleteNote = async (req, res) => {
  const FUNCTION_NAME = 'deleteNote';
  try {
    const { id } = req.params;

    // Check if note exists
    const existingNote = notesService.getNoteById(id);
    if (!existingNote) {
      return sendError(req, res, constants.RES_MESSAGES.NOTE.NOT_FOUND, constants.STATUS_CODES.NOT_FOUND);
    }

    // Delete note
    const deleted = notesService.deleteNote(id);

    if (!deleted) {
      return sendError(req, res, constants.RES_MESSAGES.NOTE.DELETE_FAILED, constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
    }

    // Delete from Redis cache (remove from list + delete cache)
    const redisClient = getRedisClient();
    if (redisClient) {
      await deleteCachedNote(redisClient, id, req.id);
    }
    
    logger.info('Note deleted', { noteId: id, requestId: req.id });

    return sendSuccess(req, res, {}, constants.RES_MESSAGES.NOTE.DELETED);
  } catch (error) {
    logger.error(`Error in ${FUNCTION_NAME}`, { error: error.message, requestId: req.id });
    return sendError(req, res, 'Internal server error', constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
};

// Health check endpoint with actual service verification
exports.getHealth = async (req, res) => {
  const FUNCTION_NAME = 'getHealth';
  try {
    const redisClient = getRedisClient();

    // Check Redis health
    let redisHealth = { status: 'disconnected' };
    if (redisClient) {
      try {
        const start = Date.now();
        await redisClient.ping();
        const latency = Date.now() - start;
        redisHealth = { status: 'connected', latency: `${latency}ms` };
      } catch (error) {
        redisHealth = { status: 'error', error: error.message };
      }
    }

    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      workerId: process.pid,
      memory: {
        // heapUsed: Memory currently being used by JavaScript objects (in MB)
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        // heapTotal: Total memory allocated for the JavaScript heap (in MB)
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        // rss: Resident Set Size - Total physical memory used by the process (in MB)
        // Includes heap, code, stack, and other memory segments
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024)
      },
      services: {
        notes: {
          status: 'operational',
          count: notesService.getNotesCount()
        },
        redis: redisHealth
      }
    };

    // Determine overall health status
    const allHealthy = Object.values(health.services).every(service => 
      service.status === 'connected' || service.status === 'operational'
    );
    
    health.status = allHealthy ? 'healthy' : 'degraded';
    const statusCode = allHealthy ? constants.STATUS_CODES.OK : constants.STATUS_CODES.SERVICE_UNAVAILABLE;

    return sendSuccess(req, res, health, null, statusCode);
  } catch (error) {
    logger.error(`Error in ${FUNCTION_NAME}`, { error: error.message, requestId: req.id });
    return sendError(req, res, 'Internal server error', constants.STATUS_CODES.INTERNAL_SERVER_ERROR);
  }
};