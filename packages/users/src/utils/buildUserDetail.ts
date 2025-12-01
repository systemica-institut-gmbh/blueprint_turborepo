import type { Types } from "mongoose";

import type { User } from "../models/user";
import type { UserDetails } from "../models/userDetails";

type CustomFields = Record<string, unknown>;

export type BuildUserDetailInput<TCustomFields = CustomFields> = Partial<
  Omit<UserDetails, "customFields" | "user" | "type">
> & { customFields?: TCustomFields };

export const buildUserDetail = <TCustomFields = CustomFields>(
  user: Pick<User, "_id" | "type"> & { _id: Types.ObjectId },
  data: BuildUserDetailInput<TCustomFields>,
) => {
  return {
    ...data,
    user: user._id,
    type: user.type,
    customFields: (data.customFields ?? {}) as TCustomFields,
  };
};

