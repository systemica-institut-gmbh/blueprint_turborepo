import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import mongoose from "mongoose";
import { User } from "../src/models/user";
import { UserDetails } from "../src/models/userDetails";
import { Role } from "@repo/auth/models/role";

describe("UserDetails Model", () => {
  let testRoleId: mongoose.Types.ObjectId;
  let testUserId: mongoose.Types.ObjectId;

  beforeEach(async () => {
    // Connect to test database if not already connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/test");
    }

    // Clean up collections
    await User.deleteMany({});
    await UserDetails.deleteMany({});
    await Role.deleteMany({});

    // Create a test role
    const role = await Role.create({
      roleName: "Test User",
      roleType: 1,
    });
    testRoleId = role._id;

    // Create a test user
    const user = await User.create({
      email: "test@example.com",
      type: "person",
      role: testRoleId,
    });
    testUserId = user._id;
  });

  afterEach(async () => {
    await User.deleteMany({});
    await UserDetails.deleteMany({});
    await Role.deleteMany({});
  });

  it("should create UserDetails with required fields", async () => {
    const userDetails = await UserDetails.create({
      user: testUserId,
      type: "person",
      firstName: "John",
      lastName: "Doe",
    });

    expect(userDetails.user).toEqual(testUserId);
    expect(userDetails.type).toBe("person");
    expect(userDetails.firstName).toBe("John");
    expect(userDetails.lastName).toBe("Doe");
  });

  it("should enforce unique user constraint", async () => {
    await UserDetails.create({
      user: testUserId,
      type: "person",
      firstName: "John",
    });

    await expect(
      UserDetails.create({
        user: testUserId,
        type: "person",
        firstName: "Jane",
      }),
    ).rejects.toThrow();
  });

  it("should sync type from User on create", async () => {
    const user = await User.create({
      email: "sync@example.com",
      type: "company",
      role: testRoleId,
    });

    const userDetails = await UserDetails.create({
      user: user._id,
      type: "person", // This should be overridden
      companyName: "Acme Corp",
    });

    // Type should be synced from User
    expect(userDetails.type).toBe("company");
  });

  it("should support person fields", async () => {
    const userDetails = await UserDetails.create({
      user: testUserId,
      type: "person",
      title: "Mr.",
      firstName: "John",
      lastName: "Doe",
      taxId: "123-45-6789",
      dob: new Date("1990-01-01"),
    });

    expect(userDetails.title).toBe("Mr.");
    expect(userDetails.firstName).toBe("John");
    expect(userDetails.lastName).toBe("Doe");
    expect(userDetails.taxId).toBe("123-45-6789");
    expect(userDetails.dob).toBeInstanceOf(Date);
  });

  it("should support company fields", async () => {
    const companyUser = await User.create({
      email: "company@example.com",
      type: "company",
      role: testRoleId,
    });

    const userDetails = await UserDetails.create({
      user: companyUser._id,
      type: "company",
      companyName: "Acme Corp",
      legalName: "Acme Corporation Inc.",
      vatId: "VAT123456",
    });

    expect(userDetails.companyName).toBe("Acme Corp");
    expect(userDetails.legalName).toBe("Acme Corporation Inc.");
    expect(userDetails.vatId).toBe("VAT123456");
  });

  it("should support shared profile fields", async () => {
    const userDetails = await UserDetails.create({
      user: testUserId,
      type: "person",
      phone: "+1234567890",
      website: "https://example.com",
      address: {
        streetAndHouseNumber: "123 Main St",
        postcode: "12345",
        city: "New York",
        country: "USA",
      },
    });

    expect(userDetails.phone).toBe("+1234567890");
    expect(userDetails.website).toBe("https://example.com");
    expect(userDetails.address?.city).toBe("New York");
    expect(userDetails.address?.country).toBe("USA");
  });

  it("should support customFields", async () => {
    const customFields = new Map();
    customFields.set("customKey", "customValue");
    customFields.set("numberKey", 123);

    const userDetails = await UserDetails.create({
      user: testUserId,
      type: "person",
      customFields,
    });

    expect(userDetails.customFields.get("customKey")).toBe("customValue");
    expect(userDetails.customFields.get("numberKey")).toBe(123);
  });

  it("should have data retention plugin methods", async () => {
    const userDetails = await UserDetails.create({
      user: testUserId,
      type: "person",
      firstName: "John",
    });

    expect(typeof userDetails.softDelete).toBe("function");
    expect(typeof userDetails.restore).toBe("function");
    expect(typeof userDetails.archive).toBe("function");
    expect(typeof userDetails.isArchived).toBe("function");
    expect(typeof userDetails.isDeleted).toBe("function");
  });
});

