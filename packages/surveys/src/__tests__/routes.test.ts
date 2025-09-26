import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
  mock,
} from "bun:test";
import { Hono } from "hono";
import { connectToMongoDB, mongoose } from "@repo/shared/configs/mongodb";

// Mock auth middleware to be a no-op
mock.module("@repo/auth/middlewares", () => ({
  authenticateUser: () => async (_c: unknown, next: () => Promise<void>) => {
    await next();
  },
}));

// Use real services; only auth is mocked. DB is in-memory via shared connect helper.

import { registerSurveysRoutes } from "../routes";

describe("surveys routes", () => {
  let app: Hono;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    process.env.DB_URL_DEVELOPMENT = "mongodb://localhost:27017/surveys_test";
    await connectToMongoDB();
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  });

  beforeEach(() => {
    app = new Hono();
    // Mount the routes under a base path for clarity
    const sub = new Hono();
    // Register all survey routes on sub-app
    registerSurveysRoutes(
      // Cast to any to satisfy the shared App type with custom Variables
      sub as unknown as import("@repo/shared/hono/app").App,
    );
    app.route("/surveys", sub);
  });

  it("GET /surveys returns list with 200", async () => {
    const res = await app.request("/surveys?page=1&limit=10");
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.message).toBe("Surveys Retrieved Successfully!");
    expect(body.surveys).toBeDefined();
  });

  it("POST /surveys creates survey with 201", async () => {
    const res = await app.request("/surveys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "507f1f77bcf86cd799439011",
        title: "t",
        clientIds: [],
        pages: [],
      }),
    });
    expect(res.status).toBe(201);
    const body = (await res.json()) as any;
    expect(body.message).toBe("Survey Created Successfully!");
    expect(body.survey?._id).toBeDefined();
  });

  it("PATCH /surveys/:surveyId validates and returns 200 on success", async () => {
    // First create a survey to update
    const created = await app.request("/surveys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "507f1f77bcf86cd799439011",
        title: "t",
        clientIds: [],
        pages: [],
      }),
    });
    const createdBody = (await created.json()) as any;
    const id = createdBody.survey._id;

    const res = await app.request(`/surveys/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: "updated" }),
    });
    expect(res.status).toBe(200);
  });

  it("Pages: POST, GET list, GET by id, PATCH, DELETE", async () => {
    // create parent survey
    const created = await app.request("/surveys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "507f1f77bcf86cd799439011",
        title: "s1",
        clientIds: [],
        pages: [],
      }),
    });
    const createdBody = (await created.json()) as any;
    const surveyId = createdBody.survey._id;

    // create page
    const pageRes = await app.request(`/surveys/${surveyId}/pages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ areas: [], modules: [], items: [] }),
    });
    expect(pageRes.status).toBe(201);
    const pageBody = (await pageRes.json()) as any;
    expect(pageBody.message).toBe("Survey Page Created Successfully!");
    const pageId = pageBody.page?._id;
    expect(pageId).toBeDefined();

    // list pages
    const listRes = await app.request(
      `/surveys/${surveyId}/pages?page=1&limit=10`,
    );
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as any;
    expect(listBody.message).toBe("Survey Pages Retrieved Successfully!");
    expect(listBody.pages).toBeDefined();

    // get by id (route expects ids in body json)
    const getByIdRes = await app.request(
      `/surveys/${surveyId}/pages/${pageId}`,
      {
        method: "GET",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ surveyId, pageId }),
      },
    );
    expect(getByIdRes.status).toBe(200);
    const getByIdBody = (await getByIdRes.json()) as any;
    expect(getByIdBody.message).toBe("Page Retrieved Successfully!");

    // patch page
    const patchRes = await app.request(`/surveys/${surveyId}/pages/${pageId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ areas: [], modules: [], items: [] }),
    });
    expect(patchRes.status).toBe(200);

    // delete page
    const delRes = await app.request(`/surveys/${surveyId}/pages/${pageId}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ surveyId, pageId }),
    });
    expect(delRes.status).toBe(204);
  });

  it("Areas: POST, GET list, PATCH, DELETE", async () => {
    // create parent survey and page (reuse surveyId as dummy pageId when needed)
    const created = await app.request("/surveys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "507f1f77bcf86cd799439011",
        title: "s2",
        clientIds: [],
        pages: [],
      }),
    });
    const createdBody = (await created.json()) as any;
    const surveyId = createdBody.survey._id;
    // create a page to attach areas to
    const pageRes = await app.request(`/surveys/${surveyId}/pages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ areas: [], modules: [], items: [] }),
    });
    const pageBody = (await pageRes.json()) as any;
    const pageId = pageBody.page._id;

    const createRes = await app.request(`/surveys/pages/${pageId}/areas`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ modules: [], items: [] }),
    });
    expect(createRes.status).toBe(201);
    const createBody = (await createRes.json()) as any;
    const areaId =
      createBody.page?.areas?.[0]?._id || createBody.page?.areas?.[0];

    const listRes = await app.request(
      `/surveys/pages/${pageId}/areas?page=1&limit=10`,
    );
    expect(listRes.status).toBe(200);

    const patchRes = await app.request(
      `/surveys/pages/${pageId}/areas/${areaId}`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ modules: [], items: [] }),
      },
    );
    expect(patchRes.status).toBe(200);

    const delRes = await app.request(
      `/surveys/pages/${pageId}/areas/${areaId}`,
      {
        method: "DELETE",
      },
    );
    expect(delRes.status).toBe(204);
  });

  it("Modules: POST, GET list, PATCH, DELETE", async () => {
    // Use dummy page and area ids from created survey id
    const created = await app.request("/surveys", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: "507f1f77bcf86cd799439011",
        title: "s3",
        clientIds: [],
        pages: [],
      }),
    });
    const createdBody = (await created.json()) as any;
    const surveyId = createdBody.survey._id;
    const pageRes = await app.request(`/surveys/${surveyId}/pages`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ areas: [], modules: [], items: [] }),
    });
    const pageBody = (await pageRes.json()) as any;
    const pageId = pageBody.page._id;

    const createRes = await app.request(`/surveys/modules`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ items: [], pageId }),
    });
    expect(createRes.status).toBe(201);
    const createBody = (await createRes.json()) as any;
    const moduleId = createBody.module?._id;

    const listRes = await app.request(
      `/surveys/modules?page=1&limit=10&pageId=${pageId}`,
    );
    expect(listRes.status).toBe(200);

    const patchRes = await app.request(`/surveys/modules/${moduleId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moduleId, items: [] }),
    });
    expect(patchRes.status).toBe(200);

    const delRes = await app.request(`/surveys/modules/${moduleId}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moduleId }),
    });
    expect(delRes.status).toBe(204);
  });
});
