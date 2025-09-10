import { Area } from "../models/areaModel";
import { Survey } from "../models/surveyModel";
import { Page } from "../models/pageModel";
import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import { Types } from "mongoose";

export const createAreaService = async (
  areaContentPayload: {
    modules?: Types.ObjectId[];
    items?: Types.ObjectId[];
  },
  pageId?: string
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
  page: number,
  limit: number
): Promise<ServiceResponse> => {
  try {
    const skip = (page - 1) * limit;

    const populatedPage = await Page.findById({ _id: pageId }).populate(
      "areas"
    );
    if (!populatedPage) {
      return {
        status: 404,
        message: "Page not found with given id!",
      };
    }

    const totalAreas = populatedPage.areas?.length || 0;
    const paginatedAreas = (
      populatedPage.areas as Types.DocumentArray<Area>
    )?.slice(skip, skip + limit);

    return {
      meta: {
        pagination: {
          page,
          limit,
        },
      },
      message: "Areas retrieved successfully",
      status: 200,
      areas: {
        areas: paginatedAreas,
        currentPage: page,
        totalAreas,
        totalPages: Math.ceil(totalAreas / limit),
      },
    };
  } catch (error) {
    throw error;
  }
};

export const updateAreaService = async (
  pageId: string,
  areaId: string,
  updatePageAreaPayload: {
    modules?: Types.ObjectId[];
    items?: Types.ObjectId[];
  }
): Promise<ServiceResponse> => {
  try {
    const page = await Page.findById({ _id: pageId }).populate("areas");
    if (!page) {
      return {
        status: 404,
        message: "Page not found with given id!",
      };
    }

    // Check if the area exists
    const area = await Area.findById({ _id: areaId });
    if (!area) {
      return {
        status: 404,
        message: "Area not found with given id!",
      };
    }

    // ensure that area is part of the page
    const isAreaExistInPage = page.areas?.some(
      (id) => id?.toString() === areaId
    );
    if (!isAreaExistInPage) {
      return {
        status: 404,
        message: "Area does not exist in the page!",
      };
    }

    // Update the area with new modules/items
    if (updatePageAreaPayload.modules) {
      await area.populate("modules");
      area.modules = updatePageAreaPayload.modules;
    }

    if (updatePageAreaPayload.items) {
      await area.populate("items");
      area.items = updatePageAreaPayload.items;
    }

    await area.save();

    // re-fetch the updated page with populated areas
    const updatedPageArea = await Page.findById({ _id: pageId }).populate({
      path: "areas",
      populate: [{ path: "modules" }, { path: "items" }],
    });

    return {
      message: "Area updated Successfully!",
      status: 200,
      data: updatedPageArea,
    };
  } catch (error) {
    throw error;
  }
};

export const deleteAreaService = async (
  pageId: string,
  areaId: string
): Promise<ServiceResponse> => {
  try {
    const page = await Page.findById({ _id: pageId }).populate("areas");
    if (!page) {
      return {
        status: 404,
        message: "Page not found with given id!",
      };
    }

    const area = await Area.findById({ _id: areaId });
    if (!area) {
      return {
        status: 404,
        message: "Area not found with given id!",
      };
    }

    // ensure that area is part of the page
    const isAreaExistInPage = page.areas?.some(
      (id) => id?.toString() === areaId
    );
    if (!isAreaExistInPage) {
      return {
        status: 404,
        message: "Area does not exist in the page!",
      };
    }

    // Delete the area
    await Area.findOneAndDelete({
      _id: areaId,
    });

    // Remove the area reference from the page
    await Page.findByIdAndUpdate(
      { _id: pageId },
      {
        $pull: { areas: areaId },
      }
    );

    return {
      message: "Successfully deleted area!",
      status: 204,
    };
  } catch (error) {
    throw error;
  }
};
