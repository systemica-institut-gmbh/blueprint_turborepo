import { OPConnect } from "@1password/connect";

export async function getItemByTitle(
  client: OPConnect,
  vaultId: string,
  title: string,
) {
  const item = await client.getItemByTitle(vaultId, title);
  return item;
}
