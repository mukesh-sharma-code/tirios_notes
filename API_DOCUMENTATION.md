# Notes API Documentation

Complete API reference for the Notes API, including request payloads and response structures.

---

## Base URL
```
http://localhost:3099/api/notes
```

---

## API Endpoints

### 1. Create Note
Create a new note.

**Endpoint:** `POST /api/notes`

**Request Headers:**
```
Content-Type: application/json
```

**Request Payload:**
```json
{
    "title": "first note2",
    "content": "first content2"
}
```

**Payload Validation:**
- `title` (required): String, 1-200 characters
- `content` (required): String, 1-5000 characters

**Success Response (201 Created):**
```json
{
    "success": true,
    "data": {
        "id": 2,
        "title": "first note2",
        "content": "first content2",
        "createdAt": "2025-11-20T09:15:43.745Z",
        "updatedAt": "2025-11-20T09:15:43.745Z"
    },
    "message": "Note created successfully",
    "requestId": "166ae48b-ed41-4220-b9ca-b1a4c0ea60de"
}
```

**Error Response (400 Bad Request):**
```json
{
    "success": false,
    "data": {},
    "message": "Title is required",
    "requestId": "166ae48b-ed41-4220-b9ca-b1a4c0ea60de"
}
```

---

### 2. Get All Notes
Retrieve all notes with pagination.

**Endpoint:** `GET /api/notes`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 50, max: 100)

**Example:** `GET /api/notes?page=1&limit=10`

**Success Response (200 OK):**
```json
{
    "success": true,
    "data": {
        "notes": [
            {
                "id": 2,
                "title": "first note2",
                "content": "first content2",
                "createdAt": "2025-11-20T09:15:43.745Z",
                "updatedAt": "2025-11-20T09:15:43.745Z"
            }
        ],
        "pagination": {
            "total": 1,
            "page": 1,
            "limit": 50,
            "totalPages": 1
        }
    },
    "requestId": "65c15f07-883a-45cc-966a-852251792a7a"
}
```

**Response Structure:**
- `notes`: Array of note objects
- `pagination.total`: Total number of notes
- `pagination.page`: Current page number
- `pagination.limit`: Items per page
- `pagination.totalPages`: Total number of pages

**Error Response (500 Internal Server Error):**
```json
{
    "success": false,
    "data": {},
    "message": "Internal server error",
    "requestId": "65c15f07-883a-45cc-966a-852251792a7a"
}
```

---

### 3. Get Note by ID
Retrieve a specific note by its ID.

**Endpoint:** `GET /api/notes/:id`

**URL Parameters:**
- `id` (required): Note ID (number)

**Example:** `GET /api/notes/2`

**Success Response (200 OK):**
```json
{
    "success": true,
    "data": {
        "id": 2,
        "title": "first note2",
        "content": "first content2",
        "createdAt": "2025-11-20T09:15:43.745Z",
        "updatedAt": "2025-11-20T09:15:43.745Z"
    },
    "requestId": "97545955-beaa-4f5f-b12f-722eaae91762"
}
```

**Error Response (404 Not Found):**
```json
{
    "success": false,
    "data": {},
    "message": "Note not found",
    "requestId": "97545955-beaa-4f5f-b12f-722eaae91762"
}
```

**Error Response (400 Bad Request):**
```json
{
    "success": false,
    "data": {},
    "message": "Note ID must be a valid number",
    "requestId": "97545955-beaa-4f5f-b12f-722eaae91762"
}
```

---

### 4. Update Note
Update an existing note.

**Endpoint:** `PUT /api/notes/:id`

**URL Parameters:**
- `id` (required): Note ID (number)

**Request Headers:**
```
Content-Type: application/json
```

**Request Payload:**
```json
{
    "title": "first note updated",
    "content": "first content updated"
}
```

**Payload Validation:**
- `title` (required): String, 1-200 characters
- `content` (required): String, 1-5000 characters

**Example:** `PUT /api/notes/1`

**Success Response (200 OK):**
```json
{
    "success": true,
    "data": {
        "id": 1,
        "title": "first note updated",
        "content": "first content updated",
        "createdAt": "2025-11-20T09:07:20.609Z",
        "updatedAt": "2025-11-20T09:15:54.967Z"
    },
    "message": "Note updated successfully",
    "requestId": "f5517908-016c-4d91-97f8-f4817aa89a7e"
}
```

**Error Response (404 Not Found):**
```json
{
    "success": false,
    "data": {},
    "message": "Note not found",
    "requestId": "f5517908-016c-4d91-97f8-f4817aa89a7e"
}
```

**Error Response (400 Bad Request):**
```json
{
    "success": false,
    "data": {},
    "message": "Title is required",
    "requestId": "f5517908-016c-4d91-97f8-f4817aa89a7e"
}
```

---

### 5. Delete Note
Delete a note by its ID.

**Endpoint:** `DELETE /api/notes/:id`

**URL Parameters:**
- `id` (required): Note ID (number)

**Example:** `DELETE /api/notes/1`

