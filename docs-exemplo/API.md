# 🔌 FC3 Video Catalog - API Documentation

## Overview

REST API for managing a video catalog system with categories, genres, cast members, and videos. Built with NestJS following OpenAPI standards.

## 🔧 Base Configuration

```
Base URL: http://localhost:3000
Content-Type: application/json
Authentication: Bearer JWT Token
```

## 🔐 Authentication

### JWT Token Authentication
All endpoints require a valid JWT token from Keycloak:

```http
Authorization: Bearer <jwt_token>
```

### Token Acquisition
```bash
# Generate test token (development only)
node generate-token.js
```

## 📁 Endpoints Overview

### 🎬 Videos API

#### Create Video
```http
POST /videos
Content-Type: application/json

{
  "title": "Video Title",
  "description": "Video description",
  "year_launched": 2024,
  "duration": 120,
  "rating": "L",
  "is_opened": true,
  "categories_id": ["uuid1", "uuid2"],
  "genres_id": ["uuid1", "uuid2"],
  "cast_members_id": ["uuid1", "uuid2"]
}
```

**Response**: `201 Created`
```json
{
  "id": "uuid",
  "title": "Video Title",
  "description": "Video description",
  "year_launched": 2024,
  "duration": 120,
  "rating": "L",
  "is_opened": true,
  "is_published": false,
  "categories": [{"id": "uuid1", "name": "Category 1"}],
  "genres": [{"id": "uuid1", "name": "Genre 1"}],
  "cast_members": [{"id": "uuid1", "name": "Actor 1", "type": 1}],
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

#### Get Video
```http
GET /videos/{id}
```

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "title": "Video Title",
  "description": "Video description",
  "year_launched": 2024,
  "duration": 120,
  "rating": "L",
  "is_opened": true,
  "is_published": false,
  "banner": {
    "name": "banner.jpg",
    "location": "https://storage.url/banner.jpg"
  },
  "thumbnail": {
    "name": "thumb.jpg",
    "location": "https://storage.url/thumb.jpg"
  },
  "video": {
    "name": "video.mp4",
    "raw_location": "https://storage.url/raw.mp4",
    "encoded_location": "https://storage.url/encoded.mp4",
    "status": "completed"
  },
  "categories": [],
  "genres": [],
  "cast_members": [],
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

#### Update Video
```http
PATCH /videos/{id}
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "Updated description"
}
```

#### Upload Video Media
```http
PATCH /videos/{id}/upload
Content-Type: multipart/form-data

banner: <file>
thumbnail: <file>
thumbnail_half: <file>
trailer: <file>
video: <file>
```

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "title": "Video Title",
  "banner": {
    "name": "banner.jpg",
    "location": "https://storage.url/banner.jpg"
  }
}
```

### 📂 Categories API

#### List Categories
```http
GET /categories?page=1&per_page=15&sort=name&sort_dir=asc&filter=search_term
```

**Response**: `200 OK`
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Action",
      "description": "Action movies",
      "is_active": true,
      "created_at": "2024-01-01T00:00:00.000Z"
    }
  ],
  "meta": {
    "current_page": 1,
    "per_page": 15,
    "last_page": 1,
    "total": 1
  }
}
```

#### Create Category
```http
POST /categories
Content-Type: application/json

{
  "name": "Horror",
  "description": "Horror movies",
  "is_active": true
}
```

#### Get Category
```http
GET /categories/{id}
```

#### Update Category
```http
PUT /categories/{id}
Content-Type: application/json

{
  "name": "Updated Horror",
  "description": "Updated description",
  "is_active": false
}
```

#### Delete Category
```http
DELETE /categories/{id}
```

**Response**: `204 No Content`

### 🎭 Genres API

#### List Genres
```http
GET /genres?page=1&per_page=15&sort=name&sort_dir=asc&filter=search_term
```

#### Create Genre
```http
POST /genres
Content-Type: application/json

