# 🎯 FC3 Video Catalog - Domain Models

## Overview

This document describes the core domain models and business rules of the video catalog system, following Domain-Driven Design (DDD) principles.

## 🏗️ Domain Structure

```
Core Domain
├── Video Management (Primary)
├── Category Management
├── Genre Management
└── Cast Member Management
```

## 🎬 Video Aggregate

The central aggregate of the system, representing a video with all its associated metadata and media files.

### Video Entity

```typescript
export class Video extends AggregateRoot {
  video_id: VideoId
  title: string
  description: string
  year_launched: number
  duration: number
  rating: Rating
  is_opened: boolean
  is_published: boolean

  // Media attachments
  banner?: Banner
  thumbnail?: Thumbnail
  thumbnail_half?: ThumbnailHalf
  trailer?: Trailer
  video?: VideoMedia

  // Relationships
  categories_id: Map<string, CategoryId>
  genres_id: Map<string, GenreId>
  cast_members_id: Map<string, CastMemberId>

  created_at: Date
}
```

### Business Rules

#### Video Creation Rules
- **Title**: Required, min 1 character, max 255 characters
- **Description**: Required, min 1 character, max 4000 characters
- **Duration**: Required, positive integer (minutes)
- **Year Launched**: Required, between 1900 and current year + 1
- **Rating**: Must be valid rating (L, 10, 12, 14, 16, 18)
- **Categories**: At least one category must be associated
- **Genres**: At least one genre must be associated
- **Cast Members**: At least one cast member must be associated

#### Publication Rules
- Video can only be published when:
  - All required media files are uploaded
  - Video processing is completed
  - All metadata validation passes

#### Media Upload Rules
- **Banner**: JPEG/PNG, max 2MB, 1920x1080px recommended
- **Thumbnail**: JPEG/PNG, max 1MB, 320x180px recommended
- **Thumbnail Half**: JPEG/PNG, max 1MB, 160x90px recommended
- **Trailer**: MP4, max 100MB, H.264 codec
- **Video**: MP4, max 2GB, H.264 codec

### Value Objects

#### Rating
```typescript
export class Rating extends ValueObject {
  private static readonly VALID_RATINGS = ['L', '10', '12', '14', '16', '18'];

  constructor(private readonly value: string) {
    this.validate();
  }

  static create(value: string): Either<Rating, ValidationError>
}
```

**Age Rating System (Brazilian Classification)**:
- **L**: Livre (Free for all ages)
- **10**: Not recommended for children under 10
- **12**: Not recommended for children under 12
- **14**: Not recommended for children under 14
- **16**: Not recommended for children under 16
- **18**: Not recommended for children under 18

#### Media Value Objects

##### Banner
```typescript
export class Banner extends ValueObject {
  name: string
  location: string

  static create(name: string, location: string): Either<Banner, ValidationError>
}
```

##### VideoMedia
```typescript
export class VideoMedia extends ValueObject {
  name: string
  raw_location: string
  encoded_location?: string
  status: AudioVideoMediaStatus

  static create(props: VideoMediaProps): Either<VideoMedia, ValidationError>
}
```

**Media Status**:
- `pending`: Upload completed, processing not started
- `processing`: Currently being processed
- `completed`: Processing finished successfully
- `failed`: Processing failed

### Domain Events

#### VideoCreatedEvent
```typescript
export class VideoCreatedEvent extends DomainEvent {
  aggregate_id: VideoId
  occurred_on: Date

  constructor(aggregate: Video) {
    super();
    this.aggregate_id = aggregate.video_id;
    this.occurred_on = new Date();
  }
}
```

#### VideoAudioMediaReplaced
```typescript
export class VideoAudioMediaReplaced extends DomainEvent {
  aggregate_id: VideoId
  media_type: 'trailer' | 'video'
  occurred_on: Date
}
```

## 📂 Category Aggregate

Represents video categorization for content organization.

### Category Entity

```typescript
export class Category extends AggregateRoot {
  category_id: CategoryId
  name: string
  description: string | null
  is_active: boolean
  created_at: Date
}
```

### Business Rules

#### Category Creation Rules
- **Name**: Required, min 1 character, max 255 characters, unique
- **Description**: Optional, max 4000 characters
- **Is Active**: Boolean flag for soft deletion

#### Category Deletion Rules
- Categories with associated videos cannot be deleted
- Soft deletion (is_active = false) is preferred
- Hard deletion only allowed if no references exist

## 🎭 Genre Aggregate

Represents video genres with category associations.

### Genre Entity

```typescript
export class Genre extends AggregateRoot {
  genre_id: GenreId
  name: string
  categories_id: Map<string, CategoryId>
  is_active: boolean
  created_at: Date
}
```

### Business Rules

#### Genre Creation Rules
- **Name**: Required, min 1 character, max 255 characters, unique
- **Categories**: At least one category must be associated
- **Category Validation**: All referenced categories must exist and be active

#### Genre-Category Relationship
- Genres must be associated with at least one active category
- When a category is deactivated, genres must maintain at least one active category
- Genre becomes inactive if all associated categories are inactive

## 👥 Cast Member Aggregate

