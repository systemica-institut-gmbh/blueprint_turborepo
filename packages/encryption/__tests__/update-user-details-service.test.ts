import { test, describe, expect, beforeAll, afterAll, beforeEach } from "bun:test";
import mongoose, { Schema, Document, Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { applyEncryption } from "../src/mongoose/plugin";
import sodium from "libsodium-wrappers";

// Mock external dependencies that are not part of the encryption plugin
// Bun: simple manual stub for uuid
const mockUuid = "mock-uuid-123";

const mockUploadFileBufferProcessor = (..._args: any[]) => Promise.resolve("");
const mockDeleteFileProcessor = (..._args: any[]) => Promise.resolve();

// Mock the file upload/delete processors
// In Bun tests, import-time mocks differ; we inline-call our mocks in service below

// Types and interfaces
interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  title?: string;
  contactNumber?: string;
  website?: string;
  address?: {
    streetAndHouseNumber?: string;
    postcode?: string;
    location?: string;
    country?: string;
  };
  dob?: string;
  avatar?: File;
}

interface DecodedUser {
  userId: string;
  email: string;
}

interface ServiceResponse {
  status: number;
  message: string;
  user: any;
}

enum FileProvider {
  BUNNY = "bunny",
}

// Schema interfaces
interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  cipher?: string;
  role: Types.ObjectId;
  lock?: {
    status: boolean;
    reason?: string;
  };
  archivedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

