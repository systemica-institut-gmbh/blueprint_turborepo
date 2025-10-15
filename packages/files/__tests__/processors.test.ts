import { describe, it, expect, beforeEach, afterAll, mock } from "bun:test";
import fs from "fs";
import path from "path";
import os from "os";
import type { Envelope } from "@repo/encryption";

const sealBufferMock = mock(async (_input: Buffer) =>
  makeEnvelope(Buffer.from("cipher-default")),
);
const unsealBufferMock = mock(async () => Buffer.from("decrypted-default"));
const unsealMock = mock(async () => Buffer.from("decrypted-default"));

mock.module("@repo/encryption", () => ({
  sealBuffer: sealBufferMock,
  unsealBuffer: unsealBufferMock,
  unseal: unsealMock,
  applyEncryption: () => {},
}));

const { finalizeFileUpload } = await import(
  "../src/processors/finalizeFileUpload"
);
const { downloadFile } = await import("../src/processors/downloadFile");
const { requestFileUploadFromBuffer } = await import(
  "../src/processors/requestFileUploadFromBuffer"
);
const { requestFileUploadFromPath } = await import(
  "../src/processors/requestFileUploadFromPath"
);
const { deleteFile } = await import("../src/processors/deleteFile");
const fileModelModule = await import("../src/models/file");

const originalCreate = fileModelModule.File.create;
const originalFindOne = fileModelModule.File.findOne;
const originalDeleteOne = fileModelModule.File.deleteOne;

const fileCreateMock = mock(async (doc: any) => ({
  toObject: () => ({ _id: "file-id", ...doc }),
}));
let currentFileRecord: any = null;
const fileFindOneMock = mock(() => ({
  lean: () => Promise.resolve(currentFileRecord),
}));
const fileDeleteOneMock = mock(() => ({
  exec: () => Promise.resolve({ acknowledged: true }),
}));

(fileModelModule.File as any).create = fileCreateMock;
(fileModelModule.File as any).findOne = fileFindOneMock;
(fileModelModule.File as any).deleteOne = fileDeleteOneMock;

const makeEnvelope = (content: Buffer): Envelope => ({
  ciphertext: content.toString("base64"),
  algorithm: "XChaCha20-Poly1305",
  wrappedDEK1: {
    kid: "kid-1",
    kekVersion: 1,
    data: "",
    nonce: "",
    alg: "ALG",
    wrapVersion: "1",
    context: "CTX",
  },
  wrappedDEK2: {
    kid: "kid-2",
    kekVersion: 1,
    data: "",
    nonce: "",
    alg: "ALG",
    wrapVersion: "1",
    context: "CTX",
  },
  timestamp: "2024-01-01T00:00:00.000Z",
});

beforeEach(() => {
  process.env.FILEAPI_WEBHOOK_BASE_URL = "https://app.example.com/webhook";
  process.env.BUNNY_PULL_ZONE_URL = "https://cdn.example.com";

  sealBufferMock.mockReset();
  unsealBufferMock.mockReset();
  unsealMock.mockReset();
  fileCreateMock.mockReset();
  fileFindOneMock.mockReset();
  fileDeleteOneMock.mockReset();
  currentFileRecord = null;

  sealBufferMock.mockImplementation(async (input: Buffer) =>
    makeEnvelope(Buffer.from(`cipher-${input.length}`)),
  );
  unsealBufferMock.mockImplementation(async () =>
    Buffer.from("decrypted-default"),
  );
  unsealMock.mockImplementation(async () => Buffer.from("decrypted-default"));
  fileCreateMock.mockImplementation(async (doc: any) => ({
    toObject: () => ({ _id: "file-id", ...doc }),
  }));
  fileFindOneMock.mockImplementation(() => ({
    lean: () => Promise.resolve(currentFileRecord),
  }));
  fileDeleteOneMock.mockImplementation(() => ({
    exec: () => Promise.resolve({ acknowledged: true }),
  }));
});

afterAll(() => {
  (fileModelModule.File as any).create = originalCreate;
  (fileModelModule.File as any).findOne = originalFindOne;
  (fileModelModule.File as any).deleteOne = originalDeleteOne;
});

