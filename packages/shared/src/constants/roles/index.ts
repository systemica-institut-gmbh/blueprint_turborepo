export type Role = {
  type: number;
  name: string;
};

export const baseRoles: Role[] = [
  { type: 1, name: "Super Admin" },
  { type: 2, name: "Admin" },
  { type: 3, name: "User" },
  { type: 4, name: "Editor" },
  { type: 5, name: "Support" },
  { type: 6, name: "Finance" },
  { type: 7, name: "Vault Admin" },
];

export const baseRoleTypes = Object.fromEntries(
  baseRoles.map((role) => [
    role.name.toUpperCase().replace(" ", "_"),
    role.type,
  ]),
);

export const baseRoleNames = Object.fromEntries(
  baseRoles.map((role) => [
    role.name.toUpperCase().replace(" ", "_"),
    role.name,
  ]),
);
