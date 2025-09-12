import path from "path";

/**
 * Validates and resolves file paths with strict security policy
 * - Rejects absolute paths and paths containing '..' (parent directory traversal)
 * - Ensures all paths resolve within the allowed root directory
 * - Normalizes path separators
 *
 * @param filePath - The file path to validate
 * @param rootDir - The allowed root directory
 * @returns The resolved, validated path
 * @throws Error if path is invalid or outside root directory
 */
export const validateAndResolvePath = (filePath: string, rootDir: string): string => {
  // Reject absolute paths
  if (path.isAbsolute(filePath)) {
    throw new Error(`Absolute paths are not allowed: ${filePath}`);
  }

  // Reject paths containing parent directory traversal
  if (filePath.includes("..")) {
    throw new Error(`Parent directory traversal not allowed: ${filePath}`);
  }

  // Normalize the path and resolve it against the root directory
  const normalizedPath = path.normalize(filePath);
  const resolvedPath = path.resolve(rootDir, normalizedPath);

  // Ensure the resolved path is within the root directory
  if (!resolvedPath.startsWith(path.resolve(rootDir))) {
    throw new Error(`Path outside allowed directory: ${filePath}`);
  }

  return resolvedPath;
};

/**
 * Validates template contentFileName to prevent path traversal attacks
 * @param contentFileName - The template content file name to validate
 * @throws Error if contentFileName is invalid
 */
export const validateTemplateContentFileName = (contentFileName: any): void => {
  // Validate template contentFileName to prevent path traversal (before other validations)
  if (
    !contentFileName ||
    typeof contentFileName !== "string"
  ) {
    throw new Error("Invalid template contentFileName");
  }

  // Validate that contentFileName contains only safe characters (alphanumeric, hyphens, underscores)
  if (!/^[a-zA-Z0-9_-]+$/.test(contentFileName)) {
    throw new Error(
      `Invalid template contentFileName: ${contentFileName}. Only alphanumeric characters, hyphens, and underscores are allowed.`
    );
  }
};
