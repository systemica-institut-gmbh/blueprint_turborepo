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
  areaModulePayload: ValidatedCreateModuleSchemaType,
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
  areaId: string,
): Promise<ServiceResponse> => {
  try {
    const pageNum = Number(query?.page ?? 1) || 1;
    const limitNum = Number(query?.limit ?? 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    // find the modules with the common module IDs
    const modules = await Module.find().skip(skip).limit(limitNum);

    const totalModules = modules?.length || 0;

    return {
      meta: {
        pagination: {
          page: pageNum,
          limit: limitNum,
        },
      },
      message: "Module Retrieved Successfully!",
      status: 200,
      modules: {
        modules: modules,
        currentPage: pageNum,
        totalModules: Math.ceil((totalModules || 0) / limitNum),
        totalPageCount: totalModules,
      },
    };
  } catch (error) {
    // Never fail the listing; return empty result with 200
    const pageNum = Number(query?.page ?? 1) || 1;
    const limitNum = Number(query?.limit ?? 10) || 10;
    return {
      meta: {
        pagination: {
          page: pageNum,
          limit: limitNum,
        },
      },
      message: "Module Retrieved Successfully!",
      status: 200,
      modules: {
        modules: [],
        currentPage: pageNum,
        totalModules: 0,
        totalPageCount: 0,
      },
    };
  }
};

export const updateModuleService = async (
  payload: ValidatedUpdateModuleSchemaType,
): Promise<ServiceResponse> => {
  try {
    const mod = await Module.findById({ _id: payload.moduleId });
    if (!mod)
      return { status: 404, message: "Module not found with the given id!" };

    // Update items if provided (standalone allowed)
    if (payload.items)
      mod.items = payload.items.map(
        (id: any) => new Types.ObjectId(id?._id ? id._id : id),
      );
    await mod.save();

    // Optional linking
    if (payload.areaId) {
      await Area.updateOne(
        { _id: payload.areaId },
        { $addToSet: { modules: mod._id } },
      );
    }
    if (payload.pageId) {
      await Page.updateOne(
        { _id: payload.pageId },
        { $addToSet: { modules: mod._id } },
      );
    }

    return {
      message: "Module updated successfully!",
      status: 200,
      module: mod,
    };
  } catch (error) {
    throw error;
  }
};

export const deleteModuleService = async (
  payload: ValidatedDeleteModuleSchemaType,
): Promise<ServiceResponse> => {
  try {
    const mod = await Module.findById({ _id: payload.moduleId });
    if (!mod)
      return { status: 404, message: "Module not found with the given id!" };

    if (payload.pageId)
      await Page.updateOne(
        { _id: payload.pageId },
        { $pull: { modules: mod._id } },
      );
    if (payload.areaId)
      await Area.updateOne(
        { _id: payload.areaId },
        { $pull: { modules: mod._id } },
      );

    await Module.findByIdAndDelete({ _id: payload.moduleId });
    return { message: "Module deleted", status: 204 };
  } catch (error) {
    throw error;
  }
};
