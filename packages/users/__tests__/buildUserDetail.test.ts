import { describe, it, expect } from "bun:test";
import { Types } from "mongoose";
import { buildUserDetail } from "../src/utils/buildUserDetail";
import type { User } from "../src/models/user";

describe("buildUserDetail", () => {
  it("should set user and type from User object", () => {
    const user = {
      _id: new Types.ObjectId(),
      type: "person" as const,
    };

    const result = buildUserDetail(user, {
      firstName: "John",
      lastName: "Doe",
    });

    expect(result.user).toEqual(user._id);
    expect(result.type).toBe("person");
    expect(result.firstName).toBe("John");
    expect(result.lastName).toBe("Doe");
  });

  it("should normalize customFields to empty object if not provided", () => {
    const user = {
      _id: new Types.ObjectId(),
      type: "company" as const,
    };

    const result = buildUserDetail(user, {
      companyName: "Acme Corp",
    });

    expect(result.customFields).toEqual({});
  });

  it("should preserve customFields if provided", () => {
    const user = {
      _id: new Types.ObjectId(),
      type: "person" as const,
    };

    const customFields = {
      customKey: "customValue",
      anotherKey: 123,
    };

    const result = buildUserDetail(user, {
      firstName: "John",
      customFields,
    });

    expect(result.customFields).toEqual(customFields);
  });

  it("should override user and type even if provided in data", () => {
    const user = {
      _id: new Types.ObjectId(),
      type: "person" as const,
    };

    const wrongUser = new Types.ObjectId();
    const result = buildUserDetail(user, {
      user: wrongUser,
      type: "company",
      firstName: "John",
    });

    // Should use user from parameter, not from data
    expect(result.user).toEqual(user._id);
    expect(result.type).toBe("person");
    expect(result.firstName).toBe("John");
  });

  it("should handle all profile fields", () => {
    const user = {
      _id: new Types.ObjectId(),
      type: "person" as const,
    };

    const result = buildUserDetail(user, {
      title: "Mr.",
      firstName: "John",
      lastName: "Doe",
      phone: "+1234567890",
      website: "https://example.com",
      address: {
        streetAndHouseNumber: "123 Main St",
        postcode: "12345",
        city: "New York",
        country: "USA",
      },
      dob: new Date("1990-01-01"),
    });

    expect(result.title).toBe("Mr.");
    expect(result.firstName).toBe("John");
    expect(result.lastName).toBe("Doe");
    expect(result.phone).toBe("+1234567890");
    expect(result.website).toBe("https://example.com");
    expect(result.address?.city).toBe("New York");
    expect(result.dob).toBeInstanceOf(Date);
  });
});

