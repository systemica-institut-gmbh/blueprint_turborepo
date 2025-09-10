import { Survey } from "../models/surveyModel";
import { Page } from "../models/pageModel";
import { Module } from "../models/moduleModel";
import { ServiceResponse } from "@repo/shared/interfaces/http/response";
import { Types } from "mongoose";
import { Area } from "../models/areaModel";

export const createModuleService = async (
  areaModulePayload: {
    items: Types.ObjectId[];
  },
  pageId?: string,
  areaId?: string
): Promise<ServiceResponse> => {
  try {
    let page;
    let area;

    // if pageId given fetch the corresponding page
    if (pageId) {
      page = await Page.findById({ _id: pageId });
      if (!page) {
        return {
          status: 404,
          message: "Page not found with given id!",
        };
      }
    }

    // if areaId given fetch the corresponding area
    if (areaId) {
      area = await Area.findById({ _id: areaId });
      if (!area) {
        return {
          status: 404,
          message: "Area not found with given id!",
        };
      }
    }

    // Create the module
    const module = await Module.create({
      items: areaModulePayload.items,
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
  page: number,
  limit: number
): Promise<ServiceResponse> => {
  try {
    const skip = (page - 1) * limit;

    // find the modules with the common module IDs
    const modules = await Module.find().skip(skip).limit(limit);

    const totalModules = modules?.length || 0;

    return {
      meta: {
        pagination: {
          page,
          limit,
        },
      },
      message: "Module Retrieved Successfully!",
      status: 200,
      modules: {
        modules: modules,
        currentPage: page,
        totalModules: Math.ceil((totalModules || 0) / limit),
        totalPageCount: totalModules,
      },
    };
  } catch (error) {
    throw error;
  }
};

export const updateModuleService = async (
  pageId: string, // remove page and are
  areaId: string,
  moduleId: string,
  areaModulePayload: {
    items?: Types.ObjectId[];
  }
): Promise<ServiceResponse> => {
  try {
    const page = await Page.findById({ _id: pageId }).populate("modules");
    if (!page) {
      return {
        status: 404,
        message: "Page not found with given id!",
      };
    }

    const area = await Area.findById({ _id: areaId }).populate("modules");
    if (!area) {
      return {
        status: 404,
        message: "Area not found with given id!",
      };
    }

    // filter out  the modules that belongs to both area and page (also ensure module is an object and check _id exist in it)
    // then update the modules that belongs to both area and page (since module can be part of page or area or both)
    const pageModuleIds = (page.modules || [])
      .filter(
        (module): module is IModule & { _id: Types.ObjectId } =>
          !!module && typeof module === "object" && "_id" in module
      )
      .map((mod) => mod._id.toString());

    const areaModuleIds = (area.modules || [])
      .filter(
        (module): module is IModule & { _id: Types.ObjectId } =>
          !!module && typeof module === "object" && "_id" in module
      )
      .map((mod) => mod._id.toString());

    // find the common module between area and page
    const isModuleAssociatedWithPageAndArea =
      pageModuleIds.includes(moduleId) && areaModuleIds.includes(moduleId);

    if (!isModuleAssociatedWithPageAndArea) {
      return {
        status: 404,
        message:
          "The specified module is not linked to both the page and area.",
      };
    }

    // update the modules
    const moduleAfterUpdate = await Module.findByIdAndUpdate(
      { _id: moduleId },
      { items: areaModulePayload.items || [] },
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
  pageId: string,
  areaId: string,
  moduleId: string
): Promise<ServiceResponse> => {
  try {
    // Check if module exists with the given id
    const module = await Module.findById({ _id: moduleId });
    if (!module) {
      return {
        status: 404,
        message: "Module not found with the given id!",
      };
    }

    // Remove module reference from Page
    await Page.updateOne(
      { _id: pageId },
      { $pull: { modules: new Types.ObjectId(moduleId) } }
    );

    // Remove module reference from Area
    await Area.updateOne(
      { _id: areaId },
      { $pull: { modules: new Types.ObjectId(moduleId) } }
    );

    // Delete the actual module
    await Module.findByIdAndDelete({ _id: moduleId });

    return {
      message: "Successfully deleted the modules and associated references!",
      status: 204,
    };
  } catch (error) {
    throw error;
  }
};
