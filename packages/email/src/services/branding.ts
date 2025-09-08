import { EmailBrandingModel } from "../models/EmailBranding";
import type { BrandingData, BrandingOverrides } from "../interfaces";

export async function getBrandingForUser(userId?: string): Promise<BrandingOverrides> {
  if (!userId) return null;
  const doc = await EmailBrandingModel.findOne({ userId }).lean();
  if (!doc) return null;

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { _id, userId: docUserId, createdAt, updatedAt, __v, ...brandingData } = doc;
  return brandingData;
}

export async function upsertBrandingForUser(
  userId: string,
  data: BrandingData
): Promise<void> {
  await EmailBrandingModel.updateOne(
    { userId },
    {
      $set: data,
      $setOnInsert: { userId },
    },
    { upsert: true }
  );
}

export async function getBrandingDocument(userId: string) {
  return EmailBrandingModel.findOne({ userId }).lean();
}

export async function deleteBrandingForUser(userId: string): Promise<void> {
  await EmailBrandingModel.deleteOne({ userId });
}
