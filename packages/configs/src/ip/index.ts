import { OnePasswordConnect, OPConnect } from "@1password/connect";

let client: OPConnect | undefined;

/**
 * Initialize the 1Password Connect client
 * @returns The 1Password Connect client
 */
export const initOnePasswordClient = async (): Promise<OPConnect> => {
  if (client) return client;

  const serverUrl = process.env.ONE_PASSWORD_CONNECT_HOST;
  const accessToken = process.env.ONE_PASSWORD_CONNECT_TOKEN;

  if (!serverUrl) {
    throw new Error("ONE_PASSWORD_CONNECT_HOST is not set");
  }

  if (!accessToken) {
    throw new Error("ONE_PASSWORD_CONNECT_TOKEN is not set");
  }

  client = OnePasswordConnect({
    serverURL: serverUrl,
    token: accessToken,
    keepAlive: true,
  });

  return client;
};

/**
 * Get the initialized 1Password Connect client
 * @returns The 1Password Connect client
 */
export const getOnePasswordClient = (): OPConnect => {
  if (!client) {
    throw new Error(
      "1Password Connect client not initialized. Call initOnePasswordClient() first.",
    );
  }
  return client;
};
