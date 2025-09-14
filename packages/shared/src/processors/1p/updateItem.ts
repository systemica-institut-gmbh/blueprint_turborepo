import { OPConnect, FullItem } from "@1password/connect";

/**
 * Update an existing item in 1Password Connect
 * @param client - The 1Password Connect client
 * @param vaultId - The vault ID containing the item
 * @param item - The updated item data (must include the item ID)
 * @returns The updated item
 */
export async function updateItem(
  client: OPConnect,
  vaultId: string,
  item: FullItem,
) {
  const updatedItem = await client.updateItem(vaultId, item);
  return updatedItem;
}

/**
 * Update an existing item by ID in 1Password Connect
 * @param client - The 1Password Connect client
 * @param vaultId - The vault ID containing the item
 * @param itemId - The ID of the item to update
 * @param updates - Partial item data to update (excluding methods and computed properties)
 * @returns The updated item
 */
export async function updateItemById(
  client: OPConnect,
  vaultId: string,
  itemId: string,
  updates: Partial<
    Pick<
      FullItem,
      | "title"
      | "category"
      | "urls"
      | "favorite"
      | "tags"
      | "sections"
      | "fields"
      | "files"
    >
  >,
) {
  // First get the existing item
  const existingItem = await client.getItemById(vaultId, itemId);

  // Create updated item with only the allowed properties
  const updatedItem: FullItem = Object.assign({}, existingItem, updates, {
    id: itemId,
  });

  const result = await client.updateItem(vaultId, updatedItem);
  return result;
}
