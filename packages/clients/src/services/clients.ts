import type { Context } from "hono";
import type { FilterQuery } from "mongoose";
import { Client } from "../models/client";
import { ClientDetails } from "../models/clientDetails";
import type { ServiceResponse } from "@repo/shared/interfaces/http/response";
import type {
  ClientPayload,
  ClientStatusEnum,
  UpdateClientDetailsPayload,
  UpdateClientPayload,
} from "../schemas/clients";
import mongoose from "mongoose";

export const createClientService = async (
  payload: ClientPayload,
  c: Context
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    const user = c.get("user");

    const clientDetails = new ClientDetails({
      ...payload.details,
      createdBy: user.userId,
    });
    await clientDetails.save({ session: mongoSession });

    if (!clientDetails) {
      return {
        status: 400,
        message: "Failed to create client details",
      };
    }

    const client = await Client.create(
      {
        ...payload,
        details: clientDetails._id,
        createdBy: user.userId,
      },
      { session: mongoSession }
    );

    await mongoSession.commitTransaction();

    return {
      message: "Client Created Successfully!",
      status: 201,
      client: client,
    };
  } catch (error) {
    await mongoSession.abortTransaction();
    throw error;
  } finally {
    await mongoSession.endSession();
  }
};

export const getClientOfUserByIdService = async (
  id: string,
  c: Context
): Promise<ServiceResponse> => {
  try {
    const user = c.get("user");

    const client = await Client.findOne({
      _id: id,
      createdBy: user.userId,
    })
      .populate("details")
      .lean();

    if (!client) {
      return {
        status: 400,
        message: "Client not found with the given ID!",
      };
    }

    return {
      message: "Client Retrieved Successfully!",
      status: 200,
      client: client,
    };
  } catch (error) {
    throw error;
  }
};

export const getAllClientsService = async (
  c: Context,
  page: number,
  limit: number,
  filter?: Partial<{
    search: string;
    status: ClientStatusEnum[];
  }>
): Promise<ServiceResponse> => {
  const user = c.get("user");

  const filterQuery: FilterQuery<Client> = {
    createdBy: user.userId,
  };

  if (filter?.search) {
    filterQuery.$or = [
      { firstName: { $regex: filter?.search, $options: "i" } },
      { lastName: { $regex: filter?.search, $options: "i" } },
      { email: { $regex: filter?.search, $options: "i" } },
    ];
  }

  if (filter?.status && filter?.status.length > 0) {
    filterQuery.status = { $in: filter?.status };
  }

  const clients = await Client.find(filterQuery)
    .populate("details")
    .skip((page - 1) * limit)
    .limit(limit)
    .sort({ createdAt: -1 });

  return {
    meta: {
      pagination: {
        page,
        limit,
      },
    },
    status: 200,
    message: "Clients retrieved successfully!",
    clients,
  };
};

export const updateClientService = async (
  id: string,
  payload: UpdateClientPayload,
  c: Context
): Promise<ServiceResponse> => {
  const user = c.get("user");

  const client = await Client.findOneAndUpdate(
    { _id: id, createdBy: user.userId },
    { payload },
    { new: true }
  );

  if (!client) {
    return {
      status: 404,
      message: "Client not Found!",
    };
  }

  return {
    message: "Client updated Successfully!",
    status: 200,
    client,
  };
};

export const updateClientDetailsService = async (
  id: string,
  payload: UpdateClientDetailsPayload,
  c: Context
): Promise<ServiceResponse> => {
  const user = c.get("user");
  const client = await Client.findOne({ _id: id, createdBy: user.userId });

  if (!client) {
    return {
      status: 404,
      message: "Client not Found!",
    };
  }

  const clientDetails = await ClientDetails.findOneAndUpdate(
    { _id: client.details },
    { payload },
    { new: true }
  );

  return {
    message: "Client Details updated Successfully!",
    status: 200,
    clientDetails,
  };
};

export const deleteClientService = async (
  id: string,
  c: Context
): Promise<ServiceResponse> => {
  const user = c.get("user");

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const client = await Client.findOneAndDelete(
      { _id: id, createdBy: user.userId },
      { session }
    );

    if (!client) {
      return {
        status: 400,
        message: "Client Not Found!",
      };
    }

    const clientDetails = await ClientDetails.findOneAndDelete(
      {
        _id: client.details,
      },
      { session }
    );

    if (!clientDetails) {
      return {
        status: 400,
        message: "Client Details Not Found!",
      };
    }

    return {
      message: "Client Deleted Successfully!",
      status: 204,
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    await session.endSession();
  }
};
