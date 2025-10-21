import { roleSeeder } from "./processors/roleSeeder";
import { userSeeder } from "./processors/userSeeder";

export async function seedInitialDataProcessor(): Promise<void> {
  try {
    await roleSeeder();
    await userSeeder();
  } catch (error) {
    console.error(error);
  }
}

export { roleSeeder };
export { userSeeder };