**Success Response (200 OK):**
```json
{
    "success": true,
    "data": {},
    "message": "Note deleted successfully",
    "requestId": "cc9d303e-1913-48d6-aa1c-e6d2955d9a56"
}
```

**Error Response (404 Not Found):**
```json
{
    "success": false,
    "data": {},
    "message": "Note not found",
    "requestId": "cc9d303e-1913-48d6-aa1c-e6d2955d9a56"
}
```

**Error Response (400 Bad Request):**
```json
{
    "success": false,
    "data": {},
    "message": "Note ID must be a valid number",
    "requestId": "cc9d303e-1913-48d6-aa1c-e6d2955d9a56"
}
```

---

### 6. Health Check
Check the health status of the API and connected services.

**Endpoint:** `GET /api/notes/health`

**Success Response (200 OK):**
```json
{
    "success": true,
    "data": {
        "status": "healthy",
        "timestamp": "2025-11-20T09:16:05.955Z",
        "uptime": 561,
        "workerId": 11194,
        "memory": {
            "used": 38,
            "total": 39,
            "rss": 59
        },
        "services": {
            "notes": {
                "status": "operational",
                "count": 1
            },
            "redis": {
                "status": "connected",
                "latency": "1ms"
            }
        }
    },
    "requestId": "c161d6e7-a9a4-4370-86dc-6d37f09baa3c"
}
```

**Response Structure:**
- `status`: Overall health status ("healthy" or "unhealthy")
- `timestamp`: Current server timestamp (ISO 8601)
- `uptime`: Server uptime in seconds
- `workerId`: Process ID of the worker
- `memory.used`: Memory used in MB
- `memory.total`: Total heap memory in MB
- `memory.rss`: Resident Set Size in MB
- `services.notes.status`: Notes service status
- `services.notes.count`: Total number of notes
- `services.redis.status`: Redis connection status ("connected" or "disconnected")
- `services.redis.latency`: Redis ping latency (if connected)

---

## Response Structure

All API responses follow a consistent structure:

### Success Response
```json
{
    "success": true,
    "data": {}, // Response data object
    "message": "Optional success message", // Optional
    "requestId": "uuid-v4" // Unique request identifier
}
```

### Error Response
```json
{
    "success": false,
    "data": {}, // Additional error data (optional)
    "message": "Error message",
    "requestId": "uuid-v4" // Unique request identifier
}
```

---

## Note Object Structure

All note objects contain the following fields:

```json
{
    "id": 1, // Number - Unique identifier
    "title": "Note title", // String - Note title (1-200 chars)
    "content": "Note content", // String - Note content (1-5000 chars)
    "createdAt": "2025-11-20T09:15:43.745Z", // ISO 8601 timestamp
    "updatedAt": "2025-11-20T09:15:43.745Z" // ISO 8601 timestamp
}
```

---

## HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | OK - Request successful |
| 201 | Created - Resource created successfully |
| 400 | Bad Request - Invalid input or validation error |
| 404 | Not Found - Resource not found |
| 429 | Too Many Requests - Rate limit exceeded |
| 500 | Internal Server Error - Server error |

---

## Rate Limiting

- **General API**: 100 requests per minute per IP
- **Write Operations** (POST, PUT, DELETE): 20 requests per minute per IP

Rate limit headers are included in responses:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests in window
- `X-RateLimit-Reset`: Time when rate limit resets

---

## Request ID

Every request receives a unique `requestId` (UUID v4) that:
- Is included in the response
- Can be sent via `X-Request-ID` header
- Is used for request tracing and debugging

---

## Error Handling

All errors return a consistent structure with:
- `success: false`
- Descriptive error message
- Appropriate HTTP status code
- Request ID for tracing

Common error scenarios:
- **Validation errors**: 400 Bad Request
- **Not found**: 404 Not Found
- **Rate limit exceeded**: 429 Too Many Requests
- **Server errors**: 500 Internal Server Error

---

## Example cURL Requests

### Create Note
```bash
curl -X POST http://localhost:3099/api/notes \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My First Note",
    "content": "This is the content of my first note"
  }'
```

### Get All Notes
```bash
curl -X GET "http://localhost:3099/api/notes?page=1&limit=10"
```

### Get Note by ID
```bash
curl -X GET http://localhost:3099/api/notes/1
```

### Update Note
```bash
curl -X PUT http://localhost:3099/api/notes/1 \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Title",
    "content": "Updated content"
  }'
```

### Delete Note
```bash
curl -X DELETE http://localhost:3099/api/notes/1
```

### Health Check
```bash
curl -X GET http://localhost:3099/api/notes/health
```

---

## Notes

1. **Input Sanitization**: All user inputs are sanitized to prevent XSS attacks
2. **Caching**: Responses may be cached using Redis for improved performance
3. **Pagination**: Default page size is 50, maximum is 100
4. **Timestamps**: All timestamps are in ISO 8601 format (UTC)
5. **ID Format**: Note IDs are numeric and auto-incremented

