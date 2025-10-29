import mongoose from "mongoose";

export async function pingMongoDb(): Promise<boolean> {
  try {
    if (mongoose.connection.readyState !== 1) {
      return false;
    }

    const result = await mongoose.connection.db?.admin().ping();
    return Boolean(result?.ok === 1);
  } catch {
    return false;
  }
}