Represents actors, directors, and other video contributors.

### Cast Member Entity

```typescript
export class CastMember extends AggregateRoot {
  cast_member_id: CastMemberId
  name: string
  type: CastMemberType
  created_at: Date
}
```

### Cast Member Types

```typescript
export enum CastMemberType {
  DIRECTOR = 1,
  ACTOR = 2
}
```

### Business Rules

#### Cast Member Creation Rules
- **Name**: Required, min 1 character, max 255 characters
- **Type**: Must be either DIRECTOR (1) or ACTOR (2)
- **Uniqueness**: Name + Type combination should be unique

## 🔄 Domain Services

### Video Publication Service

```typescript
export class VideoPublicationService {
  canPublish(video: Video): boolean {
    return video.hasAllRequiredMedia() &&
           video.allMediaProcessingCompleted() &&
           video.hasValidAssociations();
  }
}
```

### Content Validation Service

```typescript
export class ContentValidationService {
  validateVideoContent(video: Video): ValidationResult {
    // Content moderation rules
    // Metadata validation
    // Business rule enforcement
  }
}
```

## 📊 Repository Interfaces

### Video Repository

```typescript
export interface IVideoRepository {
  insert(video: Video): Promise<void>
  findById(id: VideoId): Promise<Video | null>
  findAll(searchParams: VideoSearchParams): Promise<VideoSearchResult>
  update(video: Video): Promise<void>
  delete(id: VideoId): Promise<void>
}
```

### Search Parameters

```typescript
export type VideoSearchParams = {
  page?: number
  per_page?: number
  sort?: string
  sort_dir?: 'asc' | 'desc'
  filter?: string
  categories_id?: CategoryId[]
  genres_id?: GenreId[]
  cast_members_id?: CastMemberId[]
}
```

## 🎯 Use Cases

### Video Use Cases

#### CreateVideoUseCase
```typescript
export class CreateVideoUseCase {
  async execute(input: CreateVideoInput): Promise<CreateVideoOutput> {
    // 1. Validate input data
    // 2. Validate entity references (categories, genres, cast members)
    // 3. Create video aggregate
    // 4. Persist to repository
    // 5. Emit domain events
  }
}
```

#### UpdateVideoUseCase
```typescript
export class UpdateVideoUseCase {
  async execute(input: UpdateVideoInput): Promise<UpdateVideoOutput> {
    // 1. Load existing video
    // 2. Validate changes
    // 3. Apply changes to aggregate
    // 4. Persist changes
    // 5. Emit domain events if needed
  }
}
```

#### UploadAudioVideoMediasUseCase
```typescript
export class UploadAudioVideoMediasUseCase {
  async execute(input: UploadAudioVideoMediaInput): Promise<UploadAudioVideoMediaOutput> {
    // 1. Load video aggregate
    // 2. Validate media files
    // 3. Upload to storage
    // 4. Update video with media references
    // 5. Trigger async processing
  }
}
```

## 🔐 Business Invariants

### System-Wide Invariants

1. **Entity References**: All foreign key references must point to existing, active entities
2. **Soft Deletion**: Entities with dependencies use soft deletion (is_active flag)
3. **Audit Trail**: All changes must be traceable with timestamps
4. **Idempotency**: Operations must be idempotent where possible

### Video-Specific Invariants

1. **Media Consistency**: Video media state must be consistent with processing status
2. **Publication Rules**: Published videos must have all required media and valid associations
3. **Rating Compliance**: Video rating must be appropriate for target audience
4. **Duration Accuracy**: Video duration must match actual media file duration

### Validation Rules

#### Cross-Entity Validation
- Categories referenced by genres must exist and be active
- Genres referenced by videos must exist and be active
- Cast members referenced by videos must exist
- Categories referenced by videos must exist and be active

#### Media Validation
- Uploaded files must match expected formats and size limits
- Media processing status must be tracked and updated
- Failed processing must be retried with exponential backoff
- Completed processing must update video publication status

## 📈 Performance Considerations

### Aggregate Size Management
- Video aggregate includes only essential media references
- Large collections (categories, genres, cast members) use ID references
- Media files stored separately with location references

### Event Sourcing
- Domain events enable async processing
- Video processing events trigger external encoding services
- Event replay capabilities for system recovery

### Caching Strategy
- Category/Genre/Cast Member lists cached for performance
- Video metadata cached separately from media files
- Search results cached with appropriate TTL

## 🧪 Testing Strategy

### Domain Tests
- **Unit Tests**: Entity business rules and value object validation
- **Integration Tests**: Repository implementations and database constraints
- **Domain Tests**: Use case orchestration and domain service logic

### Test Data Builders
```typescript
export class VideoFakeBuilder {
  static aVideo(): VideoFakeBuilder
  static theVideos(count: number): VideoFakeBuilder[]

  withTitle(title: string): VideoFakeBuilder
  withCategories(...categories: Category[]): VideoFakeBuilder
  build(): Video
}
```

## 📚 Related Documentation

- [Architecture Overview](./ARCHITECTURE.md)
- [API Documentation](./API.md)
- [Development Setup](./DEVELOPMENT.md)