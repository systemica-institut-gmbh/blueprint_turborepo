import fs from "fs/promises";
import { z } from "zod";
import { Schema, Types, type FilterQuery } from "mongoose";

import type { Context } from "hono";
import type { Role } from "@repo/auth/models/role";
import type {
  ValidatedGetAllUsersSchema,
  ValidatedHandleUserAccountLockSchema,
  ValidatedHandleUserSendEmailSchema,
  ValidatedUserIdSchema,
  updateUserSchema,
} from "../schemas/user";

import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
import { generateJobId } from "@repo/shared/utils/worker/generateJobId";

import { uploadFileProcessor } from "@repo/files/processors/uploadFileProcessor";
import { deleteFileProcessor } from "@repo/files/processors/deleteFileProcessor";
import { workerNames } from "@repo/shared/constants/workerNames";

import { User } from "../models/user";
import { UserDetails } from "../models/userDetails";
import { File as FileModel, FileProvider } from "@repo/files/models/file";

const { email: emailQueue } = workerNames;

/**
 * Retrieves a paginated list of users.
 *
 * @async
 * @param {number} page - The page number to retrieve.
 * @param {number} limit - The number of items per page.
 * @returns {Promise<Object>} The result of the retrieval operation, including
 * the list of users, current page, total pages, and total number of users.
 */

