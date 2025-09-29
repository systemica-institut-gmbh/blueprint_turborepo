import { Area } from "../models/areaModel";
import { Survey } from "../models/surveyModel";
import { Page } from "../models/pageModel";
import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import { Types } from "mongoose";
import type {
  ValidatedgetAllAreasQuerySchemaType,
  ValidatedCreateAreaSchemaType,
  ValidatedUpdateAreaSchemaType,
} from "../schemas/areaSchema";

export const createAreaService = async (
  areaContentPayload: ValidatedCreateAreaSchemaType,
  pageId?: string,
): Promise<ServiceResponse> => {
  try {
    let referencePage;

    // If pageId is provided fetch the page
    if (pageId) {
      referencePage = await Page.findById({ _id: pageId });
      if (!referencePage) {
        return {
          status: 404,
          message: "Page with the given ID not found!",
        };
      }
    }

    const area = await Area.create(areaContentPayload);

    if (!area) {
      return {
        status: 400,
        message: "Failed to create area!",
      };
    }

    // If page exists, link area to it
    if (referencePage) {
      referencePage.areas = referencePage.areas || [];
      referencePage.areas.push(area._id);
      await referencePage.save();
    }

    // Populate the updated page for response
    const updatedPage = await Page.findById({ _id: pageId }).populate("areas");

    return {
      message: "Page Area Created Successfully!",
      status: 201,
      page: updatedPage,
    };
  } catch (error) {
    throw error;
  }
};

export const getAllAreasService = async (
  pageId: string,
  query: ValidatedgetAllAreasQuerySchemaType,
): Promise<ServiceResponse> => {
  try {
    const skip = (Number(query.page) - 1) * Number(query.limit);
    const filter = pageId
      ? { _id: { $in: (await Page.findById(pageId, "areas"))?.areas || [] } }
      : {};
    const [areas, total] = await Promise.all([
      Area.find(filter).skip(skip).limit(Number(query.limit)),
      Area.countDocuments(filter),
    ]);
    return {
      message: "Areas retrieved",
      status: 200,
      areas,
      meta: {
        pagination: {
          page: Number(query.page),
          limit: Math.ceil(total / Number(query.limit)),
        },
      },
    };
  } catch (error) {
    throw error;
  }
};

export const updateAreaService = async (
  pageId: string,
  areaId: string,
  payload: ValidatedUpdateAreaSchemaType,
): Promise<ServiceResponse> => {
  try {
    const area = await Area.findById({ _id: areaId });
    if (!area) return { status: 404, message: "Area not found with given id!" };

    if (payload.modules)
      area.modules = payload.modules.map(
        (id: any) => new Types.ObjectId(id?._id ? id._id : id),
      );
    if (payload.items)
      area.items = payload.items.map(
        (id: any) => new Types.ObjectId(id?._id ? id._id : id),
      );
    await area.save();

    if (pageId) {
      await Page.updateOne(
        { _id: pageId },
        { $addToSet: { areas: area._id } }, // attach later
      );
    }

    return { message: "Area updated", status: 200, data: area };
  } catch (error) {
    throw error;
  }
};

export const deleteAreaService = async (
  pageId: string,
  areaId: string,
): Promise<ServiceResponse> => {
  try {
    if (pageId) {
      await Page.updateOne({ _id: pageId }, { $pull: { areas: areaId } });
    }
    await Area.findByIdAndDelete({ _id: areaId });
    return { message: "Area deleted", status: 204 };
  } catch (error) {
    throw error;
  }
};
