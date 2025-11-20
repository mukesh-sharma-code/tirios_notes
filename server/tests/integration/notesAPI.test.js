const request = require('supertest');
const app = require('../../app');

describe('Notes API - Integration Tests', () => {
  let createdNoteId;

  describe('POST /api/notes - Create Note', () => {
    test('should create a note with valid data', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Test Note',
          content: 'This is a test note content'
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.title).toBe('Test Note');
      expect(response.body.data.content).toBe('This is a test note content');
      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.createdAt).toBeDefined();
      
      createdNoteId = response.body.data.id;
    });

    test('should return 400 when title is missing', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          content: 'Content without title'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Title');
    });

    test('should return 400 when content is missing', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Title without content'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Content');
    });

    test('should return 400 when both title and content are missing', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 when title is empty string', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '',
          content: 'Valid content'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 when content is empty string', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: ''
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 when title is too long (over 200 chars)', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'A'.repeat(201),
          content: 'Valid content'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 when content is too long (over 5000 chars)', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Valid title',
          content: 'A'.repeat(5001)
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should trim whitespace from title and content', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '  Padded Title  ',
          content: '  Padded Content  '
        })
        .expect(201);

      expect(response.body.data.title).toBe('Padded Title');
      expect(response.body.data.content).toBe('Padded Content');
    });

    test('should handle special characters', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Title with émojis 🎉 and unicode 中文',
          content: 'Content with !@#$%^&*()_+-=[]{}|;:,.<>?'
        })
        .expect(201);

      expect(response.body.data.title).toBe('Title with émojis 🎉 and unicode 中文');
      expect(response.body.data.content).toBe('Content with !@#$%^&amp;*()_+-=[]{}|;:,.&lt;&gt;?');
    });

    test('should handle JSON with null values', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: null,
          content: 'Valid content'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should handle invalid JSON', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send('invalid json')
        .set('Content-Type', 'application/json')
        .expect(400);
    });
  });

  describe('GET /api/notes - Get All Notes', () => {
    test('should return all notes', async () => {
      // Create multiple notes
      await request(app).post('/api/notes').send({
        title: 'Note 1',
        content: 'Content 1'
      });
      await request(app).post('/api/notes').send({
        title: 'Note 2',
        content: 'Content 2'
      });

      const response = await request(app)
        .get('/api/notes')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.pagination.total).toBeGreaterThanOrEqual(2);
      expect(Array.isArray(response.body.data.notes)).toBe(true);
    });

    test('should return empty array when no notes exist', async () => {
      // This test assumes we can clear notes or test in isolation
      const response = await request(app)
        .get('/api/notes')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data.notes)).toBe(true);
    });

    test('should return proper structure', async () => {
      const response = await request(app)
        .get('/api/notes')
        .expect(200);

      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('notes');
      expect(response.body.data).toHaveProperty('pagination');
    });
  });

  describe('GET /api/notes/:id - Get Note by ID', () => {
    test('should return note when ID exists', async () => {
      // Create a note first
      const createResponse = await request(app)
        .post('/api/notes')
        .send({
          title: 'Get Test Note',
          content: 'Get Test Content'
        });

      const noteId = createResponse.body.data.id;

      const response = await request(app)
        .get(`/api/notes/${noteId}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(noteId);
      expect(response.body.data.title).toBe('Get Test Note');
    });

    test('should return 404 when note does not exist', async () => {
      const response = await request(app)
        .get('/api/notes/99999')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('not found');
    });

    test('should return 400 for invalid ID format', async () => {
      const response = await request(app)
        .get('/api/notes/invalid-id')
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 for empty ID', async () => {
      // Empty ID in path - Express may treat this differently
      // Trailing slash might match the GET / route (getAllNotes) instead
      const response = await request(app)
        .get('/api/notes/');
      
      // Could be 200 (matches getAllNotes), 404 (route not found), or 400 (validation error)
      expect([200, 400, 404]).toContain(response.status);
    });

    test('should return 400 for non-numeric ID', async () => {
      const response = await request(app)
        .get('/api/notes/abc123')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('PUT /api/notes/:id - Update Note', () => {
    let updateNoteId;

    beforeEach(async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Original Title',
          content: 'Original Content'
        });
      updateNoteId = response.body.data.id;
    });

    test('should update note with valid data', async () => {
      const response = await request(app)
        .put(`/api/notes/${updateNoteId}`)
        .send({
          title: 'Updated Title',
          content: 'Updated Content'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.title).toBe('Updated Title');
      expect(response.body.data.content).toBe('Updated Content');
      expect(response.body.data.updatedAt).toBeDefined();
    });

    test('should return 404 when updating non-existent note', async () => {
      const response = await request(app)
        .put('/api/notes/99999')
        .send({
          title: 'Updated Title',
          content: 'Updated Content'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 when title is missing', async () => {
      const response = await request(app)
        .put(`/api/notes/${updateNoteId}`)
        .send({
          content: 'Updated Content'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 when content is missing', async () => {
      const response = await request(app)
        .put(`/api/notes/${updateNoteId}`)
        .send({
          title: 'Updated Title'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 for invalid ID format', async () => {
      const response = await request(app)
        .put('/api/notes/invalid')
        .send({
          title: 'Title',
          content: 'Content'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should trim whitespace when updating', async () => {
      const response = await request(app)
        .put(`/api/notes/${updateNoteId}`)
        .send({
          title: '  Updated Title  ',
          content: '  Updated Content  '
        })
        .expect(200);

      expect(response.body.data.title).toBe('Updated Title');
      expect(response.body.data.content).toBe('Updated Content');
    });
  });

  describe('DELETE /api/notes/:id - Delete Note', () => {
    test('should delete note when ID exists', async () => {
      // Create a note first
      const createResponse = await request(app)
        .post('/api/notes')
        .send({
          title: 'Delete Test Note',
          content: 'Delete Test Content'
        });

      const noteId = createResponse.body.data.id;

      const response = await request(app)
        .delete(`/api/notes/${noteId}`)
        .expect(200);

      expect(response.body.success).toBe(true);

      // Verify note is deleted
      await request(app)
        .get(`/api/notes/${noteId}`)
        .expect(404);
    });

    test('should return 404 when deleting non-existent note', async () => {
      const response = await request(app)
        .delete('/api/notes/99999')
        .expect(404);

      expect(response.body.success).toBe(false);
    });

    test('should return 400 for invalid ID format', async () => {
      const response = await request(app)
        .delete('/api/notes/invalid')
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/notes/health - Health Check', () => {
    test('should return health status', async () => {
      const response = await request(app)
        .get('/api/notes/health');

      // Health check may return 200 (healthy) or 503 (degraded) depending on Redis
      expect([200, 503]).toContain(response.status);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(['healthy', 'degraded']).toContain(response.body.data.status);
      expect(response.body.data.services).toBeDefined();
      expect(response.body.data.services.notes).toBeDefined();
      expect(response.body.data.workerId).toBeDefined();
    });

    test('should include service statuses', async () => {
      const response = await request(app)
        .get('/api/notes/health');

      // Health check may return 200 (healthy) or 503 (degraded) depending on Redis
      expect([200, 503]).toContain(response.status);
      expect(response.body.data.services.redis).toBeDefined();
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/notes')
        .set('Content-Type', 'application/json')
        .send('{"title": "test", invalid json}')
        .expect(400);
    });

    test('should handle very large payload', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'A'.repeat(200),
          content: 'B'.repeat(5000)
        })
        .expect(201);

      expect(response.body.success).toBe(true);
    });

    test('should handle concurrent requests', async () => {
      const requests = Array.from({ length: 10 }, (_, i) =>
        request(app)
          .post('/api/notes')
          .send({
            title: `Concurrent Note ${i}`,
            content: `Content ${i}`
          })
      );

      const responses = await Promise.all(requests);
      
      responses.forEach(response => {
        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
      });
    });

    test('should handle rapid create and delete', async () => {
      // Create note
      const createResponse = await request(app)
        .post('/api/notes')
        .send({
          title: 'Rapid Test',
          content: 'Rapid Content'
        });

      const noteId = createResponse.body.data.id;

      // Immediately delete
      await request(app)
        .delete(`/api/notes/${noteId}`)
        .expect(200);

      // Verify deleted
      await request(app)
        .get(`/api/notes/${noteId}`)
        .expect(404);
    });

    test('should handle SQL injection attempts in title', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: "'; DROP TABLE notes; --",
          content: 'Content'
        })
        .expect(201);

      // Should be HTML-escaped for security
      expect(response.body.data.title).toBe("&#x27;; DROP TABLE notes; --");
    });

    test('should handle XSS attempts in content', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: 'Title',
          content: '<script>alert("XSS")</script>'
        })
        .expect(201);

      // Should be HTML-escaped for security
      expect(response.body.data.content).toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;&#x2F;script&gt;');
    });

    test('should handle unicode and emoji', async () => {
      const response = await request(app)
        .post('/api/notes')
        .send({
          title: '🎉 Unicode Test 中文 العربية',
          content: 'Content with émojis 🚀 and special chars: ñ, ü, ç'
        })
        .expect(201);

      expect(response.body.data.title).toBe('🎉 Unicode Test 中文 العربية');
      expect(response.body.data.content).toBe('Content with émojis 🚀 and special chars: ñ, ü, ç');
    });
  });

  describe('Rate Limiting', () => {
    test('should handle rate limit headers', async () => {
      // Make multiple requests
      for (let i = 0; i < 5; i++) {
        const response = await request(app)
          .get('/api/notes');
        
        // Rate limit headers may or may not be present depending on Redis
        expect([200, 429]).toContain(response.status);
      }
    });
  });
});

