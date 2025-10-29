export async function getGoogleUserProfileProcessor(
  _client: unknown,
  _tokens: unknown,
) {
  return {
    email: "",
    firstName: "",
    lastName: "",
    birthDate: new Date().toISOString(),
  };
}
