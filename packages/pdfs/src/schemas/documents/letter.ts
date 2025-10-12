import { z } from "zod";
import { documentDetailsSchema, partySchema } from "../base";
import { nonEmptyString } from "@repo/validation/zod/string";

const letterDetailsSchema = z
  .object({
    letterType: nonEmptyString,
    letterNumber: nonEmptyString,
    letterVariables: z.array(
      z.object({ label: nonEmptyString, value: nonEmptyString }).strict(),
    ),
    contextHead: nonEmptyString,
    contextBody: nonEmptyString,
  })
  .strict();

export const letterContentVariablesSchema = z
  .object({
    documentDetails: documentDetailsSchema,
    senderDetails: partySchema,
    recipientDetails: partySchema,
    letterDetails: letterDetailsSchema,
  })
  .strict();

export type LetterContentVariables = z.infer<
  typeof letterContentVariablesSchema
>;
