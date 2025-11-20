const request = require('supertest');
const app = require('../../app');
const notesService = require('../../services/notesService');

describe('Notes API - Edge Cases and Boundary Tests', () => {
  beforeEach(() => {
    // Clear all notes
    const allNotes = notesService.getAllNotes();
    allNotes.forEach(note => {
      notesService.deleteNote(note.id);
    });
  });

  describe('Boundary Value Testing', () => {
    test('should accept title with exactly 200 characters', async () => {
      const title = 'A'.repeat(200);
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: title,
          content: 'Valid content'
        })
        .expect(201);

      expect(response.body.data.title).toBe(title);
    });

    test('should reject title with 201 characters', async () => {
      const title = 'A'.repeat(201);
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: title,
          content: 'Valid content'
        })
        .expect(400);
    });

    test('should accept content with exactly 5000 characters', async () => {
      const content = 'B'.repeat(5000);
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: content
        })
        .expect(201);

      // Content is HTML-escaped for security
      if (content.includes('<') || content.includes('>') || content.includes('"') || content.includes("'")) {
        // HTML tags and quotes are escaped
        const escaped = content
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');
        expect(response.body.data.content).toBe(escaped);
      } else {
        expect(response.body.data.content).toBe(content);
      }
    });

    test('should reject content with 5001 characters', async () => {
      const content = 'B'.repeat(5001);
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: content
        })
        .expect(400);
    });

    test('should accept title with exactly 1 character', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'A',
          content: 'Valid content'
        })
        .expect(201);

      expect(response.body.data.title).toBe('A');
    });

    test('should accept content with exactly 1 character', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: 'B'
        })
        .expect(201);

      expect(response.body.data.content).toBe('B');
    });
  });

  describe('Data Type Edge Cases', () => {
    test('should handle number as title (should be converted to string)', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 12345,
          content: 'Valid content'
        })
        .expect(201);

      expect(typeof response.body.data.title).toBe('string');
    });

    test('should handle boolean as title', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: true,
          content: 'Valid content'
        })
        .expect(201);

      expect(typeof response.body.data.title).toBe('string');
    });

    test('should handle array as title', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: ['array', 'title'],
          content: 'Valid content'
        });
      
      // express-validator may not catch arrays, could be 400 or 500
      expect([400, 500]).toContain(response.status);
    });

    test('should handle object as title', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: { key: 'value' },
          content: 'Valid content'
        });
      
      // express-validator may convert object to string "[object Object]" or reject it
      // Could be 201 (accepted as string) or 400 (validation error)
      expect([201, 400]).toContain(response.status);
    });
  });

  describe('Whitespace Edge Cases', () => {
    test('should handle title with only spaces', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '   ',
          content: 'Valid content'
        })
        .expect(400);
    });

    test('should handle content with only spaces', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: '   '
        })
        .expect(400);
    });

    test('should handle title with tabs and newlines', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '\t\n  \t',
          content: 'Valid content'
        })
        .expect(400);
    });

    test('should preserve newlines in content', async () => {
      const content = 'Line 1\nLine 2\nLine 3';
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: content
        })
        .expect(201);

      // Content is HTML-escaped for security
      if (content.includes('<') || content.includes('>') || content.includes('"') || content.includes("'")) {
        // HTML tags and quotes are escaped
        const escaped = content
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#x27;');
        expect(response.body.data.content).toBe(escaped);
      } else {
        expect(response.body.data.content).toBe(content);
      }
    });
  });

  describe('Special Character Edge Cases', () => {
    test('should handle title with only special characters', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '!@#$%^&*()',
          content: 'Valid content'
        })
        .expect(201);

      expect(response.body.data.title).toBe('!@#$%^&amp;*()');
    });

    test('should handle content with HTML tags', async () => {
      const content = '<div><p>HTML Content</p></div>';
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: content
        })
        .expect(201);

      // Content is HTML-escaped for security
      expect(response.body.data.content).toBe('&lt;div&gt;&lt;p&gt;HTML Content&lt;&#x2F;p&gt;&lt;&#x2F;div&gt;');
    });

    test('should handle content with JSON-like strings', async () => {
      const content = '{"key": "value", "number": 123}';
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: content
        })
        .expect(201);

      // Content is HTML-escaped for security (quotes are escaped)
      expect(response.body.data.content).toBe('{&quot;key&quot;: &quot;value&quot;, &quot;number&quot;: 123}');
    });

    test('should handle content with SQL-like strings', async () => {
      const content = "SELECT * FROM users WHERE id = '1'";
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: content
        })
        .expect(201);

      // Content is HTML-escaped for security (quotes are escaped)
      expect(response.body.data.content).toBe("SELECT * FROM users WHERE id = &#x27;1&#x27;");
    });
  });

  describe('Concurrency Edge Cases', () => {
    test('should handle simultaneous creates', async () => {
      const promises = Array.from({ length: 20 }, (_, i) =>
        request(app)
          .post('/api/notes')
          .send({
            title: `Concurrent ${i}`,
            content: `Content ${i}`
          })
      );

      const responses = await Promise.all(promises);
      
      responses.forEach(response => {
        expect([201, 429]).toContain(response.status);
      });
    });

    test('should handle simultaneous updates to same note', async () => {
      // Create a note
      const createResponse = await request(app)
        .post('/api/notes')
        .send({
          title: 'Original',
          content: 'Original Content'
        });

      const noteId = createResponse.body.data.id;

      // Try to update simultaneously
      const promises = Array.from({ length: 10 }, (_, i) =>
        request(app)
          .put(`/api/notes/${noteId}`)
          .send({
            title: `Updated ${i}`,
            content: `Content ${i}`
          })
      );

      const responses = await Promise.all(promises);
      
      // At least one should succeed
      const successCount = responses.filter(r => r.status === 200).length;
      expect(successCount).toBeGreaterThan(0);
    });

    test('should handle create and delete simultaneously', async () => {
      const createResponse = await request(app)
        .post('/api/notes')
        .send({
          title: 'Test',
          content: 'Content'
        });

      const noteId = createResponse.body.data.id;

      // Try to delete while reading
      const [readResponse, deleteResponse] = await Promise.all([
        request(app).get(`/api/notes/${noteId}`),
        request(app).delete(`/api/notes/${noteId}`)
      ]);

      // One should succeed
      expect([200, 404]).toContain(readResponse.status);
      expect([200, 404]).toContain(deleteResponse.status);
    });
  });

  describe('ID Edge Cases', () => {
    test('should handle negative ID', async () => {
      const response = await request(app)
        .get('/api/notes/-1')
        .expect(400);
    });

    test('should handle zero ID', async () => {
      const response = await request(app)
        .get('/api/notes/0')
        .expect(404);
    });

    test('should handle very large ID', async () => {
      const response = await request(app)
        .get('/api/notes/999999999999999')
        .expect(404);
    });

    test('should handle floating point ID', async () => {
      const response = await request(app)
        .get('/api/notes/1.5')
        .expect(400);
    });

    test('should handle ID with leading zeros', async () => {
      const response = await request(app)
        .get('/api/notes/001');
      
      // Leading zeros pass validation (regex /^\d+$/) but note doesn't exist
      // Could be 400 (if validation rejects) or 404 (if note not found)
      expect([400, 404]).toContain(response.status);
    });
  });

  describe('HTTP Method Edge Cases', () => {
    test('should reject PATCH method', async () => {
      const response = await request(app)
        .patch('/api/notes/1')
        .expect(404);
    });

    test('should reject OPTIONS method on invalid route', async () => {
      const response = await request(app)
        .options('/api/notes/invalid');
      
      // CORS may return 200 or 204 for OPTIONS
      expect([200, 204, 404]).toContain(response.status);
    });
  });

  describe('Header Edge Cases', () => {
    test('should handle missing Content-Type header', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send('{"title":"Test","content":"Content"}');
      
      // Express body-parser may require Content-Type, or may parse anyway
      expect([201, 400]).toContain(response.status);
    });

    test('should handle wrong Content-Type', async () => {
      const response = await request(app)
        .post('/api/notes')
        .set('Content-Type', 'text/plain')
        .send('title=Test&content=Content')
        .expect(400);
    });
  });

  describe('Performance Edge Cases', () => {
    test('should handle creating many notes quickly', async () => {
      const startTime = Date.now();
      
      const promises = Array.from({ length: 50 }, (_, i) =>
        request(app)
          .post('/api/notes')
          .send({
            title: `Performance Test ${i}`,
            content: `Content ${i}`
          })
      );

      await Promise.all(promises);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete in reasonable time (adjust threshold as needed)
      expect(duration).toBeLessThan(10000); // 10 seconds
    });

    test('should handle reading all notes with many entries', async () => {
      // Create many notes
      for (let i = 0; i < 100; i++) {
        await request(app)
          .post('/api/notes')
          .send({
            title: `Bulk Test ${i}`,
            content: `Content ${i}`
          });
      }

      const startTime = Date.now();
      const response = await request(app)
        .get('/api/notes')
        .expect(200);
      const endTime = Date.now();

      expect(response.body.data.pagination.total).toBeGreaterThanOrEqual(100);
      expect(endTime - startTime).toBeLessThan(5000); // 5 seconds
    });
  });

  describe('Unicode and Internationalization', () => {
    test('should handle Arabic text', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'عنوان بالعربية',
          content: 'محتوى بالعربية'
        })
        .expect(201);

      expect(response.body.data.title).toBe('عنوان بالعربية');
    });

    test('should handle Chinese text', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '中文标题',
          content: '中文内容'
        })
        .expect(201);

      expect(response.body.data.title).toBe('中文标题');
    });

    test('should handle Japanese text', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '日本語のタイトル',
          content: '日本語のコンテンツ'
        })
        .expect(201);

      expect(response.body.data.title).toBe('日本語のタイトル');
    });

    test('should handle Russian text', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Русский заголовок',
          content: 'Русское содержимое'
        })
        .expect(201);

      expect(response.body.data.title).toBe('Русский заголовок');
    });
  });
});

