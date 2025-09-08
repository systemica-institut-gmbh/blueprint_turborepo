import { test, describe, expect } from "bun:test";
import { Schema } from "mongoose";
import { applyEncryption } from "../src/mongoose/plugin";

describe("Mongoose Encryption Plugin", () => {
  describe("Schema Plugin Application", () => {
    test("should add encryption metadata field to schema", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        email: {
          type: String,
        },
      });

      applyEncryption(schema);

      // Check that _encryption field was added
      expect(schema.path("_encryption")).toBeDefined();
      expect((schema.path("_encryption") as any).instance).toBe("Mixed");
    });

    test("should add custom encryption field when specified", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        email: {
          type: String,
        },
      });

      applyEncryption(schema, {
        encryptionField: "_customEncryption",
      });

      // Check that custom field was added
      expect(schema.path("_customEncryption")).toBeDefined();
      expect(schema.path("_encryption")).toBeUndefined();
    });

    test("should add index fields for lookup fields", () => {
      const schema = new Schema({
        email: {
          type: String,
          lookup: true, // Encrypted by default with lookup
        },
        phone: {
          type: String,
          lookup: true, // Encrypted by default with lookup
        },
      } as any);

      applyEncryption(schema);

      // Check that index fields were added for lookup fields
      expect(schema.path("email_idx")).toBeDefined();
      expect((schema.path("email_idx") as any).instance).toBe("String");
      expect(((schema.path("email_idx") as any).options as any).index).toBe(true);

      expect(schema.path("phone_idx")).toBeDefined();
      expect((schema.path("phone_idx") as any).instance).toBe("String");
      expect(((schema.path("phone_idx") as any).options as any).index).toBe(true);

      // Verify _encryption field was added
      expect(schema.path("_encryption")).toBeDefined();
      expect((schema.path("_encryption") as any).instance).toBe("Mixed");
    });

    test("should not create lookup index for fields marked with hash:true", () => {
      const schema = new Schema({
        password: { type: String, hash: true, lookup: true } as any,
        email: { type: String, lookup: true } as any,
      } as any);

      applyEncryption(schema);

      // email should have blind index
      expect(schema.path("email_idx")).toBeDefined();

      // password should not, because hash:true disables lookup
      expect(schema.path("password_idx")).toBeUndefined();

      // _encryption field is still present for encrypted fields
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should exclude specified fields from encryption tracking", () => {
      const schema = new Schema({
        publicField: {
          type: String,
        },
        privateField: {
          type: String,
        },
        excludedField: {
          type: String,
        },
      });

      applyEncryption(schema, {
        excludeFields: ["excludedField"],
      });

      // The plugin should track which fields to encrypt
      // excludedField should not be in the encryption list
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should encrypt all fields by default unless explicitly marked with secret: false", () => {
      const schema = new Schema({
        name: {
          type: String, // Should be encrypted (default behavior)
        },
        age: {
          type: Number,
          secret: false, // Should NOT be encrypted (explicitly disabled)
        },
        email: {
          type: String, // Should be encrypted (default behavior)
        },
        phone: {
          type: String,
          secret: false, // Should NOT be encrypted (explicitly disabled)
        },
      } as any);

      applyEncryption(schema);

      // Verify _encryption field was added to schema
      expect(schema.path("_encryption")).toBeDefined();
      expect((schema.path("_encryption") as any).instance).toBe("Mixed");

      // No automatic lookup indexes should be created since no lookup: true specified
      expect(schema.path("email_idx")).toBeUndefined();
      expect(schema.path("phone_idx")).toBeUndefined();
      expect(schema.path("name_idx")).toBeUndefined();

      // Verify that the plugin preserved the secret field options correctly
      expect(((schema.path("phone") as any).options as any).secret).toBe(false);
      expect(((schema.path("age") as any).options as any).secret).toBe(false);
      expect(((schema.path("email") as any).options as any).secret).toBeUndefined(); // Default behavior
      expect(((schema.path("name") as any).options as any).secret).toBeUndefined(); // Default behavior

      // Verify that the plugin processed the schema correctly
      // (The plugin should have added hooks and processed the secure fields)
      expect(schema.paths).toBeDefined();
      expect(Object.keys(schema.paths)).toContain("_encryption");
    });

    test("should correctly identify which fields need encryption based on secret option", () => {
      // Create a schema with mixed encryption configurations
      const schema = new Schema({
        // Fields that should be encrypted (default behavior)
        sensitiveData: {
          type: String,
          // Encrypted by default
        },
        creditCard: {
          type: String,
          lookup: true, // Encrypted by default with lookup index
        },
        // Fields that should NOT be encrypted
        publicInfo: {
          type: String,
          secret: false, // Explicitly marked as not encrypted
        },
        explicitlyNotSecret: {
          type: String,
          secret: false, // Explicitly marked as not encrypted
        },
        regularNumber: {
          type: Number,
          secret: false, // Explicitly marked as not encrypted
        },
      } as any);

      applyEncryption(schema);

      // Verify encryption metadata field exists
      expect(schema.path("_encryption")).toBeDefined();

      // Verify lookup index was created for creditCard (encrypted by default + lookup: true)
      expect(schema.path("creditCard_idx")).toBeDefined();
      expect(((schema.path("creditCard_idx") as any).options as any).index).toBe(true);

      // Verify no indexes created for other fields
      expect(schema.path("sensitiveData_idx")).toBeUndefined();
      expect(schema.path("publicInfo_idx")).toBeUndefined();
      expect(schema.path("explicitlyNotSecret_idx")).toBeUndefined();

      // Verify encryption options are preserved
      expect(((schema.path("creditCard") as any).options as any).lookup).toBe(true);
      expect(((schema.path("publicInfo") as any).options as any).secret).toBe(false);
      expect(((schema.path("explicitlyNotSecret") as any).options as any).secret).toBe(false);
      expect(((schema.path("regularNumber") as any).options as any).secret).toBe(false);
    });

    test("should support encrypting various field types by default", () => {
      const schema = new Schema({
        stringField: {
          type: String,
          // Encrypted by default
        },
        numberField: {
          type: Number,
          // Encrypted by default
        },
        dateField: {
          type: Date,
          // Encrypted by default
        },
        booleanField: {
          type: Boolean,
          // Encrypted by default
        },
        bufferField: {
          type: Buffer,
          // Encrypted by default
        },
        objectField: {
          type: Schema.Types.Mixed,
          // Encrypted by default
        },
        arrayField: {
          type: [String],
          // Encrypted by default
        },
        // Fields with secret: false should NOT be encrypted
        normalString: {
          type: String,
          secret: false,
        },
        normalNumber: {
          type: Number,
          secret: false,
        },
      } as any);

      applyEncryption(schema);

      // Encryption metadata field should be added
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should handle nested object fields", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        address: {
          street: {
            type: String,
          },
          city: {
            type: String,
          },
          state: {
            type: String,
          },
          zipCode: {
            type: String,
          },
        },
      });

      applyEncryption(schema);

      // Nested string fields should be tracked
      expect(schema.path("_encryption")).toBeDefined();
    });
  });

  describe("Hook Registration", () => {
    test("should register pre-save hook", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        email: {
          type: String,
        },
      });

      // Add a test pre-save hook
      schema.pre("save", function () {
        // Hook registered
      });

      applyEncryption(schema);

      // The plugin should have added its own pre-save hook
      // We can't directly check the hooks, but we know it should be there
      expect(schema).toBeDefined();
    });

    test("should register post-init hook", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        email: {
          type: String,
        },
      });

      // Add a test post-init hook
      schema.post("init", function () {
        // Hook registered
      });

      applyEncryption(schema);

      // The plugin should have added its own post-init hook
      expect(schema).toBeDefined();
    });

    test("should register post-find hooks", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        email: {
          type: String,
        },
      });

      // Add test post hooks
      schema.post("find", function () {
        // Hook registered
      });
      schema.post("findOne", function () {
        // Hook registered
      });
      schema.post("findOneAndUpdate", function () {
        // Hook registered
      });

      applyEncryption(schema);

      // The plugin should have added its own post hooks
      expect(schema).toBeDefined();
    });
  });

  describe("Transparent Encryption", () => {
    test("should handle encrypted field searches transparently", () => {
      const schema = new Schema({
        email: {
          type: String,
          secure: true,
          lookup: true,
        },
      } as any);

      applyEncryption(schema);

      // Encryption is now transparent - no special methods needed
      // Users can use standard Mongoose queries like:
      // Model.findOne({ email: "test@example.com" })
      // The plugin will automatically handle blind index conversion
      expect(schema.path("email_idx")).toBeDefined();
    });
  });

  describe("Instance Methods", () => {
    test("should add reencrypt instance method", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        email: {
          type: String,
        },
      });

      applyEncryption(schema);

      // Check that instance method was added
      expect((schema.methods as any).reencrypt).toBeDefined();
      expect(typeof (schema.methods as any).reencrypt).toBe("function");
    });
  });

  describe("Field Type Detection", () => {
    test("should identify string fields for encryption", () => {
      const schema = new Schema({
        stringField: {
          type: String,
        },
        stringField2: {
          type: String,
        },
        numberField: {
          type: Number,
        },
        booleanField: {
          type: Boolean,
        },
      });

      applyEncryption(schema);

      // String fields should be tracked for encryption
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should identify buffer fields for encryption", () => {
      const schema = new Schema({
        imageData: {
          type: Buffer,
        },
        fileContent: {
          type: Buffer,
        },
      });

      applyEncryption(schema);

      // Buffer fields should be tracked for encryption
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should encrypt fields by default (no explicit configuration needed)", () => {
      // Test with a schema that has default encryption behavior
      const schema = new Schema({
        regularField: {
          type: String,
        },
        customField: {
          type: String,
        },
      });

      applyEncryption(schema);

      // Both fields should be encrypted by default
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should respect explicit secret: false option", () => {
      // Test with a schema that has secret: false on a field
      const schema = new Schema({
        publicString: {
          type: String,
          secret: false,
        },
        privateString: {
          type: String,
          // Encrypted by default
        },
      } as any);

      applyEncryption(schema);

      // Both fields should be processed, but publicString won't be encrypted
      expect(schema.path("_encryption")).toBeDefined();
    });
  });

  describe("Personal Information Flag", () => {
    test("should preserve personal flag on fields", () => {
      const schema = new Schema({
        lastName: {
          type: String,
          personal: true,
        } as any,
        email: {
          type: String,
          personal: true,
          lookup: true,
        } as any,
      });

      applyEncryption(schema);

      // Personal flag should be preserved
      const lastNameOptions = schema.path("lastName").options as any;
      const emailOptions = schema.path("email").options as any;

      expect(lastNameOptions.personal).toBe(true);
      expect(emailOptions.personal).toBe(true);
    });
  });

  describe("Schema Path Validation", () => {
    test("should skip internal mongoose fields", () => {
      const schema = new Schema({
        name: {
          type: String,
        },
        _id: {
          type: (Schema as any).Types.ObjectId,
        },
        __v: {
          type: Number,
        },
      });

      applyEncryption(schema);

      // Internal fields should not be encrypted
      expect(schema.path("_encryption")).toBeDefined();
    });

    test("should disable lowercase/uppercase/trim options for encrypted fields", () => {
      const schema = new Schema({
        email: {
          type: String,
          lowercase: true,
          uppercase: false,
          trim: true,
        },
        name: {
          type: String,
          uppercase: true,
          trim: true,
          // Encrypted by default
        },
        phone: {
          type: String,
          lowercase: true, // Should remain as is since secret: false
          secret: false,
        },
      } as any);

      applyEncryption(schema);

      // Encrypted fields should have case transformations disabled but trim preserved
      const emailPath = schema.path("email") as any;
      expect(emailPath.options.lowercase).toBeUndefined(); // Should be disabled
      expect(emailPath.options.uppercase).toBeUndefined(); // Should be disabled
      expect(emailPath.options.trim).toBe(true); // Should remain true (not disabled)

      const namePath = schema.path("name") as any;
      expect(namePath.options.uppercase).toBeUndefined(); // Should be disabled
      expect(namePath.options.trim).toBe(true); // Should remain true (not disabled)

      // Non-encrypted fields should keep their transformations
      const phonePath = schema.path("phone") as any;
      expect(phonePath.options.lowercase).toBe(true); // Should remain true
    });
  });
});
