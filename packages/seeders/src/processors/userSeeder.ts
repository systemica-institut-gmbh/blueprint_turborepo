import { User } from "@repo/users/models/user";
import { UserDetails } from "@repo/users/models/userDetails";
import { AuthDetail } from "@repo/auth/models/authDetail";
import { Password } from "@repo/auth/models/password";
import { Role } from "@repo/auth/models/role";
import { baseRoleTypes } from "@repo/shared/constants/roles";

/**
 * Seeds admin and superadmin users into the database if they don't already exist.
 * @returns {Promise<void>} Promise indicating the completion of the seeding process.
 */
export const userSeeder = async (): Promise<void> => {
  try {
    // Define the admin users to seed
    const users = [
      {
        firstName: "Normal",
        lastName: "User",
        email: process.env.USER_EMAIL,
        roleType: baseRoleTypes.USER,
        password: process.env.USER_PASSWORD,
        title: "User",
        dob: new Date("1990-01-03"),
      },
      {
        firstName: "Super",
        lastName: "Admin",
        email: process.env.SUPER_ADMIN_EMAIL,
        roleType: baseRoleTypes.SUPER_ADMIN,
        password: process.env.SUPER_ADMIN_PASSWORD,
        title: "Super Administrator",
        dob: new Date("1990-01-01"),
      },
      {
        firstName: "Admin",
        lastName: "User",
        email: process.env.ADMIN_EMAIL,
        roleType: baseRoleTypes.ADMIN,
        password: process.env.ADMIN_PASSWORD,
        title: "Administrator",
        dob: new Date("1990-01-02"),
      },
      {
        firstName: "Vault",
        lastName: "Admin",
        email: process.env.VAULT_ADMIN_EMAIL,
        roleType: baseRoleTypes.VAULT_ADMIN,
        password: process.env.VAULT_ADMIN_PASSWORD,
        title: "Vault Administrator",
        dob: new Date("1990-01-04"),
      },
    ];

    // Use Promise.all to seed the users dynamically from the array
    await Promise.all(
      users.map(async (userData) => {
        // Check if user already exists
        const userExists = await User.findOne({ email: userData.email });
        if (userExists) return;

        // Find the role for this user
        const role = await Role.findOne({ roleType: userData.roleType });
        if (!role) {
          console.error(
            `Role with type ${userData.roleType} not found for ${userData.title}`,
          );
          return;
        }

        // Create the main user
        const user = new User({
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          role: role._id,
        });
        await user.save();

        // Create user details first
        const userDetails = new UserDetails({
          user: user._id,
          firstName: userData.firstName,
          lastName: userData.lastName,
          title: userData.title,
          dob: userData.dob,
        });
        await userDetails.save();

        // Create password hash
        const password = new Password({
          hash: userData.password,
        });
        await password.save();

        // Generate recovery codes (4 codes of 4 characters each)
        const recoveryCodes = Array.from({ length: 4 }, () =>
          Math.random().toString(36).substring(2, 6).toUpperCase(),
        ).join("-");

        // Create auth details
        const authDetail = new AuthDetail({
          user: user._id,
          password: password._id,
          authMethods: ["password"],
          recoveryCodes,
          requiresAdminInteraction: false,
        });
        await authDetail.save();

        console.log(
          `${userData.title} user created successfully with role ${role.roleName}`,
        );
      }),
    );

    console.log("Users seeded successfully");
  } catch (error) {
    // Handle any errors that occur during the seeding process
    console.error("Error seeding users:", error);
  }
};
