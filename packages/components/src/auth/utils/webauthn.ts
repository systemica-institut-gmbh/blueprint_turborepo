/**
 * WebAuthn utility functions for passkey authentication
 */

import {
  generateMockSignupPasskey,
  generateMockSigninPasskey,
  shouldUseMockPasskey
} from './mockPasskey';

/**
 * Check if WebAuthn is available in the current browser
 */
export function isWebAuthnAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    window.PublicKeyCredential !== undefined &&
    typeof window.PublicKeyCredential === "function"
  );
}

/**
 * Check if we should use mock passkey mode
 */
export function isMockMode(): boolean {
  return shouldUseMockPasskey();
}

/**
 * Check if platform authenticator (biometrics) is available
 */
export async function isPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isWebAuthnAvailable()) return false;

  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch (error) {
    console.error("Error checking platform authenticator:", error);
    return false;
  }
}

/**
 * Convert base64url string to Uint8Array
 */
function base64urlToUint8Array(base64url: string): Uint8Array {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Convert Uint8Array to base64url string
 */
function uint8ArrayToBase64url(buffer: Uint8Array): string {
  const binary = String.fromCharCode(...Array.from(buffer));
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

/**
 * Convert ArrayBuffer to base64url string
 */
function arrayBufferToBase64url(buffer: ArrayBuffer): string {
  return uint8ArrayToBase64url(new Uint8Array(buffer));
}

/**
 * Prepare credential creation options from server response
 */
export function prepareCreationOptions(
  options: any
): PublicKeyCredentialCreationOptions {
  return {
    ...options,
    challenge: base64urlToUint8Array(options.challenge),
    user: {
      ...options.user,
      id: base64urlToUint8Array(options.user.id),
    },
    excludeCredentials: options.excludeCredentials?.map((cred: any) => ({
      ...cred,
      id: base64urlToUint8Array(cred.id),
    })),
  };
}

/**
 * Prepare credential request options from server response
 */
export function prepareRequestOptions(
  options: any
): PublicKeyCredentialRequestOptions {
  return {
    ...options,
    challenge: base64urlToUint8Array(options.challenge),
    allowCredentials: options.allowCredentials?.map((cred: any) => ({
      ...cred,
      id: base64urlToUint8Array(cred.id),
    })),
  };
}

/**
 * Create a new passkey credential
 */
export async function createPasskey(
  options: PublicKeyCredentialCreationOptions,
  email?: string
): Promise<any> {
  // Use mock mode if WebAuthn is not available or explicitly enabled
  if (isMockMode()) {
    console.log("Using mock passkey for signup");

    // Extract challenge from options
    const challenge = uint8ArrayToBase64url(options.challenge as Uint8Array);

    // Generate mock passkey response
    return generateMockSignupPasskey(email || '', challenge);
  }

  if (!isWebAuthnAvailable()) {
    throw new Error("WebAuthn ist in diesem Browser nicht verfügbar");
  }

  try {
    const credential = (await navigator.credentials.create({
      publicKey: options,
    })) as PublicKeyCredential | null;

    if (!credential) {
      throw new Error("Passkey-Erstellung wurde abgebrochen");
    }

    return convertCredentialToJSON(credential);
  } catch (error: any) {
    console.error("Passkey creation error:", error);

    if (error.name === "NotAllowedError") {
      throw new Error("Passkey-Erstellung wurde abgebrochen oder verweigert");
    } else if (error.name === "InvalidStateError") {
      throw new Error("Ein Passkey für dieses Konto existiert bereits");
    }

    throw new Error("Fehler beim Erstellen des Passkeys");
  }
}

/**
 * Get/authenticate with an existing passkey
 */
export async function getPasskey(
  options: PublicKeyCredentialRequestOptions
): Promise<any> {
  // Use mock mode if WebAuthn is not available or explicitly enabled
  if (isMockMode()) {
    console.log("Using mock passkey for signin");

    // Extract challenge from options
    const challenge = uint8ArrayToBase64url(options.challenge as Uint8Array);

    // Generate mock passkey response
    return generateMockSigninPasskey(challenge);
  }

  if (!isWebAuthnAvailable()) {
    throw new Error("WebAuthn ist in diesem Browser nicht verfügbar");
  }

  try {
    const credential = (await navigator.credentials.get({
      publicKey: options,
    })) as PublicKeyCredential | null;

    if (!credential) {
      throw new Error("Passkey-Authentifizierung wurde abgebrochen");
    }

    return convertCredentialToJSON(credential);
  } catch (error: any) {
    console.error("Passkey authentication error:", error);

    if (error.name === "NotAllowedError") {
      throw new Error("Passkey-Authentifizierung wurde abgebrochen oder verweigert");
    }

    throw new Error("Fehler bei der Passkey-Authentifizierung");
  }
}

/**
 * Convert PublicKeyCredential to JSON format for server
 */
export function convertCredentialToJSON(credential: PublicKeyCredential): any {
  const response = credential.response as AuthenticatorAttestationResponse | AuthenticatorAssertionResponse;

  const json: any = {
    id: credential.id,
    rawId: arrayBufferToBase64url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: arrayBufferToBase64url(response.clientDataJSON),
    },
  };

  // Handle registration response
  if ("attestationObject" in response) {
    json.response.attestationObject = arrayBufferToBase64url(
      response.attestationObject
    );
    json.response.transports = (response as any).getTransports?.() || [];
  }

  // Handle authentication response
  if ("authenticatorData" in response) {
    json.response.authenticatorData = arrayBufferToBase64url(
      response.authenticatorData
    );
    json.response.signature = arrayBufferToBase64url(response.signature);
    if (response.userHandle) {
      json.response.userHandle = arrayBufferToBase64url(response.userHandle);
    }
  }

  // Add authenticator attachment if available
  if ((credential as any).authenticatorAttachment) {
    json.authenticatorAttachment = (credential as any).authenticatorAttachment;
  }

  // Add client extension results
  const extensions = credential.getClientExtensionResults();
  if (Object.keys(extensions).length > 0) {
    json.clientExtensionResults = extensions;
  }

  return json;
}