{
  "name": "Sci-Fi",
  "categories_id": ["uuid1", "uuid2"],
  "is_active": true
}
```

#### Get Genre
```http
GET /genres/{id}
```

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "name": "Sci-Fi",
  "categories": [
    {
      "id": "uuid1",
      "name": "Action"
    }
  ],
  "is_active": true,
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

#### Update Genre
```http
PUT /genres/{id}
Content-Type: application/json

{
  "name": "Science Fiction",
  "categories_id": ["uuid1"],
  "is_active": true
}
```

#### Delete Genre
```http
DELETE /genres/{id}
```

### 👥 Cast Members API

#### List Cast Members
```http
GET /cast-members?page=1&per_page=15&sort=name&sort_dir=asc&filter=search_term
```

#### Create Cast Member
```http
POST /cast-members
Content-Type: application/json

{
  "name": "John Doe",
  "type": 1
}
```

**Cast Member Types**:
- `1`: Director
- `2`: Actor

#### Get Cast Member
```http
GET /cast-members/{id}
```

#### Update Cast Member
```http
PUT /cast-members/{id}
Content-Type: application/json

{
  "name": "Jane Doe",
  "type": 2
}
```

#### Delete Cast Member
```http
DELETE /cast-members/{id}
```

## 📋 Common Request Parameters

### Pagination & Search
All list endpoints support:

| Parameter | Type | Description | Default |
|-----------|------|-------------|---------|
| `page` | number | Page number | 1 |
| `per_page` | number | Items per page | 15 |
| `sort` | string | Sort field | name |
| `sort_dir` | string | Sort direction (asc/desc) | asc |
| `filter` | string | Search term | - |

### Example
```http
GET /categories?page=2&per_page=10&sort=created_at&sort_dir=desc&filter=action
```

## ⚠️ Error Responses

### Validation Error
```http
HTTP/1.1 422 Unprocessable Entity
```
```json
{
  "statusCode": 422,
  "error": "Unprocessable Entity",
  "message": [
    {
      "field": "title",
      "messages": ["title should not be empty"]
    }
  ]
}
```

### Not Found Error
```http
HTTP/1.1 404 Not Found
```
```json
{
  "statusCode": 404,
  "error": "Not Found",
  "message": "Video with id uuid not found"
}
```

### Authentication Error
```http
HTTP/1.1 401 Unauthorized
```
```json
{
  "statusCode": 401,
  "error": "Unauthorized",
  "message": "Invalid or expired token"
}
```

### Server Error
```http
HTTP/1.1 500 Internal Server Error
```
```json
{
  "statusCode": 500,
  "error": "Internal Server Error",
  "message": "Something went wrong"
}
```

## 🔄 RabbitMQ Integration

### Video Processing Events

When videos are uploaded, the system publishes messages to RabbitMQ queues for asynchronous processing:

#### Video Conversion Message
```json
{
  "video": {
    "resource_id": "video-uuid.video",
    "status": "pending",
    "raw_location": "videos/uuid/raw.mp4"
  }
}
```

#### Video Completed Message
```json
{
  "video": {
    "resource_id": "video-uuid.video",
    "status": "completed",
    "encoded_video_folder": "videos/uuid/mpeg-dash"
  }
}
```

## 📊 Rate Limiting

- **Default**: 100 requests per minute per IP
- **Authenticated**: 1000 requests per minute per user
- **Upload**: 10 file uploads per minute per user

## 🧪 Testing the API

### Using the provided HTTP file
```bash
# Use the api.http file in the project root
# Compatible with VS Code REST Client extension
```

### Example cURL commands
```bash
# Create category
curl -X POST http://localhost:3000/categories \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"name": "Action", "description": "Action movies"}'

# Upload video files
curl -X PATCH http://localhost:3000/videos/{id}/upload \
  -H "Authorization: Bearer <token>" \
  -F "banner=@banner.jpg" \
  -F "video=@video.mp4"
```

## 📚 Additional Resources

- [Domain Models Documentation](./DOMAIN.md)
- [Architecture Overview](./ARCHITECTURE.md)
- [Development Setup](./DEVELOPMENT.md)