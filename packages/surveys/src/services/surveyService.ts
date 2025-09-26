import { Survey } from "../models/surveyModel";
import { type ServiceResponse } from "@repo/shared/interfaces/http/response";
import {
  type ValidatedCreateSurveySchemaType,
  type ValidatedGetAllSurveysSchemaType,
  type ValidatedSurveyIdSchemaType,
  type ValidatedUpdateSurveySchemaType,
} from "../schemas/surveySchema";
import { Types } from "mongoose";

/**
 * Creates a new survey
 * @param {string} userId The id of the user creating the survey
 * @param {string} title The title of the survey
 * @param {Types.ObjectId[]} clientIds The ids of the clients to associate with the survey
 * @param {Types.ObjectId[]} pages The ids of the pages to associate with the survey
 * @returns {Promise<ServiceResponse>} A response object containing the created survey
 */
export const createSurveyService = async (
  payload: ValidatedCreateSurveySchemaType,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.create({
      user: payload.userId as unknown as Types.ObjectId,
      title: payload.title,
      clients: (payload.clientIds as unknown as Types.ObjectId[]) ?? [],
      pages: (payload.pages as unknown as Types.ObjectId[]) ?? [],
    });

    return {
      message: "Survey Created Successfully!",
      status: 201,
      survey: survey,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves a single survey by its ID.
 * @param {string} id - The ID of the survey to retrieve.
 * @returns {Promise<ServiceResponse>} The result of the retrieval operation, including the retrieved survey.
 */
export const getSurveyByIdService = async (
  payload: ValidatedSurveyIdSchemaType,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.findById({ _id: payload.surveyId });

    if (!survey) {
      return {
        status: 400,
        message: "Survey not found with given id!",
      };
    }

    return {
      message: "Survey Retrieved Successfully!",
      status: 200,
      survey: survey,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Retrieves a paginated list of surveys with optional search query and type filtering.
 * @param {number} page - The page number to retrieve.
 * @param {number} limit - The number of items per page.
 * @returns {Promise<ServiceResponse>} The result of the retrieval operation, including the list of surveys.
 */
export const getAllSurveysService = async (
  query: ValidatedGetAllSurveysSchemaType,
): Promise<ServiceResponse> => {
  try {
    const skip = (Number(query.page) - 1) * Number(query.limit);

    const totalSurveys = await Survey.countDocuments();

    const surveys = await Survey.find().skip(skip).limit(Number(query.limit));

    return {
      meta: {
        pagination: {
          page: Number(query.page),
          limit: totalSurveys,
        },
      },
      message: "Surveys Retrieved Successfully!",
      status: 200,
      surveys: {
        surveys: surveys,
        currentPage: Number(query.page),
        totalPages: Math.ceil(totalSurveys / Number(query.limit)),
        totalSurveys: totalSurveys,
      },
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Updates an existing survey with the provided fields.
 * @param {string} id The id of the survey to update.
 * @param {object} surveyUpdatePayload The fields to update with.
 * @param {string} [surveyUpdatePayload.user] The user id to associate with the survey.
 * @param {string} [surveyUpdatePayload.title] The title to update the survey with.
 * @param {Types.ObjectId[]} [surveyUpdatePayload.clients] The client ids to associate with the survey.
 * @param {Types.ObjectId[]} [surveyUpdatePayload.pages] The page ids to associate with the survey.
 * @returns {Promise<ServiceResponse>} The result of the update operation, including the updated survey.
 */
export const updateSurveyService = async (
  surveyId: string,
  payload: ValidatedUpdateSurveySchemaType,
): Promise<ServiceResponse> => {
  try {
    const surveyAfterUpdate = await Survey.findByIdAndUpdate(
      { _id: surveyId },
      { $set: payload },
      { new: true, upsert: true },
    );

    if (!surveyAfterUpdate) {
      return {
        status: 400,
        message: "failed to update the survey!",
      };
    }

    return {
      message: "Survey updated Successfully!",
      status: 200,
      data: surveyAfterUpdate,
    };
  } catch (error) {
    throw error;
  }
};

/**
 * Deletes a survey and its associated pages.
 * @param {string} id The id of the survey to delete.
 * @returns {Promise<ServiceResponse>} The result of the deletion operation.
 */
export const deleteSurveyService = async (
  surveyId: string,
): Promise<ServiceResponse> => {
  try {
    const survey = await Survey.findById({ _id: surveyId });

    if (!survey) {
      return {
        status: 404,
        message: "Survey not found with the specified id!",
      };
    }

    // Delete the survey
    await Survey.findByIdAndDelete({ _id: surveyId });

    return {
      message: "Successfully deleted survey!",
      status: 204,
    };
  } catch (error) {
    throw error;
  }
};
