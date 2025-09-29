import { Survey } from "../models/surveyModel";
import { Page } from "../models/pageModel";
// Ensure referenced models are registered before populate calls
import "../models/itemModel";
import "../models/areaModel";
import "../models/moduleModel";
import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import type {
  ValidatedgetAllSurveyPagesSchemaType,
  ValidatedCreateSurveyPageSchemaType,
  ValidatedSurveyPageIdSchemaType,
  ValidatedUpdateSurveyPageBodySchemaType,
} from "../schemas/pageSchema";

/**
 * Creates a new survey page and associates it with a survey.
 * @param {string} surveyId - The ID of the survey to associate the page with.
 * @param {object} pageContentPayload - The content of the page to create.
 * @param {Types.ObjectId[]} [pageContentPayload.areas] - Optional array of area IDs for the page.
 * @param {Types.ObjectId[]} [pageContentPayload.modules] - Optional array of module IDs for the page.
 * @param {Types.ObjectId[]} [pageContentPayload.items] - Optional array of item IDs for the page.
 * @returns {Promise<ServiceResponse>} The result of the creation operation, including the created page.
 */

export const createSurveyPageService = async (
  surveyId: string,
  pageContentPayload: ValidatedCreateSurveyPageSchemaType,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.findById({ _id: surveyId });

    if (!survey) {
      return {
        status: 404,
        message: "Survey not found with given id!",
      };
    }

    const page = await Page.create(pageContentPayload);

    if (!page) {
      return {
        status: 400,
        message: "Failed to create page!",
      };
    }

    // survey pages array is initialized for neglect the null error
    if (!survey.pages) {
      survey.pages = [];
    }
    survey.pages.push(page._id);
    await survey.save();

    return {
      message: "Survey Page Created Successfully!",
      status: 201,
      page: page,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves a page by its ID.
 * @param {string} surveyId The ID of the survey to retrieve the page from.
 * @param {string} pageId The ID of the page to retrieve.
 * @returns {Promise<ServiceResponse>} The result of the retrieval operation, including the retrieved page.
 */
export const getSurveyPageByByIdService = async (
  payload: ValidatedSurveyPageIdSchemaType,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.findById({ _id: payload.surveyId }).populate(
      "pages",
    );

    if (!survey) {
      return {
        status: 404,
        message: "Survey not found with given id!",
      };
    }

    // check if page exists in survey
    const pageExistsInSurvey = (survey?.pages as unknown[] | undefined)?.some(
      // pages can be populated docs or ObjectIds; normalize to string id
      (p: any) => (p?._id ? p._id.toString() : p.toString()) === payload.pageId,
    );

    if (!pageExistsInSurvey) {
      return {
        status: 400,
        message: "Page does not belong to the specified survey!",
      };
    }

    const page = await Page.findById({ _id: payload.pageId })
      .populate("areas")
      .populate("modules")
      .populate("items");

    if (!page) {
      return {
        status: 404,
        message: "Page not found!",
      };
    }

    return {
      message: "Page Retrieved Successfully!",
      status: 200,
      page: page,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves a paginated list of all pages associated with a given survey.
 * @param {string} surveyId The ID of the survey to retrieve pages for.
 * @param {number} page The page number to retrieve.
 * @param {number} limit The number of page records to retrieve per page.
 * @returns {Promise<ServiceResponse>} A promise containing the list of pages.
 * The response object includes the paginated list of pages, as well as the
 * current page number, total number of pages, and total number of page records.
 * The response object also includes pagination metadata.
 */
export const getAllSurveyPagesService = async (
  surveyId: string,
  query: ValidatedgetAllSurveyPagesSchemaType,
): Promise<ServiceResponse> => {
  try {
    const skip = (Number(query.page) - 1) * Number(query.limit);

    const survey = await Survey.findById({ _id: surveyId }).populate({
      path: "pages",
      populate: [{ path: "areas" }, { path: "modules" }, { path: "items" }],
    });

    if (!survey) {
      return {
        status: 404,
        message: "Survey not found with given id!",
      };
    }

    const totalPages = survey?.pages?.length;
    const paginatedPages = survey?.pages?.slice(
      skip,
      skip + Number(query.limit),
    );

    return {
      meta: {
        pagination: {
          page: Number(query.page),
          limit: Number(query.limit),
        },
      },
      message: "Survey Pages Retrieved Successfully!",
      status: 200,
      pages: {
        pages: paginatedPages,
        currentPage: Number(query.page),
        totalPages: Math.ceil((totalPages || 0) / Number(query.limit)),
        totalPageCount: totalPages,
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Updates a page in a survey.
 *
 * Checks if the survey exists and if the page belongs to the survey.
 * Updates the page with the provided fields.
 *
 * @param {string} surveyId The ID of the survey to update the page in.
 * @param {string} pageId The ID of the page to update.
 * @param {object} updateSurveyPagePayload The fields to update with.
 * @param {Types.ObjectId[]} [updateSurveyPagePayload.areas] The IDs of the areas to associate with the page.
 * @param {Types.ObjectId[]} [updateSurveyPagePayload.modules] The IDs of the modules to associate with the page.
 * @param {Types.ObjectId[]} [updateSurveyPagePayload.items] The IDs of the items to associate with the page.
 * @returns {Promise<ServiceResponse>} The result of the update operation, including the updated page.
 */
export const updateSurveyPageService = async (
  surveyId: string,
  pageId: string,
  updateSurveyPagePayload: ValidatedUpdateSurveyPageBodySchemaType,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.findById({ _id: surveyId }).populate("pages");

    if (!survey) {
      return {
        status: 404,
        message: "Survey not found with given id!",
      };
    }

    // check if page exists in survey
    const pageExistsInSurvey = (survey?.pages as unknown[] | undefined)?.some(
      (p: any) => (p?._id ? p._id.toString() : p.toString()) === pageId,
    );

    if (!pageExistsInSurvey) {
      return {
        status: 400,
        message: "Page does not belong to the specified survey!",
      };
    }

    const surveyPageAfterUpdate = await Page.findByIdAndUpdate(
      { _id: pageId },
      { $set: updateSurveyPagePayload },
      { new: true },
    );

    if (!surveyPageAfterUpdate) {
      return {
        status: 400,
        message: "failed to update the survey page!",
      };
    }

    return {
      message: "Survey page updated Successfully!",
      status: 200,
      data: surveyPageAfterUpdate,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Deletes a page from a survey.
 * @param {string} surveyId - The id of the survey to delete the page from.
 * @param {string} pageId - The id of the page to delete.
 * @returns {Promise<ServiceResponse>} The result of the deletion operation.
 */
export const deleteSurveyPageService = async (
  payload: ValidatedSurveyPageIdSchemaType,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.findById({ _id: payload.surveyId });
    if (!survey)
      return { status: 404, message: "Survey not found with given id!" };

    // ensure page belongs to survey
    const belongs = survey.pages?.some(
      (id) => id.toString() === payload.pageId,
    );
    if (!belongs)
      return {
        status: 400,
        message: "Page does not belong to the specified survey!",
      };

    // unlink (idempotent)
    await Survey.updateOne(
      { _id: payload.surveyId },
      { $pull: { pages: payload.pageId } },
    );

    // delete the page only
    await Page.findByIdAndDelete({ _id: payload.pageId });

    return { message: "Page deleted", status: 204 };
  } catch (error) {
    throw error;
  }
};
