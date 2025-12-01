type SoftDeletable = {
  softDelete: (options?: unknown) => Promise<void>;
  restore: (options?: unknown) => Promise<void>;
};

export function isSoftDeletable(doc: unknown): doc is SoftDeletable {
  return (
    !!doc &&
    typeof (doc as SoftDeletable).softDelete === "function" &&
    typeof (doc as SoftDeletable).restore === "function"
  );
}
