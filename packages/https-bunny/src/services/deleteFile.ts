import { getBunnyApi } from "../configs/bunny";
import { getBunnyStorageZone } from "../configs/bunny";

export const deleteFile = async (pathname: string): Promise<void> => {
  if (!pathname) {
    throw new Error("File name is required");
  }
  const api = getBunnyApi();
  const zone = getBunnyStorageZone();
  let apiPath = pathname.trim();
  if (/^https?:\/\//i.test(apiPath)) {
    apiPath = apiPath.replace(/^https?:\/\/[^\/]+\//i, "");
  } else {
    const slashIndex = apiPath.indexOf("/");
    const firstSegment =
      slashIndex === -1 ? apiPath : apiPath.slice(0, slashIndex);
    const looksLikeHost =
      firstSegment.includes(".") || firstSegment.includes(":");
    if (looksLikeHost) {
      apiPath = apiPath.slice(firstSegment.length + 1);
    }
  }
  apiPath = apiPath.replace(/^\/+/, "");
  if (zone) {
    const zoneLower = zone.toLowerCase();
    const pathLower = apiPath.toLowerCase();
    if (pathLower.startsWith(`${zoneLower}/`)) {
      apiPath = apiPath.slice(zone.length + 1);
    }
  }
  const res = await api.delete(apiPath);
  if (res.status !== 200) {
    throw new Error(`Failed to delete file. Status: ${res.status}`);
  }
};
