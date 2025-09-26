# File Upload Processors

In our codebase the file processors handles the file upload, download,
encryption, and deletion, leveraging **BunnyCDN** as the storage layer and
supporting optional encryption for personal files. It is built around modular
processors, each responsible for a specific part of the file lifecycle.

## overview of the file uploading system

`file -> preProcessing -> (encrypting) -> uploadFileToBunny`

## Processors (blueprint/shared/processors/file)

## uploadFileProcessor

This processor is the main processor for file upload to **BunnyCDN** This
processor will take four arguments:

- filePath - _The local path of the file to upload._
- fileName - _The name of the file_
- personal - _Determines whether the file should be uploaded in an encrypted
  form (true) or in its original form (false)_
- options - \_Parameters to pre-process the file. (e.g., resize, format
  conversion).

#### workflow

- Verifies file existence.
- Passes the file to `fileApiProcessor` for pre-processing.
- If `personal === true`, encrypts the processed file using
  `encryptFileProcessor`
- Uploads final version to BunnyCDN using `bunnyApi.`
- Returns the Bunny CDN URL of the uploaded file.

#### example use cases

- Upload a Public Image

```
await uploadFileProcessor(
  "/tmp/cat.jpg",
  "cat.jpg",
  false,
  { resize: "500x500" }
);

```

- Upload a Personal Encrypted Document

```
await uploadFileProcessor(
  "/tmp/contract.pdf",
  "contract.pdf",
  true,
  { compress: true }
);

```

#### The uploadFileProcessor Processor is used with

The `fileApiProcessor` and `encryptFileProcessor` processors.

## fileApiProcessor

This processor Sends a file to an external image-processing API for
transformations.The processor takes three arguments:

- pathName - _The local path of the file to upload._
- fileName - _The name of the file_
- options - _Parameters to pre-process the file_ (e.g., image resize,
  compression).

#### workflow

- Creates a form data payload.
- Sends request to `axios` instance
- Return the processed image stream in response.

#### The fileApiProcessor is used with

The `uploadFileProcessor` processor

## uploadFileBufferProcessor

This processor is designed to upload files to **BunnyCDN** directly from a
**Buffer** instead of reading from a file path. It is useful in scenarios where
the file content is generated or transformed in-memory and doesn't exist as a
physical file on disk.

### Parameters

- `buffer` - _The file content as a Buffer._
- `fileName` - _The name of the file to be used when uploading to BunnyCDN._

### Workflow

- Validates that both `buffer` and `fileName` are provided.
- Generates a unique file name using the `generateUniqueFileName` utility.
- Uploads the buffer to BunnyCDN using `bunnyApi.put()`, with the content type
  set as `application/octet-stream`.
- If the upload is successful (HTTP 201 and "File uploaded." message), returns
  the full BunnyCDN URL of the uploaded file.

### Example Use Case

Upload an in-memory PDF buffer:

```ts
const buffer = fs.readFileSync("/tmp/sample.pdf");

await uploadFileBufferProcessor(buffer, "sample.pdf");
```

## downloadFileProcessor

This processor downloads a file from a given URL and saves it locally. It takes
two arguments:

- fileUrl - _The URL of the file to download_
- targetDir - Directory to save the file.

#### workflow

- Receives `fileUrl` (remote file location) and `targetDir` (local storage path)
- Sends HTTP GET request to BunnyCDN using the `fileUrl`
- Creates a writable stream in the `targetDir` using the original file name
- Pipes the response data into the writable stream (downloads the file locally)
- Returns the full local path of the downloaded file

#### example use cases

- download a file from _**BunnyCDN**_

```
await downloadFileProcessor(
  "https://bunnycdn.storage/my-folder/contract.pdf",
  "/tmp"
);

```

#### used with

`decryptFileProcessor` processor

## deleteFileProcessor

This processor would take the name of the file `fileName` and simply delete that
file from bunny storage.The processor only takes one parameter

fileName: string – Name of the file in BunnyCDN.

#### workflow

- Sends DELETE request using Bunny API client
- Deletes file from BunnyCDN.

#### example use cases

```
await deleteFileProcessor("contract.pdf");

```

## downloadFileStreamProcessor

Downloads a file from BunnyCDN and returns a **readable stream**. Useful for
on-the-fly processing or piping without saving to disk.

- **fileUrl** — _The full BunnyCDN URL of the file._

#### Workflow

1. Call `bunnyApi.get(fileUrl, { responseType: "stream" })`.
2. Return `response.data` (a `Readable` stream).

#### Example

```ts
import { downloadFileStreamProcessor } from "@blueprint/shared/processors/file/downloadFileStreamProcessor";
import fs from "fs";

const stream = await downloadFileStreamProcessor(
  "https://bunnycdn.storage/my-folder/contract.pdf",
);

// e.g., pipe directly to a local file
stream.pipe(fs.createWriteStream("/tmp/contract.pdf"));
```

_Used with_: `decryptFileProcessor` (for encrypted files)

### Working flow

- When uploading a file, the `uploadFileProcessor` function is used to upload it
  to BunnyCDN. If we pass `personal=true`, the file will be stored in encrypted
  format. The uploadFileProcessor function then returns the uploaded file’s
  `URL`, which can be stored as a reference in the database.

- To retrieve a file, we first download it using the `downloadFileProcessor`. We
  then check if the file is encrypted. If it is, we decrypt it using the
  `decryptFileProcessor`.

- We also have a `deleteFileProcessor` function that deletes files from
  BunnyCDN. This is useful when updating a file: the old file can be deleted
  using deleteFileProcessor, and the new file can then be uploaded using
  `uploadFileProcessor`.

```
[Local File]
   ↓
[fileApiProcessor]
   ↓ (processed image)
[encryptFileProcessor] (optional, if personal = true)
   ↓
[uploadFileProcessor → bunnyApi.put()]
   ↓
[delete local temp files]

```

## What Can We Do With These Processors?

- Upload encrypted or unencrypted files to BunnyCDN.

- Pre-process images (resize, optimize) before upload.

- Encrypt files for personal/private storage.

- Download and locally retrieve remote files (useful for decryption or audit).

- Delete files from BunnyCDN as part of update/cleanup.

## Metadata (and BunnyCDN Handling)

Current State:

- No clear metadata is attached to files either before upload or after
  processing.

- BunnyCDN does not support rich metadata storage like S3 directly with
  key-value pairs per file.

### What we can do?

- We can Upload an extra file alongside the main file: e.g. for photo.jpg,
  upload photo.jpg.meta.json
