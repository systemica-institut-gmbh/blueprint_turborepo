/**
 * 1Password Connect SDK Usage Examples
 *
 * This file demonstrates how to use the 1Password Connect processors
 * with practical examples for common operations.
 *
 * Prerequisites:
 * - 1Password Connect server running
 * - Environment variables set:
 *   - ONE_PASSWORD_CONNECT_HOST: URL of your Connect server
 *   - ONE_PASSWORD_CONNECT_TOKEN: Access token for Connect
 */

import {
  initOnePasswordClient,
  getVault,
  getItem,
  getItemByTitle,
  createItem,
  updateItemById,
  deleteItem,
  createLoginItem,
  createApiCredentialItem,
  createSecureNoteItem,
  type OPConnect,
  type FullItem,
} from "./index";

/**
 * Example: Initialize 1Password Connect client
 */
export async function exampleInitializeClient(): Promise<OPConnect> {
  try {
    const client = await initOnePasswordClient();
    console.log("✅ 1Password Connect client initialized successfully");
    return client;
  } catch (error) {
    console.error("❌ Failed to initialize 1Password Connect client:", error);
    throw error;
  }
}

/**
 * Example: Get vault by name
 */
export async function exampleGetVault(
  client: OPConnect,
  vaultName: string,
): Promise<string> {
  try {
    const vaultId = await getVault(client, vaultName);
    console.log(`✅ Found vault "${vaultName}" with ID: ${vaultId}`);
    return vaultId;
  } catch (error) {
    console.error(`❌ Failed to get vault "${vaultName}":`, error);
    throw error;
  }
}

/**
 * Example: Create a new login item
 */
export async function exampleCreateLoginItem(
  client: OPConnect,
  vaultId: string,
  title: string,
  username: string,
  password: string,
  url?: string,
): Promise<FullItem> {
  try {
    // Create the login item structure
    const loginItem = createLoginItem(title, username, password, url);

    // Create the item in 1Password
    const createdItem = await createItem(
      client,
      vaultId,
      loginItem as FullItem,
    );
    console.log(`✅ Created login item "${title}" with ID: ${createdItem.id}`);
    return createdItem;
  } catch (error) {
    console.error(`❌ Failed to create login item "${title}":`, error);
    throw error;
  }
}

/**
 * Example: Create a new API credential item
 */
export async function exampleCreateApiCredential(
  client: OPConnect,
  vaultId: string,
  title: string,
  apiToken: string,
  notes?: string,
): Promise<FullItem> {
  try {
    // Create the API credential item structure
    const apiItem = createApiCredentialItem(title, apiToken, notes);

    // Create the item in 1Password
    const createdItem = await createItem(client, vaultId, apiItem as FullItem);
    console.log(
      `✅ Created API credential "${title}" with ID: ${createdItem.id}`,
    );
    return createdItem;
  } catch (error) {
    console.error(`❌ Failed to create API credential "${title}":`, error);
    throw error;
  }
}

/**
 * Example: Create a secure note
 */
export async function exampleCreateSecureNote(
  client: OPConnect,
  vaultId: string,
  title: string,
  noteContent: string,
): Promise<FullItem> {
  try {
    // Create the secure note item structure
    const noteItem = createSecureNoteItem(title, noteContent);

    // Create the item in 1Password
    const createdItem = await createItem(client, vaultId, noteItem as FullItem);
    console.log(`✅ Created secure note "${title}" with ID: ${createdItem.id}`);
    return createdItem;
  } catch (error) {
    console.error(`❌ Failed to create secure note "${title}":`, error);
    throw error;
  }
}

/**
 * Example: Get an item by title
 */
export async function exampleGetItemByTitle(
  client: OPConnect,
  vaultId: string,
  itemTitle: string,
): Promise<FullItem> {
  try {
    const item = await getItemByTitle(client, vaultId, itemTitle);
    console.log(`✅ Found item "${itemTitle}" with ID: ${item.id}`);
    return item;
  } catch (error) {
    console.error(`❌ Failed to get item "${itemTitle}":`, error);
    throw error;
  }
}

/**
 * Example: Update an item's title
 */
export async function exampleUpdateItemTitle(
  client: OPConnect,
  vaultId: string,
  itemTitle: string,
  newTitle: string,
): Promise<FullItem> {
  try {
    // First get the existing item to get its ID
    const existingItem = await getItemByTitle(client, vaultId, itemTitle);

    if (!existingItem.id) {
      throw new Error("Item ID not found");
    }

    // Update the title using updateItemById
    const result = await updateItemById(client, vaultId, existingItem.id, {
      title: newTitle,
    });
    console.log(`✅ Updated item title from "${itemTitle}" to "${newTitle}"`);
    return result;
  } catch (error) {
    console.error(`❌ Failed to update item "${itemTitle}":`, error);
    throw error;
  }
}

/**
 * Example: Delete an item by title
 */
export async function exampleDeleteItem(
  client: OPConnect,
  vaultId: string,
  itemTitle: string,
): Promise<void> {
  try {
    await deleteItem(client, vaultId, itemTitle);
    console.log(`✅ Deleted item "${itemTitle}"`);
  } catch (error) {
    console.error(`❌ Failed to delete item "${itemTitle}":`, error);
    throw error;
  }
}

/**
 * Complete example workflow
 */
export async function exampleWorkflow(): Promise<void> {
  try {
    // Initialize client
    const client = await exampleInitializeClient();

    // Get the first vault (or specify a vault name)
    const vaultId = await exampleGetVault(client, "FIRST_VAULT");

    // Create different types of items
    await exampleCreateLoginItem(
      client,
      vaultId,
      "Example Website",
      "john.doe@example.com",
      "SecurePassword123!",
      "https://example.com",
    );

    await exampleCreateApiCredential(
      client,
      vaultId,
      "GitHub API Token",
      "ghp_1234567890abcdef",
      "Personal access token for GitHub API",
    );

    await exampleCreateSecureNote(
      client,
      vaultId,
      "Important Notes",
      "This is a secure note with sensitive information.",
    );

    // Retrieve and display an item
    const loginItem = await exampleGetItemByTitle(
      client,
      vaultId,
      "Example Website",
    );
    console.log("Retrieved login item:", JSON.stringify(loginItem, null, 2));

    console.log("✅ Example workflow completed successfully!");
  } catch (error) {
    console.error("❌ Example workflow failed:", error);
  }
}
