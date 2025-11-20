// In-memory storage for notes
// In production, this would be replaced with a database
const constants = require('../constants');

class NotesService {
  constructor() {
    this.notes = new Map();
    this.nextId = 1;
    this.maxNotes = constants.SERVICE.MAX_NOTES;
    this.locks = new Map(); // Simple lock mechanism for race condition prevention
  }

  // Create a new note
  createNote(title, content) {
    try {
      const id = this.nextId;
      const note = {
        id: id,
        title: title.trim(),
        content: content.trim(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
   
      this.notes.set(id, note);
      this.nextId++;
      
      return note;
    } catch (error) {
      throw new Error(`Failed to create note: ${error.message}`);
    }
  }

  // Get all notes
  getAllNotes() {
    try {
      return Array.from(this.notes.values());
    } catch (error) {
      throw new Error(`Failed to get all notes: ${error.message}`);
    }
  }

  // Get a note by ID 
  getNoteById(id) {
    try {
      // Convert to number for Map lookup (URL params come as strings)
      const idNum = typeof id === 'string' ? parseInt(id, 10) : id;
      if (isNaN(idNum)) return null;
      return this.notes.get(idNum) || null;
    } catch (error) {
      throw new Error(`Failed to get note by ID: ${error.message}`);
    }
  }

  // Update a note (with simple lock to prevent race conditions)
  updateNote(reqId, title, content) {
    try {
      // Convert to number for Map lookup (URL params come as strings)
      const id = typeof reqId === 'string' ? parseInt(reqId, 10) : reqId;
      if (isNaN(id)) return null;
      
      // Simple lock to prevent concurrent updates
      if (this.locks.has(id)) {
        throw new Error('Note is currently being updated');
      }
      
      this.locks.set(id, true);
      try {
        const note = this.notes.get(id);
        if (!note) {
          return null;
        }

        note.title = title.trim();
        note.content = content.trim();
        note.updatedAt = new Date().toISOString();
        
        this.notes.set(id, note);
        return note;
      } catch (error) {
        throw new Error(`Failed to update note: ${error.message}`);
      } finally {
        this.locks.delete(id);
      }
    } catch (error) {
      throw new Error(`Failed to update note: ${error.message}`);
    }
  }

  // Delete a note by id
  deleteNote(reqId) {
    try {
      // Convert to number
      const id = typeof reqId === 'string' ? parseInt(reqId, 10) : reqId;
      if (isNaN(id)) return false;
      return this.notes.delete(id);
    } catch (error) {
      throw new Error(`Failed to delete note: ${error.message}`);
    }
  }

  // Get notes count
  getNotesCount() {
    try {
      return this.notes.size;
    } catch (error) {
      throw new Error(`Failed to get notes count: ${error.message}`);
    }
  }
}

// Singleton instance
const notesService = new NotesService();

module.exports = notesService;

