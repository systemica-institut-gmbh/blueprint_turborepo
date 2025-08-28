import mongoose, { Types, type FilterQuery } from "mongoose";

import type { Role } from "@repo/auth/models/role";
import type {
  GetAllUsersPayload,
  HandleUserAccountLockPayload,
  HandleUserSendEmailPayload,
  UpdateUserPayload,
  UserIdPayload,
} from "../schemas/user";

import { v4 as uuidv4 } from "uuid";

import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
// import { generateJobId } from "@repo/shared/utils/worker/generateJobId";

import { uploadFileBufferProcessor } from "@repo/file-storage/processors/uploadFileProcessor";
import { deleteFileProcessor } from "@repo/file-storage/processors/deleteFileProcessor";
// import { workerNames } from "@repo/shared/constants/workerNames";

import { User } from "../models/user";
import { UserDetails } from "../models/userDetails";
import {
  File as FileModel,
  FileProvider,
} from "@repo/file-storage/models/file";
import type { DecodedUser } from "../interfaces/decoded";

// const { email: emailQueue } = workerNames;

export const getAllUsersService = async (
  query: GetAllUsersPayload
): Promise<ServiceResponse> => {
  try {
    const filterQuery: FilterQuery<User> = {};

    if (query.search) {
      filterQuery.$or = [
        { firstName: { $regex: query.search, $options: "i" } },
        { lastName: { $regex: query.search, $options: "i" } },
        { email: { $regex: query.search, $options: "i" } },
      ];
    }

    if (query.isArchived && query.isArchived.length > 0) {
      filterQuery.isArchived = { $in: query.isArchived };
    }

    // Fetch users with pagination
    const users = await User.find(filterQuery)
      .populate([
        ...(query.dueInvoices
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
      .skip((query.page - 1) * query.limit)
      .limit(query.limit);

    return {
      status: 200,
      message: "All users retrieved successfully",
      users,
      meta: {
        pagination: {
          limit: query.limit,
          page: query.page,
        },
      },
    };
  } catch (error) {
    throw error;
  }
};

export const getByIdService = async (
  payload: UserIdPayload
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
  payload: Omit<UpdateUserPayload, "avatar">,
  image?: File,
  decodedUser?: DecodedUser
): Promise<ServiceResponse> => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    let file;

    if (image) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const pathname = `products/images/${uuidv4()}-${image.name}`;

      const path = await uploadFileBufferProcessor(buffer, pathname);

      file = (
        await FileModel.create(
          [
            {
              uploader: decodedUser?.userId,
              provider: FileProvider.BUNNY,
              type: "product",
              mimetype: image.type,
              size: image.size,
              path,
              filename: image.name.replace(/.\w+$/gi, ""), // remove the extension from the filename
            },
          ],
          { session }
        )
      )[0];
    }

    // Find the user by ID and check if the user is not deleted
    const user = await User.findById(decodedUser?.userId).populate<{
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

    // If the file is created, add the file ID to the userDetailsData
    if (file) userDetailsData.avatar = file?._id as unknown as Types.ObjectId;

    // Update the user's details in the User model
    const updatedUser = await User.findByIdAndUpdate(user?._id, userData, {
      new: true,
    });

    // Remove previously uploaded avatar
    const userDetails = await UserDetails.findOne({
      user: user?._id,
    }).populate<{ avatar: FileModel }>({ path: "avatar" });
    if (image && userDetails?.avatar) {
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
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
};

export const handleUserAccountLockService = async (
  payload: HandleUserAccountLockPayload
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
  payload: HandleUserSendEmailPayload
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
  payload: UserIdPayload,
  decodedUser: DecodedUser
): Promise<ServiceResponse> => {
  try {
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
