export async function verifyGoogleIdTokenProcessor(
  _client: unknown,
  _idToken: string,
) {
  return { sub: "", email: "" };
}
