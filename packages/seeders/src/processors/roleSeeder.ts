import { Role } from "@repo/auth/models/role";
import { baseRoles } from "@repo/shared/constants/roles";

/**
 * Seeds roles into the database if they don't already exist.
 * @returns {Promise<void>} Promise indicating the completion of the seeding process.
 */
export const roleSeeder = async (): Promise<void> => {
  try {
    // Use Promise.all to seed the roles dynamically from the parsed array
    await Promise.all(
      baseRoles?.map(async (baseRole) => {
        const roleExists = await Role.findOne({ roleType: baseRole.type });
        if (!roleExists) {
          const role = new Role({
            roleName: baseRole.name,
            roleType: baseRole.type,
          });
          await role.save();
          console.log(`${baseRole.name} role created`);
        }
      }),
    );
    console.log("Roles seeded successfully");
  } catch (error) {
    // Handle any errors that occur during the seeding process
    console.error(error);
  }
};
