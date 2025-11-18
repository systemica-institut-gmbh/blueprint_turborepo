import mongoose, { type FilterQuery } from "mongoose";
import { Client } from "../models/client";
import { ClientDetail } from "../models/clientDetail";
import type {
  ClientPayload,
  GetAllClientsQuery,
  UpdateClientDetailsPayload,
  UpdateClientPayload,
} from "../schemas/schemas";
import type { DecodedUser } from "@repo/users";
import type { ServiceResponse } from "@repo/hono";

export const createClientService = async (
  payload: ClientPayload,
  user: DecodedUser,
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    const clientDetails = new ClientDetail({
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
      { session: mongoSession },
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
  user: DecodedUser,
): Promise<ServiceResponse> => {
  try {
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
  query: GetAllClientsQuery,
  user: DecodedUser,
): Promise<ServiceResponse> => {
  const filterQuery: FilterQuery<Client> = {
    createdBy: user.userId,
  } as FilterQuery<Client>;

  if (query.search) {
    filterQuery.$or = [
      { firstName: { $regex: query.search, $options: "i" } },
      { lastName: { $regex: query.search, $options: "i" } },
      { email: { $regex: query.search, $options: "i" } },
    ];
  }

  if (query.status && query.status.length > 0) {
    (filterQuery as any).status = { $in: query.status };
  }

  const clients = await Client.find(filterQuery)
    .populate("details")
    .skip((query.page - 1) * query.limit)
    .limit(query.limit)
    .sort({ createdAt: -1 });

  return {
    meta: {
      pagination: {
        page: query.page,
        limit: query.limit,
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
  user: DecodedUser,
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    const client = await Client.findOneAndUpdate(
      { _id: id, createdBy: user.userId },
      { payload },
      { new: true, session: mongoSession },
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
  } catch (error) {
    await mongoSession.abortTransaction();
    throw error;
  } finally {
    await mongoSession.endSession();
  }
};

export const updateClientDetailsService = async (
  id: string,
  payload: UpdateClientDetailsPayload,
  user: DecodedUser,
): Promise<ServiceResponse> => {
  const mongoSession = await mongoose.startSession();
  mongoSession.startTransaction();
  try {
    const client = await Client.findOne({ _id: id, createdBy: user.userId });

    if (!client) {
      return {
        status: 404,
        message: "Client not Found!",
      };
    }

    const clientDetails = await ClientDetail.findOneAndUpdate(
      { _id: client.details },
      { payload },
      { new: true, session: mongoSession },
    );

    return {
      message: "Client Details updated Successfully!",
      status: 200,
      clientDetails,
    };
  } catch (error) {
    await mongoSession.abortTransaction();
    throw error;
  } finally {
    await mongoSession.endSession();
  }
};

export const deleteClientService = async (
  id: string,
  user: DecodedUser,
): Promise<ServiceResponse> => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const client = await Client.findOneAndDelete(
      { _id: id, createdBy: user.userId },
      { session },
    );

    if (!client) {
      return {
        status: 400,
        message: "Client Not Found!",
      };
    }

    const clientDetails = await ClientDetail.findOneAndDelete(
      {
        _id: client.details,
      },
      { session },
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
