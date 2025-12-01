/* eslint-disable no-useless-catch */
import { Types, type FilterQuery } from "mongoose";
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

import { User, type ExtendedUser } from "../models/user";
import { UserDetails } from "../models/userDetails";
import { File as FileModel, FileProvider } from "@repo/files";
import type { DecodedUser } from "../interfaces/decoded";
import { buildUserDetail } from "../utils/buildUserDetail";

// const { email: emailQueue } = workerNames;

export const getAllUsersService = async (
  query: GetAllUsersPayload,
): Promise<ServiceResponse> => {
  try {
    const filterQuery: FilterQuery<ExtendedUser> = {};
    const orFilters: FilterQuery<ExtendedUser>[] = [];

    if (query.search) {
      const regex = new RegExp(query.search, "i");
      orFilters.push({ email: { $regex: regex } });

      const matchingUserIds = await UserDetails.find({
        $or: [
          { firstName: { $regex: regex } },
          { lastName: { $regex: regex } },
          { companyName: { $regex: regex } },
        ],
      }).distinct("user");

      const objectIds = matchingUserIds
        .map((id) =>
          typeof id === "string" ? new Types.ObjectId(id) : (id as Types.ObjectId),
        )
        .filter(Boolean);

      if (objectIds.length > 0) {
        orFilters.push({ _id: { $in: objectIds } });
      }
    }

    if (orFilters.length > 0) {
      filterQuery.$or = orFilters;
    }

    if (query.status) {
      filterQuery.status = query.status;
    }

    const users = await User.find(filterQuery)
      .populate([
        { path: "userDetail", populate: { path: "avatar" } },
        { path: "role", select: "roleName roleType" },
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
    const user = await User.findById(decodedUser?.userId);
    if (!user) {
      return { status: 404, message: "User not found" };
    }

    let file: InstanceType<typeof FileModel> | undefined;
    if (image) {
      const arrayBuffer = await image.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const pathname = `users/avatars/${decodedUser?.userId}-${uuidv4()}`;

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

    const userDetailsData: Partial<UserDetails> = {};
    if (payload.title) userDetailsData.title = payload.title;
    if (payload.firstName) userDetailsData.firstName = payload.firstName;
    if (payload.lastName) userDetailsData.lastName = payload.lastName;
    if (payload.phone) userDetailsData.phone = payload.phone;
    if (payload.website) userDetailsData.website = payload.website;
    if (payload.address) {
      userDetailsData.address = {
        ...payload.address,
        city: payload.address.city,
      };
    }
    if (payload.dob) userDetailsData.dob = new Date(payload.dob);
    if (file) userDetailsData.avatar = file._id as unknown as Types.ObjectId;

    const previousUserDetails = image
      ? await UserDetails.findOne({ user: user._id }).populate<{
          avatar: FileModel;
        }>({ path: "avatar" })
      : null;

    const payloadForUpsert = buildUserDetail(user, {
      ...userDetailsData,
      customFields: payload.customFields,
    });

    const updatedUserDetails = await UserDetails.findOneAndUpdate(
      { user: user._id },
      payloadForUpsert,
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      },
    ).populate<{ avatar: FileModel }>({ path: "avatar" });

    if (image && previousUserDetails?.avatar) {
      await deleteFileProcessor(previousUserDetails.avatar.path);
      await FileModel.findByIdAndDelete(previousUserDetails.avatar._id);
    }

    return {
      status: 200,
      message: "User details updated successfully",
      user: {
        ...updatedUserDetails?.toObject(),
        ...user.toObject(),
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
  decodedUser: DecodedUser,
): Promise<ServiceResponse> => {
  try {
    const user = (await User.findById(payload.id)) as ExtendedUser | null;

    if (!user) {
      return {
        status: 404,
        message: "User not found",
      };
    }

    if (user.status === "deleted") {
      await user.restore(decodedUser?.userId);
      return {
        status: 200,
        message: "User restored successfully",
      };
    }

    await user.softDelete(decodedUser?.userId);

    return {
      status: 200,
      message: "User soft deleted successfully",
    };
  } catch (error) {
    throw error;
  }
};
