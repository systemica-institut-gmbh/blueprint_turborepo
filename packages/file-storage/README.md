# @repo/file-storage

File storage and management package for the Blueprint Turborepo application. This package provides file upload, download, and management functionality with BunnyCDN integration.

## Purpose

This package handles file storage operations and provides:

- File upload to BunnyCDN storage
- File download and streaming capabilities
- File deletion and cleanup
- Both file path and buffer-based uploads
- Integration with BunnyCDN as the primary storage provider
- Error handling and validation for file operations

## Structure

```
src/
├── configs/          # Storage provider configuration
│   ├── bunny.ts         # BunnyCDN API configuration
│   └── index.ts
├── models/           # Storage-related models (if any)
│   └── index.ts
└── processors/       # File processing operations
    ├── deleteFile.ts        # File deletion processor
    ├── downloadFile.ts      # File download processor
    ├── downloadFileStream.ts # File streaming processor
    ├── uploadFile.ts        # File upload processors
    └── index.ts
```

## Key Features

- **Multiple Upload Methods**: Support for both file paths and buffer uploads
- **BunnyCDN Integration**: Optimized for BunnyCDN storage service
- **Stream Support**: Efficient file streaming for downloads
- **Error Handling**: Comprehensive error handling and validation
- **Flexible Upload**: Handle both local files and in-memory buffers
- **URL Generation**: Automatic URL generation for uploaded files

## Processor Details

### Upload Processors

**`uploadFileProcessor(filepath: string, pathname: string)`**

- Uploads a file from local filesystem
- Returns CDN URL on success
- Validates file existence before upload
- Handles upload errors gracefully

**`uploadFileBufferProcessor(buffer: Buffer, pathname: string)`**

- Uploads file data from memory buffer
- Ideal for form uploads and API integrations
- Returns CDN URL on success
- More memory-efficient for small to medium files

### Download Processors

**`downloadFileProcessor(pathname: string)`**

- Downloads file as Buffer
- Suitable for small to medium files
- Returns file content in memory

**`downloadFileStreamProcessor(pathname: string)`**

- Returns readable stream for file
- Memory-efficient for large files
- Ideal for streaming responses

### Delete Processor

**`deleteFileProcessor(pathname: string)`**

- Removes file from BunnyCDN storage
- Returns boolean success indicator
- Handles deletion errors gracefully

## Environment Variables

Required environment variables:

```env
# BunnyCDN Configuration
BUNNY_STORAGE_ZONE_NAME=your-storage-zone-name
BUNNY_STORAGE_ACCESS_TOKEN=your-bunnycdn-access-key
BUNNY_STORAGE_SERVICE_URL=https://your-pull-zone.b-cdn.net/
```

## Error Handling

All processors include comprehensive error handling:

- File existence validation
- Network error handling
- BunnyCDN API error responses
- Graceful failure modes
- Detailed error logging

## Dependencies

This package relies on:

- `axios` - HTTP client for BunnyCDN API calls
- `fs/promises` - Node.js filesystem operations
- `@repo/shared` - Shared utilities and configurations
