// 1Password Connect Configuration
export {
  initOnePasswordClient,
  getOnePasswordClient,
} from "../../config/1p/1pConfig";

// Vault operations
export { getVault } from "./getVault";

// Item operations - Read
export { getItem } from "./getItem";
export { getItemByTitle } from "./getItemByTitle";

// Item operations - Create, Update, Delete
export { createItem } from "./createItem";
export { updateItem, updateItemById } from "./updateItem";
export { deleteItem, deleteItemById, deleteItemByTitle } from "./deleteItem";

// Item builders and utilities
export {
  createLoginItem,
  createApiCredentialItem,
  createSecureNoteItem,
  createCustomField,
} from "./itemBuilder";

// Re-export types for convenience
export type { OPConnect, FullItem, Vault } from "@1password/connect";
