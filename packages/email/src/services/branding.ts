import type { BrandingData, BrandingOverrides } from "../interfaces";

export async function getBrandingForUser(userId?: string): Promise<BrandingOverrides | null> {
  if (!userId) return null;
  const { EmailBrandingModel } = await import("../models/EmailBranding");
  const doc = await EmailBrandingModel.findOne({ userId }).lean();
  if (!doc) return null;
  const { _id, userId: docUserId, createdAt, updatedAt, __v, ...brandingData } = doc as any;
  return brandingData;
}

export async function upsertBrandingForUser(
  userId: string,
  data: any
): Promise<void> {
  const { EmailBrandingModel } = await import("../models/EmailBranding");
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
  const { EmailBrandingModel } = await import("../models/EmailBranding");
  return EmailBrandingModel.findOne({ userId }).lean();
}

export async function deleteBrandingForUser(userId: string): Promise<void> {
  const { EmailBrandingModel } = await import("../models/EmailBranding");
  await EmailBrandingModel.deleteOne({ userId });
}
