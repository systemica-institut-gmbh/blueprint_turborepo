/**
 * Mock Passkey Generator for Testing
 * This generates fake passkey responses that match the format expected by the backend
 * Use this when WebAuthn is not available or for testing purposes
 */

/**
 * Generate a random base64url string
 */
function generateRandomBase64url(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Generate a mock passkey response for signup
 * This mimics the structure returned by navigator.credentials.create()
 */
export function generateMockSignupPasskey(_email: string, challenge: string): any {
  // Generate a unique credential ID
  const credentialId = generateRandomBase64url(22);

  // Mock client data JSON (base64url encoded)
  const clientData = {
    type: "webauthn.create",
    challenge: challenge,
    origin: typeof window !== 'undefined' ? window.location.origin : "http://localhost:4000",
    crossOrigin: false
  };
  const clientDataJSON = btoa(JSON.stringify(clientData)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");

  // Mock attestation object (this is a simplified version)
  const attestationObject = generateRandomBase64url(200);

  return {
    id: credentialId,
    rawId: credentialId,
    type: "public-key",
    response: {
      clientDataJSON: clientDataJSON,
      attestationObject: attestationObject,
      transports: ["hybrid", "internal"]
    },
    authenticatorAttachment: "platform",
    clientExtensionResults: {
      credProps: {
        rk: true
      }
    }
  };
}

/**
 * Generate a mock passkey response for signin
 * This mimics the structure returned by navigator.credentials.get()
 */
export function generateMockSigninPasskey(challenge: string, userHandle?: string): any {
  // Use stored credential ID or generate a new one
  const credentialId = generateRandomBase64url(22);

  // Mock client data JSON (base64url encoded)
  const clientData = {
    type: "webauthn.get",
    challenge: challenge,
    origin: typeof window !== 'undefined' ? window.location.origin : "http://localhost:4000",
    crossOrigin: false
  };
  const clientDataJSON = btoa(JSON.stringify(clientData)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");

  // Mock authenticator data
  const authenticatorData = generateRandomBase64url(37);

  // Mock signature
  const signature = generateRandomBase64url(88);

  return {
    id: credentialId,
    rawId: credentialId,
    type: "public-key",
    response: {
      clientDataJSON: clientDataJSON,
      authenticatorData: authenticatorData,
      signature: signature,
      userHandle: userHandle || generateRandomBase64url(32)
    },
    authenticatorAttachment: "platform",
    clientExtensionResults: {}
  };
}

/**
 * Check if mock mode should be enabled
 * This checks for an environment variable or falls back to checking WebAuthn availability
 */
export function shouldUseMockPasskey(): boolean {
  // Check if explicitly set via environment variable
  if (typeof window !== 'undefined') {
    const useMock = (window as any).NEXT_PUBLIC_USE_MOCK_PASSKEY;
    if (useMock === 'true' || useMock === true) {
      return true;
    }
    if (useMock === 'false' || useMock === false) {
      return false;
    }
  }

  // Default: use mock if WebAuthn is not available
  return !(
    typeof window !== "undefined" &&
    window.PublicKeyCredential !== undefined &&
    typeof window.PublicKeyCredential === "function"
  );
}
