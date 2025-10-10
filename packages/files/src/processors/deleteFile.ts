import {
  createBunnyApi,
  type BunnyApi,
  type DeleteFileInput,
} from "@repo/https-bunny";
import type { FilterQuery } from "mongoose";
import { File as FileModel } from "../models/file";
import type { File as FileDoc } from "../models/file";
import {
  buildCdnCandidates,
  normalizeStorageKey,
  stripUrlSearchAndHash,
  stripLeadingSlashes,
} from "../utils/storage";

export interface DeleteFileOptions {
  bunnyApi?: BunnyApi;
  deleteObject?: (input: DeleteFileInput) => Promise<unknown>;
}

/**
 * Deletes a file from BunnyCDN storage.
 *
 * @param {string} pathname - The name of the file to be deleted.
 *
 * @throws Will throw an error if the pathname is not provided.
 * @throws Will log and rethrow an error if the deletion fails for any reason.
 *
 * Logs a success message if the file is successfully deleted.
 * Logs an error message if the file cannot be deleted.
 */

export const deleteFile = async (
  pathname: string,
  options: DeleteFileOptions = {},
) => {
  const rawPath = pathname?.trim();
  const sanitizedPath = stripUrlSearchAndHash(rawPath ?? "");
  if (!sanitizedPath) {
    throw new Error("File name is required");
  }

  const bunny = options.bunnyApi ?? createBunnyApi();
  const deleteObject =
    options.deleteObject ??
    ((input: DeleteFileInput) => bunny.deleteFile(input));

  const normalizedKey = normalizeStorageKey(sanitizedPath);

  await deleteObject({ key: normalizedKey });
  await removeFileRecord({
    originalPath: rawPath ?? sanitizedPath,
    sanitizedOriginalPath: sanitizedPath,
    normalizedKey,
  });
};

interface RemoveFileRecordInput {
  originalPath: string;
  sanitizedOriginalPath: string;
  normalizedKey: string;
}

async function removeFileRecord({
  originalPath,
  sanitizedOriginalPath,
  normalizedKey,
}: RemoveFileRecordInput): Promise<void> {
  const filter = buildDeletionFilter(
    originalPath,
    sanitizedOriginalPath,
    normalizedKey,
  );
  if (!filter.$or || filter.$or.length === 0) {
    return;
  }
  await FileModel.deleteOne(filter).exec();
}

function buildDeletionFilter(
  originalPath: string,
  sanitizedOriginalPath: string,
  normalizedKey: string,
): FilterQuery<FileDoc> {
  const orClauses: FilterQuery<FileDoc>[] = [];

  const sanitizedOriginal = stripUrlSearchAndHash(originalPath);
  const normalizedOriginal = stripLeadingSlashes(sanitizedOriginalPath);

  orClauses.push({ path: normalizedKey });

  if (normalizedOriginal && normalizedOriginal !== normalizedKey) {
    orClauses.push({ path: normalizedOriginal });
  }

  if (sanitizedOriginal && sanitizedOriginal !== normalizedKey) {
    orClauses.push({ path: sanitizedOriginal });
  }

  if (originalPath && originalPath !== sanitizedOriginal) {
    orClauses.push({ path: originalPath });
  }

  if (originalPath) {
    orClauses.push({ cdnUrl: sanitizedOriginal || originalPath });
    if (sanitizedOriginal && sanitizedOriginal !== originalPath) {
      orClauses.push({ cdnUrl: originalPath });
    }
  }

  for (const candidate of buildCdnCandidates(
    normalizedKey,
    sanitizedOriginal,
  )) {
    orClauses.push({ cdnUrl: candidate });
  }

  return { $or: dedupeClauses(orClauses) };
}

function dedupeClauses(
  clauses: FilterQuery<FileDoc>[],
): FilterQuery<FileDoc>[] {
  const seen = new Set<string>();
  const deduped: FilterQuery<FileDoc>[] = [];
  for (const clause of clauses) {
    const key = JSON.stringify(clause);
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(clause);
  }
  return deduped;
}
