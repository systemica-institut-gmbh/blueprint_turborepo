export const formatEmailWithAlias = (
  alias?: string,
  address?: string,
): string | undefined => {
  if (alias && address) return `"${alias}" <${address}>`;
  if (address) return address;
  if (alias) return alias;
  return undefined;
};
