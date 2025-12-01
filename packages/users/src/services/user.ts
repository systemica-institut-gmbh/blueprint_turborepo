/* eslint-disable no-useless-catch */
import { Types, type FilterQuery } from "mongoose";

import type { RoleModelType as Role } from "@repo/auth";
import type {
  GetAllUsersPayload,
  HandleUserAccountLockPayload,
  HandleUserSendEmailPayload,
  UpdateUserPayload,
  UserIdPayload,
} from "../schemas/user";

import { v4 as uuidv4 } from "uuid";

import type { ServiceResponse } from "@repo/hono";

import {
  requestFileUploadFromBuffer,
  deleteFile as deleteFileProcessor,
} from "@repo/files";
// import { workerNames } from "@repo/shared/constants/workerNames";

import { User } from "../models/user";
import { UserDetails } from "../models/userDetails";
import { File as FileModel, FileProvider } from "@repo/files";
import type { DecodedUser } from "../interfaces/decoded";

// const { email: emailQueue } = workerNames;

export const getAllUsersService = async (
  query: GetAllUsersPayload,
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
  payload: UserIdPayload,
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
  decodedUser?: DecodedUser,
): Promise<ServiceResponse> => {
  try {
    // Resolve user
    const user = await User.findById(decodedUser?.userId).populate<{
      role: Role;
    }>({ path: "role" });
    if (!user) {
      return { status: 404, message: "User not found" };
    }

    // Optional image upload
    let file: InstanceType<typeof FileModel> | undefined;
    if (image) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const pathname = `users/avatars/${decodedUser?.userId}-${uuidv4()}`;
      // Schedule upload via FileAPI; ignore response and persist intended path
      await requestFileUploadFromBuffer({
        buffer,
        targetPath: pathname,
        fileName: image.name,
        mime: image.type,
        uploader: decodedUser?.userId
          ? { id: decodedUser.userId, model: "User" }
          : undefined,
      });
      file = (
        await FileModel.create([
          {
            uploader: decodedUser?.userId,
            provider: FileProvider.BUNNY,
            type: "user",
            mimetype: image.type,
            size: image.size,
            path: pathname,
            filename: image.name.replace(/.\w+$/gi, ""),
          },
        ])
      )[0];
    }

    // Build payloads with only defined fields
    const userData: Partial<User> = {};
    if (payload.firstName) userData.firstName = payload.firstName;
    if (payload.lastName) userData.lastName = payload.lastName;

    const userDetailsData: Partial<UserDetails> = {};
    if (payload.title) userDetailsData.title = payload.title;
    if (payload.contactNumber)
      userDetailsData.contactNumber = payload.contactNumber;
    if (payload.website) userDetailsData.website = payload.website;
    if (payload.address) userDetailsData.address = payload.address;
    if (payload.dob) userDetailsData.dob = new Date(payload.dob);
    if (file) userDetailsData.avatar = file._id as unknown as Types.ObjectId;

    // Fetch existing details to possibly delete previous avatar
    const previousUserDetails = image
      ? await UserDetails.findOne({ user: user._id }).populate<{
          avatar: FileModel;
        }>({ path: "avatar" })
      : null;

    // Persist updates
    const [updatedUser, updatedUserDetails] = await Promise.all([
      User.findByIdAndUpdate(user._id, userData, { new: true }),
      UserDetails.findOneAndUpdate({ user: user._id }, userDetailsData, {
        new: true,
        upsert: true,
      }).populate<{
        avatar: FileModel;
      }>({ path: "avatar" }),
    ]);

    // Clean up previous avatar if a new one was uploaded
    if (image && previousUserDetails?.avatar) {
      await deleteFileProcessor(previousUserDetails.avatar.path);
      await FileModel.findByIdAndDelete(previousUserDetails.avatar._id);
    }

    return {
      status: 200,
      message: "User details updated successfully",
      user: {
        ...updatedUserDetails?.toObject(),
        ...updatedUser?.toObject(),
      },
    };
  } catch (error) {
    throw error;
  }
};

export const handleUserAccountLockService = async (
  payload: HandleUserAccountLockPayload,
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
      { new: true },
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
  payload: HandleUserSendEmailPayload,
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
  _decodedUser: DecodedUser,
): Promise<ServiceResponse> => {
  try {
    const _user = await User.findById(payload.id).populate<{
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
