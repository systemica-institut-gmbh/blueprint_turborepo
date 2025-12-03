import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import mongoose from "mongoose";
import { User } from "../src/models/user";
import { UserDetails } from "../src/models/userDetails";
import { Role } from "@repo/auth/models/role";

describe("User Model", () => {
  let testRoleId: mongoose.Types.ObjectId;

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
  });

  afterEach(async () => {
    await User.deleteMany({});
    await UserDetails.deleteMany({});
    await Role.deleteMany({});
  });

  it("should create a user with required fields", async () => {
    const user = await User.create({
      email: "test@example.com",
      type: "person",
      role: testRoleId,
    });

    expect(user.email).toBe("test@example.com");
    expect(user.type).toBe("person");
    expect(user.role).toEqual(testRoleId);
    expect(user._id).toBeDefined();
  });

  it("should enforce unique email constraint", async () => {
    await User.create({
      email: "duplicate@example.com",
      type: "person",
      role: testRoleId,
    });

    await expect(
      User.create({
        email: "duplicate@example.com",
        type: "person",
        role: testRoleId,
      }),
    ).rejects.toThrow();
  });

  it("should default type to person if not provided", async () => {
    const user = await User.create({
      email: "default@example.com",
      role: testRoleId,
    });

    expect(user.type).toBe("person");
  });

  it("should sync type to UserDetails when User.type changes", async () => {
    const user = await User.create({
      email: "sync@example.com",
      type: "person",
      role: testRoleId,
    });

    await UserDetails.create({
      user: user._id,
      type: "person",
      firstName: "John",
      lastName: "Doe",
    });

    // Update user type
    user.type = "company";
    await user.save();

    // Check that UserDetails type was synced
    const userDetails = await UserDetails.findOne({ user: user._id });
    expect(userDetails?.type).toBe("company");
  });

  it("should cascade status changes to UserDetails", async () => {
    const user = await User.create({
      email: "cascade@example.com",
      type: "person",
      role: testRoleId,
    });

    await UserDetails.create({
      user: user._id,
      type: "person",
      firstName: "John",
    });

    // Soft delete user
    await user.softDelete();

    // Check that UserDetails status was updated
    const userDetails = await UserDetails.findOne({ user: user._id });
    expect(userDetails?.status).toBe("deleted");
    expect(userDetails?.deletedAt).toBeDefined();
  });

  it("should have data retention plugin methods", async () => {
    const user = await User.create({
      email: "plugin@example.com",
      type: "person",
      role: testRoleId,
    });

    expect(typeof user.softDelete).toBe("function");
    expect(typeof user.restore).toBe("function");
    expect(typeof user.archive).toBe("function");
    expect(typeof user.isArchived).toBe("function");
    expect(typeof user.isDeleted).toBe("function");
  });
});

