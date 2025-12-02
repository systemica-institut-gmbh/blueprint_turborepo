import type { Document } from "mongoose";

import { RewrappingService } from "../keyManagement/rewrappingService";

export async function rewrap(
  doc: Document,
  options: {
    kek: "KEK1" | "KEK2";
    from: string;
    to: string;
    dryRun?: boolean;
  },
): Promise<boolean> {
  const svc = new RewrappingService();
  await svc.initialize();
  return svc.rewrapDocument(
    doc,
    options.kek,
    options.from,
    options.to,
    !!options.dryRun,
  );
}
