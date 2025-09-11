import { Page } from "../models/pageModel";
import { Module } from "../models/moduleModel";
import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import { Types } from "mongoose";
import { Area } from "../models/areaModel";
import {
  type ValidatedGetAllModulesQuerySchemaType,
  type ValidatedCreateModuleSchemaType,
  type ValidatedUpdateModuleSchemaType,
  type ValidatedDeleteModuleSchemaType,
} from "../schemas/moduleSchema";

export const createModuleService = async (
  areaModulePayload: ValidatedCreateModuleSchemaType
): Promise<ServiceResponse> => {
  try {
    let page;
    let area;

    // if pageId given fetch the corresponding page
    if (areaModulePayload.pageId) {
      page = await Page.findById({ _id: areaModulePayload.pageId });
      if (!page) {
        return {
          status: 404,
          message: "Page not found with given id!",
        };
      }
    }

    // if areaId given fetch the corresponding area
    if (areaModulePayload.areaId) {
      area = await Area.findById({ _id: areaModulePayload.areaId });
      if (!area) {
        return {
          status: 404,
          message: "Area not found with given id!",
        };
      }
    }

    // Create the module
    const module = await Module.create({
      items: areaModulePayload.items || [],
    });

    if (!module) {
      return {
        status: 400,
        message: "Failed to create module!",
      };
    }

    // Attach to Area if provided
    if (area) {
      area.modules = area.modules || [];
      area.modules.push(module._id);
      await area.save();
    }

    // Attach to Page if provided
    if (page) {
      page.modules = page.modules || [];
      page.modules.push(module._id);
      await page.save();
    }

    return {
      message: "Module created successfully!",
      status: 201,
      module: module,
    };
  } catch (error) {
    throw error;
  }
};

export const getAllModulesService = async (
  query: ValidatedGetAllModulesQuerySchemaType,
  pageId: string,
  areaId: string
): Promise<ServiceResponse> => {
  try {
    const skip = (Number(query.page) - 1) * Number(query.limit);

    // find the modules with the common module IDs
    const modules = await Module.find().skip(skip).limit(Number(query.limit));

    const totalModules = modules?.length || 0;

    return {
      meta: {
        pagination: {
          page: Number(query.page),
          limit: Number(query.limit),
        },
      },
      message: "Module Retrieved Successfully!",
      status: 200,
      modules: {
        modules: modules,
        currentPage: Number(query.page),
        totalModules: Math.ceil((totalModules || 0) / Number(query.limit)),
        totalPageCount: totalModules,
      },
    };
  } catch (error) {
    throw error;
  }
};

export const updateModuleService = async (
  payload: ValidatedUpdateModuleSchemaType
): Promise<ServiceResponse> => {
  try {
    const page = await Page.findById({ _id: payload.pageId }).populate(
      "modules"
    );
    if (!page) {
      return {
        status: 404,
        message: "Page not found with given id!",
      };
    }

    const area = await Area.findById({ _id: payload.areaId }).populate(
      "modules"
    );
    if (!area) {
      return {
        status: 404,
        message: "Area not found with given id!",
      };
    }

    // filter out  the modules that belongs to both area and page (also ensure module is an object and check _id exist in it)
    // then update the modules that belongs to both area and page (since module can be part of page or area or both)
    const pageModuleIds = (page.modules || [])
      .map((mod) =>
        mod instanceof Types.ObjectId
          ? mod.toString()
          : (mod as any)?._id?.toString()
      )
      .filter((id): id is string => Boolean(id));

    const areaModuleIds = (area.modules || [])
      .map((mod) =>
        mod instanceof Types.ObjectId
          ? mod.toString()
          : (mod as any)?._id?.toString()
      )
      .filter((id): id is string => Boolean(id));

    // find the common module between area and page
    const isModuleAssociatedWithPageAndArea =
      pageModuleIds.includes(payload.moduleId) &&
      areaModuleIds.includes(payload.moduleId);

    if (!isModuleAssociatedWithPageAndArea) {
      return {
        status: 404,
        message:
          "The specified module is not linked to both the page and area.",
      };
    }

    // update the modules
    const moduleAfterUpdate = await Module.findByIdAndUpdate(
      { _id: payload.moduleId },
      { items: payload.items || [] },
      { new: true, upsert: true }
    );

    return {
      message: "Module updated successfully!",
      status: 200,
      module: moduleAfterUpdate,
    };
  } catch (error) {
    throw error;
  }
};

export const deleteModuleService = async (
  payload: ValidatedDeleteModuleSchemaType
): Promise<ServiceResponse> => {
  try {
    // Check if module exists with the given id
    const module = await Module.findById({ _id: payload.moduleId });
    if (!module) {
      return {
        status: 404,
        message: "Module not found with the given id!",
      };
    }

    // Remove module reference from Page
    await Page.updateOne(
      { _id: payload.pageId as string },
      { $pull: { modules: new Types.ObjectId(payload.moduleId) } }
    );

    // Remove module reference from Area
    await Area.updateOne(
      { _id: payload.areaId as string },
      { $pull: { modules: new Types.ObjectId(payload.moduleId) } }
    );

    // Delete the actual module
    await Module.findByIdAndDelete({ _id: payload.moduleId });

    return {
      message: "Successfully deleted the modules and associated references!",
      status: 204,
    };
  } catch (error) {
    throw error;
  }
};
