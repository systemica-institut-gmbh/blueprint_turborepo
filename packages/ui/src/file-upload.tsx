"use client";

import React, { forwardRef, useCallback, useState, useEffect } from "react";
import { Upload, X, File, ImageIcon } from "lucide-react";
import { Button } from "./button";
import { cn } from "./utils";

interface FileUploadProps {
  onFilesChange?: (files: File[]) => void;
  acceptedFileTypes?: string[];
  maxFiles?: number;
  maxFileSize?: number; // in bytes
  multiple?: boolean;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  requiredMessage?: string;
}

interface FileWithPreview extends File {
  preview?: string;
}

const FileUpload = forwardRef<HTMLInputElement, FileUploadProps>(
  (
    {
      onFilesChange,
      acceptedFileTypes = [],
      maxFiles = 10,
      maxFileSize = 10 * 1024 * 1024, // 10MB default
      multiple = true,
      className,
      disabled = false,
      required = false,
      requiredMessage = "required",
    },
    ref
  ) => {
    const [files, setFiles] = useState<FileWithPreview[]>([]);
    const [isDragOver, setIsDragOver] = useState(false);
    const [errors, setErrors] = useState<string[]>([]);

    // Clean up object URLs when files change or component unmounts
    useEffect(() => {
      return () => {
        files.forEach((file) => {
          if (file.preview) {
            URL.revokeObjectURL(file.preview);
          }
        });
      };
    }, [files]);

    const validateFile = useCallback(
      (file: File): string | null => {
        if (maxFileSize && file.size > maxFileSize) {
          return `File "${file.name}" is too large. Maximum size is ${(maxFileSize / 1024 / 1024).toFixed(1)}MB`;
        }

        if (acceptedFileTypes.length > 0) {
          const fileExtension = `.${file.name.split(".").pop()?.toLowerCase()}`;
          const mimeType = file.type.toLowerCase();

          const isAccepted = acceptedFileTypes.some((type) => {
            if (type.startsWith(".")) {
              return fileExtension === type.toLowerCase();
            }
            if (type.includes("/*")) {
              return mimeType.startsWith(type.split("/*")[0]);
            }
            return mimeType === type.toLowerCase();
          });

          if (!isAccepted) {
            return `File "${file.name}" is not an accepted file type. Accepted types: ${acceptedFileTypes.join(", ")}`;
          }
        }

        return null;
      },
      [acceptedFileTypes, maxFileSize]
    );

    const createFilePreview = useCallback((file: File): FileWithPreview => {
      const fileWithPreview = file as FileWithPreview;

      if (file.type.startsWith("image/")) {
        fileWithPreview.preview = URL.createObjectURL(file);
      }

      return fileWithPreview;
    }, []);

    const processFiles = useCallback(
      (newFiles: FileList | File[]) => {
        const fileArray = Array.from(newFiles);
        const validationErrors: string[] = [];
        const validFiles: FileWithPreview[] = [];

        // Check total file count
        const totalFiles = multiple
          ? files.length + fileArray.length
          : fileArray.length;
        if (totalFiles > maxFiles) {
          validationErrors.push(`Maximum ${maxFiles} files allowed`);
          return;
        }

        fileArray.forEach((file) => {
          const error = validateFile(file);
          if (error) {
            validationErrors.push(error);
          } else {
            validFiles.push(createFilePreview(file));
          }
        });

        setErrors(validationErrors);

        if (validFiles.length > 0) {
          const updatedFiles = multiple
            ? [...files, ...validFiles]
            : validFiles;
          setFiles(updatedFiles);
          onFilesChange?.(updatedFiles);
        }
      },
      [
        files,
        multiple,
        maxFiles,
        validateFile,
        createFilePreview,
        onFilesChange,
      ]
    );

    const removeFile = useCallback(
      (index: number) => {
        const updatedFiles = files.filter((_, i) => i !== index);

        // Revoke object URL to prevent memory leaks
        if (files[index].preview) {
          URL.revokeObjectURL(files[index].preview!);
        }

        setFiles(updatedFiles);
        onFilesChange?.(updatedFiles);
      },
      [files, onFilesChange]
    );

    const handleDragOver = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!disabled) {
          setIsDragOver(true);
        }
      },
      [disabled]
    );

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
    }, []);

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragOver(false);

        if (disabled) return;

        const droppedFiles = e.dataTransfer.files;
        if (droppedFiles.length > 0) {
          processFiles(droppedFiles);
        }
      },
      [disabled, processFiles]
    );

    const handleFileInput = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = e.target.files;
        if (selectedFiles && selectedFiles.length > 0) {
          processFiles(selectedFiles);
        }
        // Reset input value to allow selecting the same file again
        e.target.value = "";
      },
      [processFiles]
    );

    const formatFileSize = (bytes: number): string => {
      if (bytes === 0) return "0 Bytes";
      const k = 1024;
      const sizes = ["Bytes", "KB", "MB", "GB"];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return (
        Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
      );
    };

    return (
      <div className={cn("w-full", className)}>
        {/* Drop Zone */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors",
            isDragOver && !disabled
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25",
            disabled && "opacity-50 cursor-not-allowed",
            !disabled && "hover:border-primary/50 cursor-pointer"
          )}
        >
          <input
            ref={ref}
            type="file"
            multiple={multiple}
            accept={acceptedFileTypes.join(",")}
            onChange={handleFileInput}
            disabled={disabled}
            required={required}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
          />

          <div className="flex flex-col items-center gap-4">
            <Upload className="h-10 w-10 text-muted-foreground" />
            <div className="space-y-2">
              <p className="text-lg font-medium">
                {isDragOver ? "Drop files here" : "Drag & drop files here"}
              </p>
              <p className="text-sm text-muted-foreground">
                or click to browse files{required && ` (${requiredMessage})`}
              </p>
              {acceptedFileTypes.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Accepted types: {acceptedFileTypes.join(", ")}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Max file size: {(maxFileSize / 1024 / 1024).toFixed(1)}MB
                {multiple && ` • Max ${maxFiles} files`}
              </p>
            </div>
          </div>
        </div>

        {/* Error Messages */}
        {errors.length > 0 && (
          <div className="mt-4 space-y-1">
            {errors.map((error, index) => (
              <p key={index} className="text-sm text-destructive">
                {error}
              </p>
            ))}
          </div>
        )}

        {/* File List */}
        {files.length > 0 && (
          <div className="mt-4 space-y-3">
            <h4 className="text-sm font-medium">
              Selected Files ({files.length})
            </h4>
            <div className="space-y-2">
              {files.map((file, index) => (
                <div
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-3 p-3 border rounded-lg bg-muted/30"
                >
                  {/* File Preview/Icon */}
                  <div className="flex-shrink-0">
                    {file.preview ? (
                      <img
                        src={file.preview || "/placeholder.svg"}
                        alt={file.name}
                        className="h-12 w-12 object-cover rounded border"
                      />
                    ) : file.type.startsWith("image/") ? (
                      <ImageIcon className="h-12 w-12 text-muted-foreground" />
                    ) : (
                      <File className="h-12 w-12 text-muted-foreground" />
                    )}
                  </div>

                  {/* File Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)} •{" "}
                      {file.type || "Unknown type"}
                    </p>
                  </div>

                  {/* Remove Button */}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(index)}
                    disabled={disabled}
                    className="flex-shrink-0 h-8 w-8 p-0"
                  >
                    <X className="size-4" />
                    <span className="sr-only">Remove file</span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

FileUpload.displayName = "FileUpload";

export { FileUpload };
