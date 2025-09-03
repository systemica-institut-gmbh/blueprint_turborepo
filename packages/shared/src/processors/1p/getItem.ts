import { OPConnect } from "@1password/connect";

export async function getItem(
  client: OPConnect,
  vaultId: string,
  itemId: string,
) {
  const item = await client.getItemById(vaultId, itemId);
  return item;
}