describe("finalizeFileUpload", () => {
  it("uploads encrypted payload and persists metadata", async () => {
    const downloadMock = mock(
      async () => new Response("processed-file", { status: 200 }),
    );
    const uploadMock = mock(async () => {});
    const deleteMock = mock(async () => {});

    const envelope = makeEnvelope(Buffer.from("cipher-custom"));
    sealBufferMock.mockImplementation(async () => envelope);

    const input = {
      payload: {
        task_id: "task-42",
        status: "completed",
        extra_fields: {
          target_path: "/docs/report.pdf",
          mime: "application/pdf",
          original_file_name: "report.pdf",
          custom: true,
        },
      },
    };

    const result = await finalizeFileUpload(input, {
      fileApi: { downloadFile: downloadMock },
      bunnyApi: { uploadFile: uploadMock, deleteFile: deleteMock },
      pullBaseResolver: () => "https://cdn.example.com",
    });

    expect(downloadMock).toHaveBeenCalledWith({ taskId: "task-42" });
    expect(uploadMock).toHaveBeenCalledTimes(1);
    const uploadArgs = uploadMock.mock.calls[0]![0];
    expect(uploadArgs).toMatchObject({
      key: "docs/report.pdf",
      contentType: "application/pdf",
    });
    expect(uploadArgs.body).toBeInstanceOf(Buffer);

    expect(fileCreateMock).toHaveBeenCalledTimes(1);
    const storedDoc = fileCreateMock.mock.calls[0]![0];
    expect(storedDoc).toMatchObject({
      path: "docs/report.pdf",
      filename: "report.pdf",
      isEncrypted: true,
      envelope,
      metadata: { custom: true, task_id: "task-42" },
    });
    expect(result.file.cdnUrl).toBe("https://cdn.example.com/docs/report.pdf");
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("rolls back storage when the upload fails", async () => {
    const downloadMock = mock(
      async () => new Response("processed-file", { status: 200 }),
    );
    const uploadMock = mock(async () => {
      throw new Error("upload failed");
    });
    const deleteMock = mock(async () => {});

    const input = {
      payload: {
        task_id: "task-99",
        status: "completed",
        extra_fields: {
          target_path: "images/photo.png",
        },
      },
    };

    await expect(
      finalizeFileUpload(input, {
        fileApi: { downloadFile: downloadMock },
        bunnyApi: { uploadFile: uploadMock, deleteFile: deleteMock },
        pullBaseResolver: () => "https://cdn.example.com",
      }),
    ).rejects.toThrow("upload failed");

    expect(deleteMock).toHaveBeenCalledWith({ key: "images/photo.png" });
    expect(fileCreateMock).not.toHaveBeenCalled();
  });
});

describe("downloadFile", () => {
  it("writes the downloaded body without decrypting when no record exists", async () => {
    const tmpDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "files-test-"),
    );
    const targetDir = path.join(tmpDir, "downloads");
    fs.mkdirSync(targetDir);

    const plainContent = "plain-response";
    const downloadMock = mock(
      async () => new Response(plainContent, { status: 200 }),
    );

    const resultPath = await downloadFile(
      "https://cdn.example.com/assets/plain.txt?token=123",
      targetDir,
      true,
      {
        bunnyApi: { downloadFile: downloadMock },
        pullBaseResolver: () => "https://cdn.example.com",
      },
    );

    expect(fs.readFileSync(resultPath, "utf8")).toBe(plainContent);
    const args = downloadMock.mock.calls[0]![0];
    expect(args).toMatchObject({ key: "assets/plain.txt", raw: true });

    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  });

  it("decrypts the payload when an encrypted record is present", async () => {
    const tmpDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "files-test-"),
    );
    const targetDir = path.join(tmpDir, "downloads");
    fs.mkdirSync(targetDir);

    const encryptedBody = Buffer.from("ENCRYPTED-DATA");
    currentFileRecord = {
      isEncrypted: true,
      envelope: makeEnvelope(Buffer.from("stale-cipher")),
    };
    unsealMock.mockImplementationOnce(async (envelope: Envelope) => {
      expect(envelope.ciphertext).toBe(encryptedBody.toString("base64"));
      return Buffer.from("DECRYPTED-CONTENT");
    });

    const downloadMock = mock(
      async () => new Response(encryptedBody, { status: 200 }),
    );

    const resultPath = await downloadFile(
      "https://cdn.example.com/secure/item.bin?v=1",
      targetDir,
      true,
      {
        bunnyApi: { downloadFile: downloadMock },
        pullBaseResolver: () => "https://cdn.example.com",
      },
    );

    expect(fs.readFileSync(resultPath, "utf8")).toBe("DECRYPTED-CONTENT");
    expect(unsealMock).toHaveBeenCalledTimes(1);

    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  });
});

