import { type Credentials, type OAuth2Client } from "google-auth-library";

export const getGoogleUserProfileProcessor = async (
  googleAuthClient: OAuth2Client,
  tokens: Credentials,
) => {
  try {
    googleAuthClient.setCredentials(tokens);

    const res = await googleAuthClient.request({
      url: "https://people.googleapis.com/v1/people/me?personFields=names,emailAddresses,birthdays",
    });

    if (!res.data) throw new Error("Failed to fetch user profile");

    interface GoogleUserProfile {
      names?: { givenName?: string; familyName?: string }[];
      emailAddresses?: { value?: string }[];
      birthdays?: { date?: { year?: number; month?: number; day?: number } }[];
    }

    const data = res.data as GoogleUserProfile;

    const names = data.names?.[0];
    const emails = data.emailAddresses?.[0];
    const birthdays = data.birthdays?.[0]?.date;

    let birthDate: Date | null = null;

    if (birthdays?.year && birthdays?.month && birthdays?.day) {
      birthDate = new Date(birthdays.year, birthdays.month - 1, birthdays.day);
      // month - 1 because JS Date months are 0-indexed
    }

    const userProfile = {
      firstName: names?.givenName || null,
      lastName: names?.familyName || null,
      email: emails?.value || null,
      birthDate: birthDate,
    };

    return userProfile;
  } catch (error) {
    throw error;
  }
};