export const getAllUsersService = async (
  payload: ValidatedGetAllUsersSchema
): Promise<ServiceResponse> => {
  try {
    const { search, isArchived, dueInvoices } = payload.filter;
    const filterQuery: FilterQuery<User> = {};

    if (search) {
      filterQuery.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (isArchived && isArchived.length > 0) {
      filterQuery.isArchived = { $in: isArchived };
    }

    // Fetch users with pagination
    const users = await User.find(filterQuery)
      .populate([
        ...(dueInvoices
          ? [
              { path: "dueInvoicesNumber" },
              {
                path: "dueInvoices",
                select: "invoiceId total paid status note issuedAt dueAt",
              },
              { path: "role", select: "roleName roleType" },
            ]
          : []),
      ])
      .skip((payload.page - 1) * payload.limit)
      .limit(payload.limit);

    return {
      status: 200,
      message: "All users retrieved successfully",
      users,
      meta: {
        pagination: {
          limit: payload.limit,
          page: payload.page,
        },
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves a user by their ID.
 * @param {string} id - The ID of the user to retrieve.
 * @returns {Promise<ServiceResponse>} An object containing the status, message, and the user data if successful, or an error message if not.
 */
export const getByIdService = async (
  payload: ValidatedUserIdSchema
): Promise<ServiceResponse> => {
  try {
    const user = await User.findById(payload.id).populate([
      { path: "userDetail", populate: { path: "avatar" } },
      { path: "role", select: "roleName roleType" },
    ]);

    if (!user) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    return {
      status: 200,
      message: "User retrieved successfully",
      user,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Updates user details.
 * @param {UpdateUser} body - The request body containing user details to update.
 * @returns {Promise<ServiceResponse>} The result of the update operation.
 */
export const updateUserDetailsServices = async (
  payload: z.infer<typeof updateUserSchema>,
  c: Context
): Promise<ServiceResponse> => {
  try {
    const decodedUser = c.get("user");

    let asset;

    if (payload.avatar) {
      const { path: localFilePath, filename } = payload.avatar;
      const bunnyFilename = "users/avatar/" + filename;

      const path = await uploadFileProcessor(localFilePath, bunnyFilename);

      await fs.stat(localFilePath);

      asset = await FileModel.create({
        uploader: decodedUser?.userId,
        provider: FileProvider.BUNNY,
        type: "avatar",
        mimetype: payload.avatar.mimetype,
        size: payload.avatar.size,
        path,
        filename: filename.replace(/.\w+$/gi, ""), // remove the extension from the filename
      });
    }

    // Find the user by ID and check if the user is not deleted
    const user = await User.findById(
      new Schema.Types.ObjectId(decodedUser?.userId)
    ).populate<{
      role: Role;
    }>({ path: "role" });

    // Prevent removing existing data by filling in undefined fields from the current user
    const userData: Partial<User> = {
      firstName: payload.firstName,
      lastName: payload.lastName,
    };
    for (const key in userData) {
      if (userData[key as keyof typeof userData]) {
        userData[key as keyof User] = userData[
          key as keyof typeof userData
        ] as never;
      }
    }
    // Prevent removing existing data by filling in undefined fields from the current userDetails
    const userDetailsData: Partial<UserDetails> = {
      title: payload.title,
      contactNumber: payload.contactNumber,
      website: payload.website,
      address: payload.address,
      dob: payload.dob ? new Date(payload.dob) : undefined,
    };
    for (const key in userDetailsData) {
      if (userDetailsData[key as keyof typeof userDetailsData]) {
        userDetailsData[key as keyof UserDetails] = userDetailsData[
          key as keyof typeof userDetailsData
        ] as never;
      }
    }

    // If the asset is created, add the asset ID to the userDetailsData
    if (asset) userDetailsData.avatar = asset?._id as unknown as Types.ObjectId;

    // Update the user's details in the User model
    const updatedUser = await User.findByIdAndUpdate(user?._id, userData, {
      new: true,
    });

    // Remove previously uploaded avatar
    const userDetails = await UserDetails.findOne({
      user: user?._id,
    }).populate<{ avatar: FileModel }>({ path: "avatar" });
    if (payload.avatar && userDetails?.avatar) {
      await deleteFileProcessor(userDetails.avatar?.path);
      await FileModel.findByIdAndDelete(userDetails.avatar?._id);
    }

    // Update the user's details in the UserDetails model
    const updatedUserDetails = await UserDetails.findOneAndUpdate(
      { user: user?._id },
      userDetailsData,
      { new: true, upsert: true }
    ).populate<{ avatar: FileModel }>({ path: "avatar" });

    // Return a response with the merged data of user and user details, with type assertion
    return {
      status: 200,
      message: "User details updated successfully",
      user: {
        ...updatedUserDetails?.toObject(),
        ...updatedUser?.toObject(),
      },
    };
  } catch (error) {
    console.log(error?.toString(), error);

    throw error;
  } finally {
    if (payload.avatar) await fs.unlink(payload.avatar.path);
  }
};

export const handleUserAccountLockService = async (
  payload: ValidatedHandleUserAccountLockSchema,
  c: Context
): Promise<ServiceResponse> => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: payload.userId },
      {
        $set: {
          lock: {
            status: payload.lock,
            reason: payload.lock ? payload.reason : undefined,
          },
        },
      },
      { new: true }
    );

    // if (payload.lock) {
    //   const queue = bullMQ.getQueue(emailQueue.name);
    //   await queue.add(
    //     emailQueue.jobs.sendAccountLockEmail,
    //     {
    //       email: user?.email,
    //       reason: payload.reason,
    //     },
    //     {
    //       jobId: generateJobId(
    //         emailQueue.name,
    //         emailQueue.jobs.sendAccountLockEmail
    //       ),
    //       ...bullMQ.defaultOptions,
    //     }
    //   );
    // }

    if (!user) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    return {
      status: 200,
      message: `User account ${payload.lock ? "locked" : "unlocked"} successfully`,
      user,
    };
  } catch (error) {
    throw error;
  }
};

export const handleUserSendEmailService = async (
  payload: ValidatedHandleUserSendEmailSchema,
  c: Context
): Promise<ServiceResponse> => {
  try {
    const user = await User.findById(payload.userId);
    if (!user) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    // const queue = bullMQ.getQueue(emailQueue.name);
    // await queue.add(
    //   emailQueue.jobs.sendEmail,
    //   {
    //     email: user?.email,
    //     subject: payload.subject,
    //     body: payload.body,
    //     attachments: payload.attachments,
    //   },
    //   {
    //     jobId: generateJobId(emailQueue.name, emailQueue.jobs.sendEmail),
    //     ...bullMQ.defaultOptions,
    //   }
    // );

    return {
      status: 200,
      message: "Email sent successfully",
    };
  } catch (error) {
    throw error;
  }
};

export const handleUserSoftDeleteService = async (
  payload: ValidatedUserIdSchema,
  c: Context
): Promise<ServiceResponse> => {
  try {
    const decodedUser = c.get("user");
    const user = await User.findById(payload.id).populate<{
      role: { roleType: number };
    }>([{ path: "role", select: "roleType" }]);

    // if (
    //   user?.role.roleType !== decodedUser?.userRole &&
    //   user?.role?.roleType !== 1 &&
    //   user?.role?.roleType !== 2
    // ) {
    //   return {
    //     status: 400,
    //     message: themeMessages.Forbidden,
    //   };
    // }

    // if (user?.isArchived) await user?.restore();
    // else await user?.softDelete();

    return {
      status: 204,
      message: "User soft deleted successfully",
    };
  } catch (error) {
    throw error;
  }
};
