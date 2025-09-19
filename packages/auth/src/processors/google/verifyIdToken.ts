import { OAuth2Client } from "google-auth-library";

export const verifyGoogleIdTokenProcessor = async (
  googleAuthClient: OAuth2Client,
  token: string,
) => {
  const ticket = await googleAuthClient.verifyIdToken({
    idToken: token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  return ticket.getPayload();
};