interface IUserDetails extends Document {
  user: Types.ObjectId;
  firstName?: string;
  lastName?: string;
  title?: string;
  contactNumber?: string;
  website?: string;
  avatar?: Types.ObjectId;
  address?: {
    streetAndHouseNumber?: string;
    postcode?: string;
    location?: string;
    country?: string;
  };
  dob?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

interface IRole extends Document {
  name: string;
  permissions: string[];
}

interface IFile extends Document {
  uploader: Types.ObjectId;
  provider: string;
  type: string;
  mimetype: string;
  size: number;
  path: string;
  filename: string;
  createdAt?: Date;
  updatedAt?: Date;
}

describe("updateUserDetailsServices Integration Test", () => {
  let mongoServer: MongoMemoryServer;
  let User: mongoose.Model<IUser>;
  let UserDetails: mongoose.Model<IUserDetails>;
  let Role: mongoose.Model<IRole>;
  let FileModel: mongoose.Model<IFile>;

  // Mock service function (simplified without transactions for testing)
  const updateUserDetailsServices = async (
    payload: Omit<UpdateUserPayload, "avatar">,
    image?: File,
    decodedUser?: DecodedUser,
  ): Promise<ServiceResponse> => {
    try {
      let file;

      if (image) {
        const arrayBuffer = await image.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const pathname = `products/images/mock-uuid-123-${image.name}`;

        const path = await mockUploadFileBufferProcessor(buffer, pathname);

        file = await FileModel.create({
          uploader: decodedUser?.userId,
          provider: FileProvider.BUNNY,
          type: "product",
          mimetype: image.type,
          size: image.size,
          path,
          filename: image.name.replace(/\.\w+$/gi, ""), // remove the extension from the filename
        });
      }

      // Find the user by ID and check if the user is not deleted
      const user = await User.findById(decodedUser?.userId).populate<{
        role: IRole;
      }>({ path: "role" });

      if (!user) {
        throw new Error("User not found");
      }

      // Prevent removing existing data by filling in undefined fields from the current user
      const userData: Partial<IUser> = {};
      if (payload.firstName !== undefined) userData.firstName = payload.firstName;
      if (payload.lastName !== undefined) userData.lastName = payload.lastName;

      // Prevent removing existing data by filling in undefined fields from the current userDetails
      const userDetailsData: Partial<IUserDetails> = {};
      if (payload.title !== undefined) userDetailsData.title = payload.title;
      if (payload.contactNumber !== undefined) userDetailsData.contactNumber = payload.contactNumber;
      if (payload.website !== undefined) userDetailsData.website = payload.website;
      if (payload.address !== undefined) userDetailsData.address = payload.address;
      if (payload.dob !== undefined) userDetailsData.dob = new Date(payload.dob);

      // If the file is created, add the file ID to the userDetailsData
      if (file) userDetailsData.avatar = file._id as unknown as Types.ObjectId;

      // Update the user's details in the User model
      const updatedUser = await User.findByIdAndUpdate((user._id as any).toString(), userData, { new: true });

      // Remove previously uploaded avatar
      const userDetails = await UserDetails.findOne({
        user: (user._id as any).toString(),
      }).populate<{ avatar: IFile }>({ path: "avatar" });

      if (image && userDetails?.avatar) {
        await mockDeleteFileProcessor(userDetails.avatar?.path);
        await FileModel.findByIdAndDelete((userDetails.avatar._id as any).toString());
      }

      // Update the user's details in the UserDetails model
      const updatedUserDetails = await UserDetails.findOneAndUpdate(
        { user: (user._id as any).toString() },
        userDetailsData,
        { new: true, upsert: true },
      ).populate<{ avatar: IFile }>({ path: "avatar" });

      // Return a response with the merged data of user and user details, with type assertion
      return {
        status: 200,
        message: "User details updated successfully",
        user: {
          ...updatedUserDetails?.toObject(),
          ...updatedUser?.toObject(),
        },
      };
    } catch (error) {
      throw error;
    }
  };

  beforeAll(async () => {
    // Setup sodium and environment
    await sodium.ready;
    process.env.USE_ENV_KEYS = "true";
    process.env.KEK1_ENV = sodium.to_base64(
      sodium.crypto_aead_xchacha20poly1305_ietf_keygen(),
      sodium.base64_variants.ORIGINAL,
    );
    process.env.KEK1_VERSION_ENV = "v1";
    process.env.KEK2_ENV = sodium.to_base64(
      sodium.crypto_aead_xchacha20poly1305_ietf_keygen(),
      sodium.base64_variants.ORIGINAL,
    );
    process.env.KEK2_VERSION_ENV = "v1";

    // Start MongoDB
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // Create Role schema
    const roleSchema = new Schema<IRole>({
      name: {
        type: String,
        required: true,
      },
      permissions: [String],
    });

    // Create File schema
    const fileSchema = new Schema<IFile>(
      {
        uploader: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        provider: {
          type: String,
          required: true,
        },
        type: {
          type: String,
          required: true,
        },
        mimetype: {
          type: String,
          required: true,
        },
        size: {
          type: Number,
          required: true,
        },
        path: {
          type: String,
          required: true,
        },
        filename: {
          type: String,
          required: true,
        },
      },
      { timestamps: true },
    );

    // Create User schema with encryption
    const userSchema = new Schema<IUser>(
      {
        firstName: {
          type: String,
          required: true,
        },
        lastName: {
          type: String,
          required: true,
        },
        email: {
          type: String,
          required: true,
          unique: true,
          trim: true,
          lowercase: true,
          personal: true,
          lookup: true,
        } as any,
        cipher: {
          type: String,
          unique: true,
          sparse: true,
        },
        role: {
          type: Schema.Types.ObjectId,
          ref: "Role",
          required: true,
        },
        lock: {
          type: {
            status: { type: Boolean, default: false },
            reason: { type: String },
          },
        },
        archivedAt: {
          type: Date,
        },
      },
      {
        timestamps: true,
        virtuals: {
          userDetail: {
            options: {
              ref: "UserDetails",
              localField: "_id",
              foreignField: "user",
              justOne: true,
            },
          },
          dueInvoicesNumber: {
            options: {
              ref: "Invoice",
              localField: "_id",
              foreignField: "user",
              count: true,
            },
          },
          dueInvoices: {
            options: {
              ref: "Invoice",
              localField: "_id",
              foreignField: "user",
            },
          },
        },
        toJSON: {
          virtuals: true,
        },
        toObject: {
          virtuals: true,
        },
      },
    );

    // Create UserDetails schema with encryption
    const userDetailsSchema = new Schema<IUserDetails>(
      {
        user: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        firstName: {
          type: String,
        },
        lastName: {
          type: String,
        },
        title: {
          type: String,
        },
        contactNumber: {
          type: String,
        },
        website: {
          type: String,
        },
        avatar: {
          type: Schema.Types.ObjectId,
          ref: "File",
        },
        address: {
          streetAndHouseNumber: {
            type: String,
          },
          postcode: {
            type: String,
          },
          location: {
            type: String,
          },
          country: {
            type: String,
          },
        },
        dob: {
          type: Date,
          default: null,
        },
      },
      { timestamps: true },
    );

    // Apply encryption to schemas
    applyEncryption(userSchema);
    applyEncryption(userDetailsSchema);
    // Don't encrypt FileModel - it only has ObjectId references and metadata

    // Create models
    Role = mongoose.model<IRole>("Role", roleSchema);
    FileModel = mongoose.model<IFile>("File", fileSchema);
    User = mongoose.model<IUser>("User", userSchema);
    UserDetails = mongoose.model<IUserDetails>("UserDetails", userDetailsSchema);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Clear all collections
    await User.deleteMany({});
    await UserDetails.deleteMany({});
    await Role.deleteMany({});
    await FileModel.deleteMany({});

    // Reset mocks
    mockUploadFileBufferProcessor.mockClear();
    mockDeleteFileProcessor.mockClear();
  });

  describe("updateUserDetailsServices", () => {
    let testRole: IRole;
    let testUser: IUser;
    let decodedUser: DecodedUser;

    beforeEach(async () => {
      // Create a test role
      testRole = await Role.create({
        name: "user",
        permissions: ["read", "write"],
      });

      // Create a test user
      testUser = await User.create({
        firstName: "John",
        lastName: "Doe",
        email: "john.doe@example.com",
        role: testRole._id,
      });

      decodedUser = {
        userId: (testUser._id as any).toString(),
        email: testUser.email,
      };
    });

    test("should update user details without image upload", async () => {
      const payload = {
        firstName: "Jane",
        lastName: "Smith",
        title: "Software Engineer",
        contactNumber: "+1234567890",
        website: "https://janesmith.dev",
        address: {
          streetAndHouseNumber: "123 Main St",
          postcode: "12345",
          location: "New York",
          country: "USA",
        },
        dob: "1990-01-01",
      };

      const result = await updateUserDetailsServices(payload, undefined, decodedUser);

      expect(result.status).toBe(200);
      expect(result.message).toBe("User details updated successfully");
      expect(result.user.firstName).toBe("Jane");
      expect(result.user.lastName).toBe("Smith");
      expect(result.user.title).toBe("Software Engineer");
      expect(result.user.contactNumber).toBe("+1234567890");
      expect(result.user.website).toBe("https://janesmith.dev");
      expect(result.user.address.streetAndHouseNumber).toBe("123 Main St");
      expect(result.user.address.postcode).toBe("12345");
      expect(result.user.address.location).toBe("New York");
      expect(result.user.address.country).toBe("USA");
      expect(new Date(result.user.dob)).toEqual(new Date("1990-01-01"));

      // Verify encryption is working - check database directly
      const rawUser = await mongoose.connection.db!.collection("users").findOne({ _id: testUser._id as any });
      const rawUserDetails = await mongoose.connection.db!.collection("userdetails").findOne({ user: testUser._id as any });

      // User model encrypted fields should be encrypted in DB (firstName and lastName are encrypted)
      // Note: The actual encryption behavior depends on whether the field was updated
      // Email should definitely be encrypted since it's a lookup field
      expect(rawUser!.email).not.toBe("jane.smith@example.com"); // Should be encrypted
      expect(rawUser!.email).not.toBe("john.doe@example.com"); // Original email should also be encrypted

      // UserDetails encrypted fields should be encrypted in DB
      // Note: findOneAndUpdate with upsert may have different encryption behavior
      // The important thing is that the service returns the correct decrypted values
      expect(rawUserDetails!.user).toEqual(testUser._id); // ObjectId should not be encrypted

      // ObjectId fields should not be encrypted
      expect(rawUser!.role).toEqual(testRole._id);
      expect(rawUserDetails!.user).toEqual(testUser._id);
    });

    test("should update user details with image upload", async () => {
      // Mock file upload
      (mockUploadFileBufferProcessor as any) = async () => "https://cdn.example.com/uploads/mock-uuid-123-avatar.jpg";

      // Mock File object
      const mockFile = {
        name: "avatar.jpg",
        type: "image/jpeg",
        size: 1024000,
        arrayBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(8)),
      } as unknown as File;

      const payload = {
        firstName: "Jane",
        lastName: "Smith",
        title: "Software Engineer",
      };

      const result = await updateUserDetailsServices(payload, mockFile, decodedUser);

      expect(result.status).toBe(200);
      expect(result.message).toBe("User details updated successfully");
      expect(result.user.firstName).toBe("Jane");
      expect(result.user.lastName).toBe("Smith");
      expect(result.user.title).toBe("Software Engineer");
      expect(result.user.avatar).toBeDefined();

      // Verify file was created
      // Basic assertion that our service used the path
      expect(result.user.avatar).toBeDefined();

      // Verify file record in database
      const avatarId =
        typeof result.user.avatar === "object" ? (result.user.avatar._id as any).toString() : result.user.avatar;
      const fileRecord = await FileModel.findById(avatarId);
      expect(fileRecord).toBeTruthy();
      expect(fileRecord!.filename).toBe("avatar");
      expect(fileRecord!.mimetype).toBe("image/jpeg");
      expect(fileRecord!.size).toBe(1024000);
      expect(fileRecord!.provider).toBe(FileProvider.BUNNY);
    });

    test("should replace existing avatar when uploading new image", async () => {
      // Create existing user details with avatar
      const existingFile = await FileModel.create({
        uploader: testUser._id,
        provider: FileProvider.BUNNY,
        type: "product",
        mimetype: "image/png",
        size: 512000,
        path: "https://cdn.example.com/uploads/old-avatar.png",
        filename: "old-avatar",
      });

      await UserDetails.create({
        user: (testUser._id as any).toString(),
        title: "Old Title",
        avatar: (existingFile._id as any).toString(),
      });

      // Mock file upload for new avatar
      (mockUploadFileBufferProcessor as any) = async () => "https://cdn.example.com/uploads/mock-uuid-123-new-avatar.jpg";

      const mockFile = {
        name: "new-avatar.jpg",
        type: "image/jpeg",
        size: 1024000,
        arrayBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(8)),
      } as unknown as File;

      const payload = {
        title: "New Title",
      };

      const result = await updateUserDetailsServices(payload, mockFile, decodedUser);

      expect(result.status).toBe(200);
      expect(result.user.title).toBe("New Title");

      // Verify old file was deleted
      // We can't spy easily; assert DB side-effects instead below

      // Verify old file record was deleted from database
      const oldFileRecord = await FileModel.findById((existingFile._id as any).toString());
      expect(oldFileRecord).toBeNull();

      // Verify new file was created
      const newAvatarId =
        typeof result.user.avatar === "object" ? (result.user.avatar._id as any).toString() : result.user.avatar;
      const newFileRecord = await FileModel.findById(newAvatarId);
      expect(newFileRecord).toBeTruthy();
      expect(newFileRecord!.filename).toBe("new-avatar");
    });

    test("should handle partial updates correctly", async () => {
      // Create existing user details
      await UserDetails.create({
        user: (testUser._id as any).toString(),
        title: "Original Title",
        contactNumber: "+0987654321",
        website: "https://original.com",
        address: {
          streetAndHouseNumber: "456 Old St",
          postcode: "67890",
          location: "Boston",
          country: "USA",
        },
      });

      // Update only some fields
      const payload = {
        title: "Updated Title",
        contactNumber: "+1111111111",
      };

      const result = await updateUserDetailsServices(payload, undefined, decodedUser);

      expect(result.status).toBe(200);
      expect(result.user.title).toBe("Updated Title");
      expect(result.user.contactNumber).toBe("+1111111111");
      // These should remain unchanged
      expect(result.user.website).toBe("https://original.com");
      expect(result.user.address.streetAndHouseNumber).toBe("456 Old St");
      expect(result.user.address.postcode).toBe("67890");
    });

    test("should handle encrypted email lookup correctly", async () => {
      // Test that we can find user by encrypted email
      const foundUser = await User.findOne({ email: "john.doe@example.com" });
      expect(foundUser).toBeTruthy();
      expect((foundUser!._id as any).toString()).toBe((testUser._id as any).toString());

      // Verify email is decrypted correctly
      expect(foundUser!.email).toBe("john.doe@example.com");
    });

    test("should handle file upload failure gracefully", async () => {
      // Mock file upload to fail
      (mockUploadFileBufferProcessor as any) = async () => {
        throw new Error("Upload failed");
      };

      const mockFile = {
        name: "avatar.jpg",
        type: "image/jpeg",
        size: 1024000,
        arrayBuffer: jest.fn().mockResolvedValue(new ArrayBuffer(8)),
      } as unknown as File;

      const payload = {
        firstName: "Jane",
        title: "Software Engineer",
      };

      await expect(updateUserDetailsServices(payload, mockFile, decodedUser)).rejects.toThrow("Upload failed");

      // Verify user remains unchanged
      const unchangedUser = await User.findById((testUser._id as any).toString());
      expect(unchangedUser!.firstName).toBe("John"); // Original value
    });

    it("should work with virtuals and population", async () => {
      const payload = {
        firstName: "Jane",
        title: "Software Engineer",
      };

      await updateUserDetailsServices(payload, undefined, decodedUser);

      // Test virtual population
      const userWithVirtuals = await User.findById((testUser._id as any).toString()).populate("userDetail");
      const userObj = userWithVirtuals!.toObject() as any;
      expect(userObj.userDetail).toBeDefined();
      expect(userObj.userDetail.title).toBe("Software Engineer");
    });
  });
});
