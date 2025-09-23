import mongoose from "mongoose";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";

const executeWithTransaction = async <T>(
  operation: (session: any) => Promise<T>,
  existingSession?: any
): Promise<T> => {
  const shouldManageSession = !existingSession;
  const mongoSession = existingSession || await mongoose.startSession();
  
  if (shouldManageSession) {
    mongoSession.startTransaction();
  }

  try {
    const result = await operation(mongoSession);
    
    if (shouldManageSession) {
      await mongoSession.commitTransaction();
    }
    
    return result;
  } catch (error) {
    if (shouldManageSession) {
      await mongoSession.abortTransaction();
    }
    throw error;
  } finally {
    if (shouldManageSession) {
      await mongoSession.endSession();
    }
  }
};


export const getBrandingForUser = async (
  userId?: string
): Promise<any | null> => {
  try {
    if (!userId) {
      return null;
    }

    const { brandingModel } = await import("../models/branding");
    const doc = await brandingModel.findOne({ userId }).lean();

    if (!doc) {
      return undefined;
    }
    return {
      status: 200,
      message: "Branding retrieved successfully",
      branding: doc,
    };
  } catch (error) {
    console.error("Error getting branding for user:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to get branding for user: ${errorMessage}`);
  }
};

export const upsertBrandingForUser = async (
  userId: string,
  data: any,
  session?: any
): Promise<ServiceResponse> => {
  if (!userId || typeof userId !== "string") {
    throw new Error("Valid userId is required");
  }

  if (!data || typeof data !== "object") {
    throw new Error("Valid branding data is required");
  }

  try {
    return await executeWithTransaction(async (mongoSession) => {
      const { brandingModel } = await import("../models/branding");

      await brandingModel.updateOne(
        { userId },
        { $set: data, $setOnInsert: { userId } },
        { upsert: true, session: mongoSession }
      );

      return {
        status: 200,
        message: "Branding updated successfully",
        success: true,
      };
    }, session);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to upsert branding for user: ${errorMessage}`);
  }
};

export const getBrandingDocument = async (
  userId: string
): Promise<ServiceResponse> => {
  if (!userId || typeof userId !== "string") {
    throw new Error("Valid userId is required");
  }

  try {
    const { brandingModel } = await import("../models/branding");
    const doc = await brandingModel.findOne({ userId }).lean();

    if (!doc) {
      return {
        status: 404,
        message: "Branding document not found",
        success: false,
      };
    }

    return {
      status: 200,
      message: "Branding document retrieved successfully",
      success: true,
      branding: doc,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to get branding document: ${errorMessage}`);
  }
};

export const deleteBrandingForUser = async (
  userId: string
): Promise<ServiceResponse> => {
  if (!userId || typeof userId !== "string") {
    throw new Error("Valid userId is required");
  }

  try {
    return await executeWithTransaction(async (mongoSession) => {
      const { brandingModel } = await import("../models/branding");

      const result = await brandingModel.deleteOne({ userId }).session(mongoSession);

      if (result.deletedCount === 0) {
        return {
          status: 404,
          message: "Branding not found for user",
          success: false,
        };
      }

      return {
        status: 200,
        message: "Branding deleted successfully",
        success: true,
      };
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    throw new Error(`Failed to delete branding for user: ${errorMessage}`);
  }
};
