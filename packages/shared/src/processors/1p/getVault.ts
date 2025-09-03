import { OPConnect } from "@1password/connect";

/**
 * Get the vault ID from the vault title
 * @param client - The 1Password Connect client
 * @param vaultTitle - The title of the vault
 * @returns The vault ID
 */
export const getVault = async (
  client: OPConnect,
  vaultTitle: string | "FIRST_VAULT",
): Promise<string> => {
  const vaults = await client.listVaults();
  let vaultId: string | null = null;

  for (const vault of vaults) {
    if (vaultTitle === "FIRST_VAULT" || vault.name === vaultTitle) {
      vaultId = vault.id || null;
      break;
    }
  }

  if (!vaultId) {
    throw new Error(`Vault ${vaultTitle} not found`);
  }

  return vaultId;
};
