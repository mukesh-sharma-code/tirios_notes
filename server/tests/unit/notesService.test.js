const notesService = require('../../services/notesService');

describe('NotesService - Unit Tests', () => {
  beforeEach(() => {
    // Clear all notes before each test
    const allNotes = notesService.getAllNotes();
    allNotes.forEach(note => {
      notesService.deleteNote(note.id);
    });
  });

  describe('createNote', () => {
    test('should create a note with valid title and content', () => {
      const note = notesService.createNote('Test Title', 'Test Content');
      
      expect(note).toBeDefined();
      expect(note.id).toBeDefined();
      expect(note.title).toBe('Test Title');
      expect(note.content).toBe('Test Content');
      expect(note.createdAt).toBeDefined();
      expect(note.updatedAt).toBeDefined();
    });

    test('should trim whitespace from title and content', () => {
      const note = notesService.createNote('  Padded Title  ', '  Padded Content  ');
      
      expect(note.title).toBe('Padded Title');
      expect(note.content).toBe('Padded Content');
    });

    test('should generate unique IDs for multiple notes', () => {
      const note1 = notesService.createNote('Title 1', 'Content 1');
      const note2 = notesService.createNote('Title 2', 'Content 2');
      
      expect(note1.id).not.toBe(note2.id);
    });

    test('should increment ID correctly', () => {
      const note1 = notesService.createNote('Title 1', 'Content 1');
      const note2 = notesService.createNote('Title 2', 'Content 2');
      const note3 = notesService.createNote('Title 3', 'Content 3');
      
      expect(parseInt(note1.id)).toBeLessThan(parseInt(note2.id));
      expect(parseInt(note2.id)).toBeLessThan(parseInt(note3.id));
    });

    test('should handle empty strings after trim', () => {
      const note = notesService.createNote('   ', '   ');
      
      expect(note.title).toBe('');
      expect(note.content).toBe('');
    });

    test('should handle special characters', () => {
      const specialTitle = 'Title with !@#$%^&*()_+-=[]{}|;:,.<>?';
      const specialContent = 'Content with émojis 🎉 and unicode 中文';
      
      const note = notesService.createNote(specialTitle, specialContent);
      
      expect(note.title).toBe(specialTitle);
      expect(note.content).toBe(specialContent);
    });

    test('should handle very long strings', () => {
      const longTitle = 'A'.repeat(200);
      const longContent = 'B'.repeat(5000);
      
      const note = notesService.createNote(longTitle, longContent);
      
      expect(note.title).toBe(longTitle);
      expect(note.content).toBe(longContent);
    });
  });

  describe('getAllNotes', () => {
    test('should return empty array when no notes exist', () => {
      const notes = notesService.getAllNotes();
      
      expect(Array.isArray(notes)).toBe(true);
      expect(notes.length).toBe(0);
    });

    test('should return all notes', () => {
      notesService.createNote('Title 1', 'Content 1');
      notesService.createNote('Title 2', 'Content 2');
      notesService.createNote('Title 3', 'Content 3');
      
      const notes = notesService.getAllNotes();
      
      expect(notes.length).toBe(3);
    });

    test('should return notes in creation order', () => {
      const note1 = notesService.createNote('Title 1', 'Content 1');
      const note2 = notesService.createNote('Title 2', 'Content 2');
      
      const notes = notesService.getAllNotes();
      
      expect(notes[0].id).toBe(note1.id);
      expect(notes[1].id).toBe(note2.id);
    });
  });

  describe('getNoteById', () => {
    test('should return note when ID exists', () => {
      const createdNote = notesService.createNote('Test Title', 'Test Content');
      const retrievedNote = notesService.getNoteById(createdNote.id);
      
      expect(retrievedNote).toBeDefined();
      expect(retrievedNote.id).toBe(createdNote.id);
      expect(retrievedNote.title).toBe('Test Title');
    });

    test('should return null when ID does not exist', () => {
      const note = notesService.getNoteById('999');
      
      expect(note).toBeNull();
    });

    test('should return null for invalid ID format', () => {
      const note = notesService.getNoteById('invalid');
      
      expect(note).toBeNull();
    });

    test('should return null for empty string ID', () => {
      const note = notesService.getNoteById('');
      
      expect(note).toBeNull();
    });

    test('should return null for null ID', () => {
      const note = notesService.getNoteById(null);
      
      expect(note).toBeNull();
    });
  });

  describe('updateNote', () => {
    test('should update note with valid ID', () => {
      const createdNote = notesService.createNote('Original Title', 'Original Content');
      const originalUpdatedAt = createdNote.updatedAt;
      
      // Small delay to ensure updatedAt timestamp is different
      const startTime = Date.now();
      while (Date.now() - startTime < 5) {
        // Wait for at least 5ms
      }
      
      const updatedNote = notesService.updateNote(createdNote.id, 'New Title', 'New Content');
      
      expect(updatedNote).toBeDefined();
      expect(updatedNote.id).toBe(createdNote.id);
      expect(updatedNote.title).toBe('New Title');
      expect(updatedNote.content).toBe('New Content');
      expect(updatedNote.updatedAt).toBeDefined();
      expect(new Date(updatedNote.updatedAt).getTime()).toBeGreaterThanOrEqual(new Date(originalUpdatedAt).getTime());
    });

    test('should trim whitespace when updating', () => {
      const createdNote = notesService.createNote('Title', 'Content');
      const updatedNote = notesService.updateNote(createdNote.id, '  New Title  ', '  New Content  ');
      
      expect(updatedNote.title).toBe('New Title');
      expect(updatedNote.content).toBe('New Content');
    });

    test('should return null when updating non-existent note', () => {
      const result = notesService.updateNote('999', 'Title', 'Content');
      
      expect(result).toBeNull();
    });

    test('should preserve createdAt when updating', () => {
      const createdNote = notesService.createNote('Title', 'Content');
      const originalCreatedAt = createdNote.createdAt;
      
      const updatedNote = notesService.updateNote(createdNote.id, 'New Title', 'New Content');
      
      expect(updatedNote.createdAt).toBe(originalCreatedAt);
    });

    test('should handle special characters in update', () => {
      const createdNote = notesService.createNote('Title', 'Content');
      const updatedNote = notesService.updateNote(
        createdNote.id,
        'New Title with émojis 🎉',
        'New Content with unicode 中文'
      );
      
      expect(updatedNote.title).toBe('New Title with émojis 🎉');
      expect(updatedNote.content).toBe('New Content with unicode 中文');
    });
  });

  describe('deleteNote', () => {
    test('should delete note with valid ID', () => {
      const createdNote = notesService.createNote('Title', 'Content');
      const deleted = notesService.deleteNote(createdNote.id);
      
      expect(deleted).toBe(true);
      expect(notesService.getNoteById(createdNote.id)).toBeNull();
    });

    test('should return false when deleting non-existent note', () => {
      const deleted = notesService.deleteNote('999');
      
      expect(deleted).toBe(false);
    });

    test('should return false for invalid ID', () => {
      const deleted = notesService.deleteNote('invalid');
      
      expect(deleted).toBe(false);
    });

    test('should not affect other notes when deleting', () => {
      const note1 = notesService.createNote('Title 1', 'Content 1');
      const note2 = notesService.createNote('Title 2', 'Content 2');
      const note3 = notesService.createNote('Title 3', 'Content 3');
      
      notesService.deleteNote(note2.id);
      
      expect(notesService.getNoteById(note1.id)).toBeDefined();
      expect(notesService.getNoteById(note2.id)).toBeNull();
      expect(notesService.getNoteById(note3.id)).toBeDefined();
    });
  });

  describe('getNotesCount', () => {
    test('should return 0 when no notes exist', () => {
      expect(notesService.getNotesCount()).toBe(0);
    });

    test('should return correct count after creating notes', () => {
      notesService.createNote('Title 1', 'Content 1');
      expect(notesService.getNotesCount()).toBe(1);
      
      notesService.createNote('Title 2', 'Content 2');
      expect(notesService.getNotesCount()).toBe(2);
    });

    test('should return correct count after deleting notes', () => {
      const note1 = notesService.createNote('Title 1', 'Content 1');
      const note2 = notesService.createNote('Title 2', 'Content 2');
      
      expect(notesService.getNotesCount()).toBe(2);
      
      notesService.deleteNote(note1.id);
      expect(notesService.getNotesCount()).toBe(1);
    });
  });

  describe('Edge Cases and Stress Tests', () => {
    test('should handle creating 1000 notes', () => {
      for (let i = 0; i < 1000; i++) {
        notesService.createNote(`Title ${i}`, `Content ${i}`);
      }
      
      expect(notesService.getNotesCount()).toBe(1000);
    });

    test('should handle concurrent-like operations', () => {
      const notes = [];
      for (let i = 0; i < 100; i++) {
        notes.push(notesService.createNote(`Title ${i}`, `Content ${i}`));
      }
      
      // Update all notes
      notes.forEach((note, index) => {
        notesService.updateNote(note.id, `Updated Title ${index}`, `Updated Content ${index}`);
      });
      
      // Verify all updates
      notes.forEach((note, index) => {
        const retrieved = notesService.getNoteById(note.id);
        expect(retrieved.title).toBe(`Updated Title ${index}`);
      });
    });

    test('should handle rapid create and delete', () => {
      const ids = [];
      for (let i = 0; i < 50; i++) {
        const note = notesService.createNote(`Title ${i}`, `Content ${i}`);
        ids.push(note.id);
      }
      
      // Delete every other note
      ids.forEach((id, index) => {
        if (index % 2 === 0) {
          notesService.deleteNote(id);
        }
      });
      
      expect(notesService.getNotesCount()).toBe(25);
    });
  });
});

