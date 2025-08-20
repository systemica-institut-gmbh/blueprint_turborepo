import axios from "axios";

const bunnyStorageZoneName = process.env.BUNNY_STORAGE_ZONE_NAME!;
const bunnyStorageServiceUrl = process.env.BUNNY_STORAGE_SERVICE_URL!;
const bunnyStorageAccessToken = process.env.BUNNY_STORAGE_ACCESS_TOKEN!;

if (!bunnyStorageZoneName || !bunnyStorageAccessToken) {
  throw new Error("Missing BunnyCDN configuration!!");
}

export const bunnyApi = axios.create({
  baseURL: `${bunnyStorageServiceUrl}/${bunnyStorageZoneName}/`,
  headers: {
    AccessKey: bunnyStorageAccessToken,
  },
});
