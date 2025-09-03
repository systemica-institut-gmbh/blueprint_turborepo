import { roleSeeder } from "./roleSeeder";
import { userSeeder } from "./userSeeder";

export const seedInitialDataProcessor = async () => {
  try {
    await roleSeeder();
    await userSeeder();
  } catch (error) {
    console.error(error);
  }
};
