import { OPConnect } from "@1password/connect";

/**
 * Delete an item from 1Password Connect by ID or title
 * @param client - The 1Password Connect client
 * @param vaultId - The vault ID containing the item
 * @param itemQuery - The item ID or title to delete
 * @returns Promise that resolves when the item is deleted
 */
export async function deleteItem(
  client: OPConnect,
  vaultId: string,
  itemQuery: string,
) {
  await client.deleteItem(vaultId, itemQuery);
}

/**
 * Delete an item from 1Password Connect by ID
 * @param client - The 1Password Connect client
 * @param vaultId - The vault ID containing the item
 * @param itemId - The item ID to delete
 * @returns Promise that resolves when the item is deleted
 */
export async function deleteItemById(
  client: OPConnect,
  vaultId: string,
  itemId: string,
) {
  await client.deleteItemById(vaultId, itemId);
}

/**
 * Delete an item from 1Password Connect by title
 * @param client - The 1Password Connect client
 * @param vaultId - The vault ID containing the item
 * @param itemTitle - The item title to delete (must be exact match)
 * @returns Promise that resolves when the item is deleted
 */
export async function deleteItemByTitle(
  client: OPConnect,
  vaultId: string,
  itemTitle: string,
) {
  await client.deleteItemByTitle(vaultId, itemTitle);
}
