import mongoose from "mongoose";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
import type { BrandingData, BrandingOverrides } from "../interfaces";

export const getBrandingForUser = async (
  userId?: string
): Promise<any | null> => {
  try {
    if (!userId) {
      return null;
    }

    const { EmailBrandingModel } = await import("../models/emailBranding");
    const doc = await EmailBrandingModel.findOne({ userId }).lean();

    if (!doc) {
      return undefined;
    }
    return {
      status: 200,
      message: "Branding retrieved successfully",
      branding:doc};
  } catch (error) {
    console.error("Error getting branding for user:", error);
    return null;
  }
};

export const upsertBrandingForUser = async (
  userId: string,
  data: any,
  session?: any
): Promise<ServiceResponse> => {
  const shouldManageSession = !session;
  const mongoSession = session || await mongoose.startSession();
  
  if (shouldManageSession) {
    mongoSession.startTransaction();
  }

  try {
    const { EmailBrandingModel } = await import("../models/emailBranding");

    await EmailBrandingModel.updateOne(
      { userId },
      {
        $set: data,
        $setOnInsert: { userId },
      },
      { upsert: true, session: mongoSession }
    );

    if (shouldManageSession) {
      await mongoSession.commitTransaction();
    }

    return {
      status: 200,
      message: "Branding updated successfully",
      success: true,
    };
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

export const getBrandingDocument = async (
  userId: string
): Promise<ServiceResponse> => {
  try {
    const { EmailBrandingModel } = await import("../models/emailBranding");
    const doc = await EmailBrandingModel.findOne({ userId }).lean();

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
    throw error;
  }
};

export const deleteBrandingForUser = async (
  userId: string
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();

  try {
    const { EmailBrandingModel } = await import("../models/emailBranding");

    const result = await EmailBrandingModel.deleteOne({ userId }).session(mongoSession);

    if (result.deletedCount === 0) {
      return {
        status: 404,
        message: "Branding not found for user",
        success: false,
      };
    }

    await mongoSession.commitTransaction();

    return {
      status: 200,
      message: "Branding deleted successfully",
      success: true,
    };
  } catch (error) {
    await mongoSession.abortTransaction();
    throw error;
  } finally {
    await mongoSession.endSession();
  }
};