describe("requestFileUploadFromBuffer", () => {
  it("submits the sanitize request with derived metadata", async () => {
    const sanitizeMock = mock(async () => new Response(null, { status: 202 }));

    await requestFileUploadFromBuffer(
      {
        buffer: Buffer.from("payload"),
        targetPath: "files/doc.txt",
        mime: "text/plain",
        extraFields: { foo: "bar" },
      },
      {
        fileApi: { sanitizeValidateMalwareScanFile: sanitizeMock },
        idFactory: () => "job-xyz",
      },
    );

    expect(sanitizeMock).toHaveBeenCalledTimes(1);
    const payload = sanitizeMock.mock.calls[0]![0];
    expect(payload.webhookUrl).toContain("job_id=job-xyz");
    expect(payload.extraFields).toMatchObject({
      job_id: "job-xyz",
      target_path: "files/doc.txt",
      foo: "bar",
    });
    expect(payload.file).toBeInstanceOf(Blob);
  });

  it("throws when the FileAPI request fails", async () => {
    const sanitizeMock = mock(
      async () => new Response("boom", { status: 500 }),
    );

    await expect(
      requestFileUploadFromBuffer(
        {
          buffer: Buffer.from("payload"),
          targetPath: "files/doc.txt",
        },
        {
          fileApi: { sanitizeValidateMalwareScanFile: sanitizeMock },
          idFactory: () => "job-err",
        },
      ),
    ).rejects.toThrow("FileAPI task request failed");
  });
});

describe("requestFileUploadFromPath", () => {
  it("delegates to the buffer uploader with the file contents", async () => {
    const tmpDir = await fs.promises.mkdtemp(
      path.join(os.tmpdir(), "files-test-"),
    );
    const filePath = path.join(tmpDir, "sample.txt");
    await fs.promises.writeFile(filePath, "sample-body");

    const delegateMock = mock(async () => {});

    await requestFileUploadFromPath(
      {
        filePath,
        targetPath: "uploads/sample.txt",
      },
      {
        requestFromBuffer: delegateMock,
      },
    );

    expect(delegateMock).toHaveBeenCalledTimes(1);
    const call = delegateMock.mock.calls[0]![0];
    expect(call.targetPath).toBe("uploads/sample.txt");
    expect(call.buffer).toBeInstanceOf(Blob);
    expect(await (call.buffer as Blob).text()).toBe("sample-body");

    await fs.promises.rm(tmpDir, { recursive: true, force: true });
  });
});

describe("deleteFile", () => {
  it("normalizes the key and removes database records", async () => {
    const deleteObjectMock = mock(async () => {});

    await deleteFile("https://cdn.example.com/images/photo.png?token=abc", {
      deleteObject: deleteObjectMock,
    });

    expect(deleteObjectMock).toHaveBeenCalledWith({ key: "images/photo.png" });
    expect(fileDeleteOneMock).toHaveBeenCalledTimes(1);
    const filter = fileDeleteOneMock.mock.calls[0]![0];
    expect(Array.isArray(filter.$or)).toBe(true);
    const serialized = filter.$or.map((entry: any) => JSON.stringify(entry));
    expect(serialized).toContain(JSON.stringify({ path: "images/photo.png" }));
    expect(serialized).toContain(
      JSON.stringify({ cdnUrl: "https://cdn.example.com/images/photo.png" }),
    );
  });

  it("throws when the pathname is empty", async () => {
    await expect(deleteFile("   ")).rejects.toThrow("File name is required");
    expect(fileDeleteOneMock).not.toHaveBeenCalled();
  });
});
