import { OPConnect, FullItem } from "@1password/connect";

/**
 * Create a new item in 1Password Connect
 * @param client - The 1Password Connect client
 * @param vaultId - The vault ID where the item will be created
 * @param item - The item data to create
 * @returns The created item
 */
export async function createItem(
  client: OPConnect,
  vaultId: string,
  item: FullItem,
) {
  const createdItem = await client.createItem(vaultId, item);
  return createdItem;
}
