import { mock, describe, it, expect, beforeEach, afterEach } from "bun:test";
import { Types } from "mongoose";
import { ClientStatusEnum } from "../../src/schemas/schemas";

// Mock data
const mockUser = {
  userId: new Types.ObjectId("507f1f77bcf86cd799439011"),
  email: "test@example.com",
  firstName: "Test",
  lastName: "User",
};

// Mock the authentication middleware before importing anything else
const mockAuthenticateUser = mock(async (c: any, next: any) => {
  c.set("user", mockUser);
  await next();
});

mock.module("@repo/auth/middlewares", () => ({
  authenticateUser: () => mockAuthenticateUser,
}));

// Now import after mocking
import app from "@repo/hono";
import { registerClientsRoutes } from "../../src/routes/routes";

const mockClient = {
  _id: new Types.ObjectId("507f1f77bcf86cd799439012"),
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.com",
  status: ClientStatusEnum.ACTIVE,
  createdBy: mockUser.userId,
  details: new Types.ObjectId("507f1f77bcf86cd799439013"),
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockClientDetails = {
  _id: new Types.ObjectId("507f1f77bcf86cd799439013"),
  title: "Mr.",
  birthdate: new Date("1990-01-01"),
  createdBy: mockUser.userId,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// Create trackable mock functions
const mockCreateClientService = mock(async () => ({
  status: 201,
  message: "Client Created Successfully!",
  client: mockClient,
}));

const mockGetClientOfUserByIdService = mock(async () => ({
  status: 200,
  message: "Client Retrieved Successfully!",
  client: { ...mockClient, details: mockClientDetails },
}));

const mockGetAllClientsService = mock(async () => ({
  status: 200,
  message: "Clients retrieved successfully!",
  clients: [{ ...mockClient, details: mockClientDetails }],
  meta: {
    pagination: {
      page: 1,
      limit: 24,
    },
  },
}));

const mockUpdateClientService = mock(async () => ({
  status: 200,
  message: "Client updated Successfully!",
  client: { ...mockClient, firstName: "Updated" },
}));

const mockUpdateClientDetailsService = mock(async () => ({
  status: 200,
  message: "Client Details updated Successfully!",
  clientDetails: { ...mockClientDetails, title: "Dr." },
}));

const mockDeleteClientService = mock(async () => ({
  status: 204,
  message: "Client Deleted Successfully!",
}));

beforeEach(async () => {
  // Clear mock call history
  mockCreateClientService.mockClear();
  mockGetClientOfUserByIdService.mockClear();
  mockGetAllClientsService.mockClear();
  mockUpdateClientService.mockClear();
  mockUpdateClientDetailsService.mockClear();
  mockDeleteClientService.mockClear();
  mockAuthenticateUser.mockClear();

  // Mock services
  mock.module("../../src/services/services", () => ({
    createClientService: mockCreateClientService,
    getClientOfUserByIdService: mockGetClientOfUserByIdService,
    getAllClientsService: mockGetAllClientsService,
    updateClientService: mockUpdateClientService,
    updateClientDetailsService: mockUpdateClientDetailsService,
    deleteClientService: mockDeleteClientService,
  }));
});

afterEach(async () => {
  // Clear individual mocks
  mockCreateClientService.mockClear();
  mockGetClientOfUserByIdService.mockClear();
  mockGetAllClientsService.mockClear();
  mockUpdateClientService.mockClear();
  mockUpdateClientDetailsService.mockClear();
  mockDeleteClientService.mockClear();
  mockAuthenticateUser.mockClear();
});

describe("Clients Routes", () => {
  registerClientsRoutes(app);

  describe("POST /", () => {
    it("should create a client successfully", async () => {
      const clientPayload = {
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com",
        status: ClientStatusEnum.ACTIVE,
        details: {
          title: "Mr.",
          birthdate: "1990-01-01T00:00:00.000Z",
        },
      };

      const res = await app.request("/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientPayload),
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(201);
      expect(body.message).toBe("Client Created Successfully!");
      expect(body.client).toBeDefined();
      expect(mockCreateClientService).toHaveBeenCalledTimes(1);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });

    it("should return 400 for invalid client data", async () => {
      const invalidPayload = {
        firstName: "", // Invalid: empty string
        lastName: "Doe",
        email: "invalid-email", // Invalid: not a valid email
        status: "INVALID_STATUS", // Invalid: not in enum
        details: {
          birthdate: "invalid-date", // Invalid: not a valid ISO date
        },
      };

      const res = await app.request("/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidPayload),
      });

      expect(res.status).toBe(400);
      expect(mockCreateClientService).toHaveBeenCalledTimes(0);
    });

    it("should return 400 for missing required fields", async () => {
      const incompletePayload = {
        firstName: "John",
        // Missing lastName, email, status, details
      };

      const res = await app.request("/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(incompletePayload),
      });

      expect(res.status).toBe(400);
      expect(mockCreateClientService).toHaveBeenCalledTimes(0);
    });
  });

  describe("GET /", () => {
    it("should get all clients successfully", async () => {
      const res = await app.request("/?page=1&limit=24", {
        method: "GET",
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(200);
      expect(body.message).toBe("Clients retrieved successfully!");
      expect(body.clients).toBeDefined();
      expect(body.meta).toBeDefined();
      expect(mockGetAllClientsService).toHaveBeenCalledTimes(1);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });

    it("should get clients with search query", async () => {
      const res = await app.request("/?search=John&page=1&limit=10", {
        method: "GET",
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(200);
      expect(body.message).toBe("Clients retrieved successfully!");
      expect(mockGetAllClientsService).toHaveBeenCalledTimes(1);
    });

    it("should get clients with status filter", async () => {
      const res = await app.request("/?status=Active&page=1&limit=10", {
        method: "GET",
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(200);
      expect(body.message).toBe("Clients retrieved successfully!");
      expect(mockGetAllClientsService).toHaveBeenCalledTimes(1);
    });

    it("should use default pagination values", async () => {
      const res = await app.request("/", {
        method: "GET",
      });

      expect(res.status).toBe(200);
      expect(mockGetAllClientsService).toHaveBeenCalledTimes(1);
    });
  });

  describe("GET /:id", () => {
    it("should get client by id successfully", async () => {
      const clientId = "507f1f77bcf86cd799439012";
      const res = await app.request(`/${clientId}`, {
        method: "GET",
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(200);
      expect(body.message).toBe("Client Retrieved Successfully!");
      expect(body.client).toBeDefined();
      expect(mockGetClientOfUserByIdService).toHaveBeenCalledTimes(1);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });

    it("should return 400 for invalid client id format", async () => {
      const invalidId = "invalid-id";
      // Mock service to return 400 for invalid ID
      mockGetClientOfUserByIdService.mockImplementationOnce(
        async () =>
          ({
            status: 400,
            message: "Client not found with the given ID!",
            client: null,
          }) as any
      );

      const res = await app.request(`/${invalidId}`, {
        method: "GET",
      });

      expect(res.status).toBe(400);
      expect(mockGetClientOfUserByIdService).toHaveBeenCalledTimes(1);
    });
  });

  describe("PATCH /:id", () => {
    it("should update client successfully", async () => {
      const clientId = "507f1f77bcf86cd799439012";
      const updatePayload = {
        firstName: "Updated",
        lastName: "Name",
        status: ClientStatusEnum.INACTIVE,
      };

      const res = await app.request(`/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(200);
      expect(body.message).toBe("Client updated Successfully!");
      expect(body.client).toBeDefined();
      expect(mockUpdateClientService).toHaveBeenCalledTimes(1);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });

    it("should return 400 for invalid update data", async () => {
      const clientId = "507f1f77bcf86cd799439012";
      const invalidPayload = {
        firstName: "", // Invalid: empty string
        status: "INVALID_STATUS", // Invalid: not in enum
      };

      const res = await app.request(`/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidPayload),
      });

      expect(res.status).toBe(400);
      expect(mockUpdateClientService).toHaveBeenCalledTimes(0);
    });

    it("should return 400 for invalid client id", async () => {
      const invalidId = "invalid-id";
      const updatePayload = {
        firstName: "Updated",
        lastName: "Name",
        status: ClientStatusEnum.ACTIVE,
      };

      // Mock service to return 404 for invalid ID
      mockUpdateClientService.mockImplementationOnce(
        async () =>
          ({
            status: 404,
            message: "Client not Found!",
            client: null,
          }) as any
      );

      const res = await app.request(`/${invalidId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      expect(res.status).toBe(404);
      expect(mockUpdateClientService).toHaveBeenCalledTimes(1);
    });
  });

  describe("PATCH /details/:id", () => {
    it("should update client details successfully", async () => {
      const clientId = "507f1f77bcf86cd799439012";
      const updatePayload = {
        title: "Dr.",
        birthdate: "1985-05-15T00:00:00.000Z",
        ownCipher: "ABC123",
      };

      const res = await app.request(`/details/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(200);
      expect(body.message).toBe("Client Details updated Successfully!");
      expect(body.clientDetails).toBeDefined();
      expect(mockUpdateClientDetailsService).toHaveBeenCalledTimes(1);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });

    it("should return 400 for invalid client details data", async () => {
      const clientId = "507f1f77bcf86cd799439012";
      const invalidPayload = {
        title: "A".repeat(25), // Invalid: exceeds max length
        birthdate: "invalid-date", // Invalid: not a valid ISO date
      };

      const res = await app.request(`/details/${clientId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(invalidPayload),
      });

      expect(res.status).toBe(400);
      expect(mockUpdateClientDetailsService).toHaveBeenCalledTimes(0);
    });

    it("should return 400 for invalid client id", async () => {
      const invalidId = "invalid-id";
      const updatePayload = {
        title: "Dr.",
        birthdate: "1985-05-15T00:00:00.000Z",
      };

      // Mock service to return 404 for invalid ID
      mockUpdateClientDetailsService.mockImplementationOnce(
        async () =>
          ({
            status: 404,
            message: "Client not Found!",
            clientDetails: null,
          }) as any
      );

      const res = await app.request(`/details/${invalidId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatePayload),
      });

      expect(res.status).toBe(404);
      expect(mockUpdateClientDetailsService).toHaveBeenCalledTimes(1);
    });
  });

  describe("DELETE /:id", () => {
    it("should delete client successfully", async () => {
      const clientId = "507f1f77bcf86cd799439012";
      const res = await app.request(`/${clientId}`, {
        method: "DELETE",
      });

      const body = (await res.json()) as any;

      expect(res.status).toBe(204);
      expect(body.message).toBe("Client Deleted Successfully!");
      expect(mockDeleteClientService).toHaveBeenCalledTimes(1);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });

    it("should return 400 for invalid client id", async () => {
      const invalidId = "invalid-id";

      // Mock service to return 400 for invalid ID
      mockDeleteClientService.mockImplementationOnce(async () => ({
        status: 400,
        message: "Client Not Found!",
      }));

      const res = await app.request(`/${invalidId}`, {
        method: "DELETE",
      });

      expect(res.status).toBe(400);
      expect(mockDeleteClientService).toHaveBeenCalledTimes(1);
    });
  });

  describe("Authentication", () => {
    it("should require authentication for all routes", async () => {
      // Override mock to simulate unauthenticated request
      mockAuthenticateUser.mockImplementationOnce(async (c: any, next: any) => {
        c.status(401);
        return c.json({ message: "Unauthorized" });
      });

      const res = await app.request("/", {
        method: "GET",
      });

      expect(res.status).toBe(401);
      expect(mockAuthenticateUser).toHaveBeenCalledTimes(1);
    });
  });

  describe("Service Error Handling", () => {
    it("should handle service errors gracefully", async () => {
      // Override mock to simulate service error
      mockCreateClientService.mockImplementationOnce(async () => {
        throw new Error("Database connection failed");
      });

      const clientPayload = {
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com",
        status: ClientStatusEnum.ACTIVE,
        details: {
          title: "Mr.",
          birthdate: "1990-01-01T00:00:00.000Z",
        },
      };

      const res = await app.request("/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clientPayload),
      });

      expect(res.status).toBe(500);
      expect(mockCreateClientService).toHaveBeenCalledTimes(1);
    });
  });
});
