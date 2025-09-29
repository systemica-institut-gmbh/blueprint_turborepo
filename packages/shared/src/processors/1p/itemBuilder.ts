import {
  FullItem,
  ItemCategory,
  FieldType,
  FieldPurpose,
} from "@1password/connect";

/**
 * Create a login item structure
 * @param title - The title of the item
 * @param username - The username/email
 * @param password - The password
 * @param url - Optional URL
 * @returns FullItem object for a login item
 */
export function createLoginItem(
  title: string,
  username: string,
  password: string,
  url?: string,
): Partial<FullItem> {
  const item: Partial<FullItem> = {
    title,
    category: ItemCategory.Login,
    fields: [
      {
        id: "username",
        type: FieldType.String,
        purpose: FieldPurpose.Username,
        label: "Username",
        value: username,
      },
      {
        id: "password",
        type: FieldType.Concealed,
        purpose: FieldPurpose.Password,
        label: "Password",
        value: password,
      },
    ],
  };

  if (url) {
    item.urls = [
      {
        href: url,
        label: "Website",
      },
    ];
  }

  return item;
}

/**
 * Create an API credential item structure
 * @param title - The title of the item
 * @param credential - The API credential/token
 * @param notes - Optional notes
 * @returns FullItem object for an API credential item
 */
export function createApiCredentialItem(
  title: string,
  credential: string,
  notes?: string,
): Partial<FullItem> {
  const item: Partial<FullItem> = {
    title,
    category: ItemCategory.APICredential,
    fields: [
      {
        id: "credential",
        type: FieldType.Concealed,
        label: "Credential",
        value: credential,
      },
    ],
  };

  if (notes) {
    item.fields?.push({
      id: "notesPlain",
      type: FieldType.String,
      label: "Notes",
      value: notes,
    });
  }

  return item;
}

/**
 * Create a secure note item structure
 * @param title - The title of the item
 * @param note - The note content
 * @returns FullItem object for a secure note item
 */
export function createSecureNoteItem(
  title: string,
  note: string,
): Partial<FullItem> {
  return {
    title,
    category: ItemCategory.SecureNote,
    fields: [
      {
        id: "notesPlain",
        type: FieldType.String,
        label: "Notes",
        value: note,
      },
    ],
  };
}

/**
 * Create a custom field for an item
 * @param id - The field ID
 * @param label - The field label
 * @param value - The field value
 * @param type - The field type (default: String)
 * @param concealed - Whether the field should be concealed (default: false)
 * @returns Field object
 */
export function createCustomField(
  id: string,
  label: string,
  value: string,
  type: FieldType = FieldType.String,
  concealed: boolean = false,
) {
  return {
    id,
    type: concealed ? FieldType.Concealed : type,
    label,
    value,
  };
}
