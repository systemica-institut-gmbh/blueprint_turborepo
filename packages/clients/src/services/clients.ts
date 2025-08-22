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
  payload: ClientPayload
): Promise<ServiceResponse> => {
  const clientDetails = await ClientDetails.create(payload.details);

  if (!clientDetails) {
    return {
      status: 400,
      message: "Failed to create client details",
    };
  }

  const client = await Client.create({
    ...payload,
    details: clientDetails._id,
  });

  return {
    message: "Client Created Successfully!",
    status: 201,
    client: client,
  };
};

export const getClientByIdService = async (
  id: string
): Promise<ServiceResponse> => {
  try {
    const client = await Client.findById(id).populate("details");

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
  page: number,
  limit: number,
  filter?: Partial<{
    search: string;
    status: ClientStatusEnum[];
  }>
): Promise<ServiceResponse> => {
  const filterQuery: FilterQuery<Client> = {};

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

  const clients = await Client.find()
    .populate("details")
    .skip((page - 1) * limit)
    .limit(limit);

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
  payload: UpdateClientPayload
): Promise<ServiceResponse> => {
  const client = await Client.findByIdAndUpdate(id, { payload }, { new: true });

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
  payload: UpdateClientDetailsPayload
): Promise<ServiceResponse> => {
  const client = await Client.findById(id);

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
  id: string
): Promise<ServiceResponse> => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const client = await Client.findByIdAndDelete(id, { session });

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
