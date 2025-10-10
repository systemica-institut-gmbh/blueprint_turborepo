import { describe, it, expect, mock } from "bun:test";
import { __resetBunnyApiForTests__, createBunnyApi } from "../src";
import type {
  BunnyStorageClient,
  StorageRequestOptions,
} from "../src/clients/storage/bunny";
import type { Response as HttpsResponse } from "@repo/https";
import { BunnyRequestError } from "../src/errors/bunny";

const makeEnhancedResponse = (
  key: string,
): HttpsResponse & {
  ok: boolean;
  textSafe: () => Promise<string>;
  jsonSafe: <T>() => Promise<T>;
  assertOk: () => HttpsResponse;
} => {
  const headers = new Headers({ "content-type": "text/plain" });
  const base: HttpsResponse & {
    ok: boolean;
    textSafe: () => Promise<string>;
    jsonSafe: <T>() => Promise<T>;
    assertOk: () => HttpsResponse;
  } = {
    status: 200,
    headers,
    data: "ok",
    url: key,
    config: { url: key, method: "GET" } as any,
    ok: true,
    textSafe: async () => "ok",
    jsonSafe: async <T>() => "ok" as T,
    assertOk: () => base,
  };
  return base;
};

const createSpyClient = () => {
  const spies = {
    putObject: mock(
      async (
        _key: string,
        _body: BodyInit | null,
        options?: StorageRequestOptions,
      ) => {
        return new Response(null, { status: 201, headers: options?.headers });
      },
    ),
    getObject: mock(async (key: string, options?: StorageRequestOptions) => {
      if (options?.raw) {
        return new Response("ok", {
          status: 200,
          headers: { "content-type": "text/plain" },
        });
      }
      return makeEnhancedResponse(key);
    }),
    deleteObject: mock(async () => new Response(null, { status: 204 })),
    headObject: mock(async () => new Response(null, { status: 200 })),
    list: mock(async () => makeEnhancedResponse("list")),
  } satisfies BunnyStorageClient as unknown as BunnyStorageClient;
  return spies;
};

describe("createBunnyApi", () => {
  it("throws when uploadFile body is missing", async () => {
    __resetBunnyApiForTests__();
    const api = createBunnyApi({ client: createSpyClient() });

    await expect(
      api.uploadFile({ key: "missing-body", body: null }),
    ).rejects.toThrow("uploadFile requires a body");
  });

  it("normalizes headers and forwards options to underlying client", async () => {
    __resetBunnyApiForTests__();
    const client = createSpyClient();
    const api = createBunnyApi({ client });

    await api.uploadFile({
      key: "docs/file.txt",
      body: new Blob(["payload"], { type: "text/plain" }),
      contentType: "text/plain",
      checksum: "abc123==",
    });
    await api.downloadFile({ key: "docs/file.txt", raw: true });
    await api.deleteFile({ key: "docs/file.txt" });

    expect(client.putObject).toHaveBeenCalledTimes(1);
    const [putKey, , putOptions] = client.putObject.mock.calls[0] ?? [];
    expect(putKey).toBe("docs/file.txt");
    expect(new Headers(putOptions?.headers).get("Content-Type")).toBe(
      "text/plain",
    );
    expect(new Headers(putOptions?.headers).get("Content-MD5")).toBe(
      "abc123==",
    );

    expect(client.getObject).toHaveBeenCalledWith(
      "docs/file.txt",
      expect.objectContaining({ raw: true }),
    );
    expect(client.deleteObject).toHaveBeenCalledWith(
      "docs/file.txt",
      expect.any(Object),
    );
  });

  it("returns enhanced response by default", async () => {
    __resetBunnyApiForTests__();
    const api = createBunnyApi({ client: createSpyClient() });

    const res = await api.downloadFile({ key: "notes.txt" });
    expect("ok" in res && res.ok).toBe(true);
  });

  it("maps storage client errors to Bunny errors", async () => {
    __resetBunnyApiForTests__();
    const client: BunnyStorageClient = {
      putObject: async () => {
        throw Object.assign(new Error("forbidden"), { status: 400 });
      },
      getObject: async () => makeEnhancedResponse("notes"),
      deleteObject: async () => new Response(null, { status: 204 }),
      headObject: async () => new Response(null, { status: 200 }),
      list: async () => makeEnhancedResponse("list"),
    };

    const api = createBunnyApi({ client });

    await expect(
      api.uploadFile({ key: "secure.txt", body: new Blob(["x"]) }),
    ).rejects.toBeInstanceOf(BunnyRequestError);
  });
});
