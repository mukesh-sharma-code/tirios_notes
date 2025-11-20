const constants = require('../constants');
const logger = require('../utils/logger');
const notesService = require('../services/notesService');

/**
 * Helper to cache individual note
 * @param {Object} redisClient - Redis client instance
 * @param {Object} note - Note object to cache
 * @param {string} requestId - Request ID for logging
 * @param {boolean} addToList - Whether to add note ID to the list
 */
const cacheNote = async (redisClient, note, requestId, addToList = false) => {
  try {
    if (!redisClient || !note) return;
    // Add ID to LIST if this is a new note (newest first)
    if (addToList) {
      await redisClient.lPush(constants.CACHE.KEYS.LIST, note.id.toString());
    }
    
    // Cache the individual note
    await redisClient.setEx(
      constants.CACHE.KEYS.NOTE(note.id),
      constants.CACHE.TTL,
      JSON.stringify(note)
    );
  } catch (error) {
    logger.error('Redis cache write error', { error: error.message, requestId });
  }
};

/**
 * Helper to delete cached note
 * @param {Object} redisClient - Redis client instance
 * @param {number|string} noteId - Note ID to delete
 * @param {string} requestId - Request ID for logging
 */
const deleteCachedNote = async (redisClient, noteId, requestId) => {
  try {
    if (!redisClient) return;
    // Remove ID from LIST (LREM removes all occurrences)
    await redisClient.lRem(constants.CACHE.KEYS.LIST, 0, noteId.toString());
    
    // Delete individual note cache
    await redisClient.del(constants.CACHE.KEYS.NOTE(noteId));
  } catch (error) {
    logger.error('Redis cache delete error', { error: error.message, requestId });
  }
};

/**
 * Initialize notes list in Redis if empty or out of sync
 * @param {Object} redisClient - Redis client instance
 * @param {string} requestId - Request ID for logging
 */
const initializeNotesList = async (redisClient, requestId) => {
  try {
    if (!redisClient) return;
    
    // Get all notes from service
    const allNotes = notesService.getAllNotes();
    const serviceCount = allNotes.length;
    
    // Create a Set of valid note IDs from service
    const validNoteIds = new Set(allNotes.map(note => note.id.toString()));
    
    if (serviceCount === 0) {
      // Clear list if no notes in service
      const listLength = await redisClient.lLen(constants.CACHE.KEYS.LIST);
      if (listLength > 0) {
        await redisClient.del(constants.CACHE.KEYS.LIST);
      }
      return; // No notes to cache
    }

    // Check if list exists and count matches
    const listLength = await redisClient.lLen(constants.CACHE.KEYS.LIST);
    
    // If counts don't match, re-sync
    if (listLength !== serviceCount) {
      logger.debug('List count mismatch, re-syncing cache', { 
        listLength, 
        serviceCount,
        requestId 
      });
      // Clear list and re-initialize
      await redisClient.del(constants.CACHE.KEYS.LIST);
    } else {
      // Counts match, but verify IDs in list are valid
      // Get all IDs from list
      const listIds = await redisClient.lRange(constants.CACHE.KEYS.LIST, 0, -1);
      const orphanedIds = listIds.filter(id => !validNoteIds.has(id));
      
      // Remove orphaned IDs (IDs that don't exist in service)
      if (orphanedIds.length > 0) {
        logger.debug('Found orphaned IDs in list, cleaning up', { 
          orphanedCount: orphanedIds.length,
          orphanedIds,
          requestId 
        });
        const pipeline = redisClient.multi();
        orphanedIds.forEach(id => {
          pipeline.lRem(constants.CACHE.KEYS.LIST, 0, id);
        });
        await pipeline.exec();
      }
      
      // If we removed orphaned IDs, we need to re-initialize to ensure correct order
      if (orphanedIds.length > 0) {
        await redisClient.del(constants.CACHE.KEYS.LIST);
      } else {
        // Everything is in sync, no need to re-initialize
        return;
      }
    }

    // Sort by createdAt descending (newest first)
    const sortedNotes = allNotes.sort((a, b) => 
      new Date(b.createdAt) - new Date(a.createdAt)
    );

    // Use pipeline for batch operations
    const pipeline = redisClient.multi();
    
    // Add IDs to LIST (newest first)
    sortedNotes.forEach(note => {
      pipeline.lPush(constants.CACHE.KEYS.LIST, note.id.toString());
    });

    // Cache individual notes
    sortedNotes.forEach(note => {
      pipeline.setEx(
        constants.CACHE.KEYS.NOTE(note.id),
        constants.CACHE.TTL,
        JSON.stringify(note)
      );
    });

    await pipeline.exec();
    logger.debug('Initialized notes list in Redis', { count: sortedNotes.length, requestId });
  } catch (error) {
    logger.error('Failed to initialize notes list', { error: error.message, requestId });
  }
};

/**
 * Get paginated notes from Redis
 * @param {Object} redisClient - Redis client instance
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @param {string} requestId - Request ID for logging
 * @returns {Object|null} Paginated notes result or null if error
 */
const getPaginatedNotesFromRedis = async (redisClient, page, limit, requestId) => {
  try {
    if (!redisClient) return null;
    // Calculate pagination range
    const start = (page - 1) * limit;
    const end = start + limit - 1;

    // Get note IDs from LIST using LRANGE
    const noteIds = await redisClient.lRange(constants.CACHE.KEYS.LIST, start, end);
    
    if (noteIds.length === 0) {
      return null; // No notes in this page
    }

    // Get total count
    const total = await redisClient.lLen(constants.CACHE.KEYS.LIST);

    // Build cache keys for MGET
    const cacheKeys = noteIds.map(id => constants.CACHE.KEYS.NOTE(id));

    // Fetch all notes in parallel using MGET
    const cachedNotes = await redisClient.mGet(cacheKeys);

    // Parse and filter out nulls (missing notes)
    const notes = [];
    const missingIds = [];

    cachedNotes.forEach((cached, index) => {
      if (cached) {
        try {
          notes.push(JSON.parse(cached));
        } catch (error) {
          // Invalid JSON, treat as missing
          missingIds.push(noteIds[index]);
        }
      } else {
        missingIds.push(noteIds[index]);
      }
    });

    // Fetch missing notes from service and cache them
    if (missingIds.length > 0) {
      const missingNotes = missingIds
        .map(id => notesService.getNoteById(id))
        .filter(note => note !== null);

      // Cache missing notes
      const pipeline = redisClient.multi();
      missingNotes.forEach(note => {
        pipeline.setEx(
          constants.CACHE.KEYS.NOTE(note.id),
          constants.CACHE.TTL,
          JSON.stringify(note)
        );
      });
      await pipeline.exec();

      // Build map of all notes (cached + missing)
      const allNotesMap = new Map();
      notes.forEach(note => allNotesMap.set(note.id.toString(), note));
      missingNotes.forEach(note => allNotesMap.set(note.id.toString(), note));

      // Maintain order from noteIds array
      const orderedNotes = noteIds
        .map(id => allNotesMap.get(id))
        .filter(note => note !== undefined);

      return {
        notes: orderedNotes,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      };
    }

    // All notes were in cache
    return {
      notes,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  } catch (error) {
    logger.error('Failed to get paginated notes from Redis', { error: error.message, requestId });
    return null;
  }
};

module.exports = {
  cacheNote,
  deleteCachedNote,
  initializeNotesList,
  getPaginatedNotesFromRedis
};

