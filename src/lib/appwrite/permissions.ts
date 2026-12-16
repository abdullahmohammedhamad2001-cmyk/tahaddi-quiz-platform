import { Permission, Role } from "node-appwrite";
import { SCHOOL_ROLES, SUPER_ADMIN_LABEL } from "./ids";

const superAdmin = Role.label(SUPER_ADMIN_LABEL);

/** Everyone in the school's team can read; school admins (and the team owner) can change. */
export function schoolScopedPermissions(teamId: string) {
  return [
    Permission.read(Role.team(teamId)),
    Permission.update(Role.team(teamId, SCHOOL_ROLES.admin)),
    Permission.update(Role.team(teamId, "owner")),
    Permission.delete(Role.team(teamId, SCHOOL_ROLES.admin)),
    Permission.delete(Role.team(teamId, "owner")),
    Permission.read(superAdmin),
    Permission.update(superAdmin),
    Permission.delete(superAdmin),
  ];
}

/** Files (logos): the school's team and the platform owner can read. */
export function schoolFilePermissions(teamId: string) {
  return [Permission.read(Role.team(teamId)), Permission.read(superAdmin)];
}
