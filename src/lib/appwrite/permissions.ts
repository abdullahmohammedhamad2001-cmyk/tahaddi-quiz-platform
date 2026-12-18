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

/**
 * A school waiting for review: its team can only read the row, so nobody but
 * the platform owner can change it (or its status) until it is approved.
 */
export function pendingSchoolPermissions(teamId: string) {
  return [Permission.read(Role.team(teamId)), Permission.read(superAdmin), Permission.update(superAdmin), Permission.delete(superAdmin)];
}

/** Files (logos): the school's team and the platform owner can read. */
export function schoolFilePermissions(teamId: string) {
  return [Permission.read(Role.team(teamId)), Permission.read(superAdmin)];
}

/** A school's own question: every teacher in the school can read, edit and delete it. */
export function schoolQuestionPermissions(teamId: string) {
  return [
    Permission.read(Role.team(teamId)),
    Permission.update(Role.team(teamId)),
    Permission.delete(Role.team(teamId)),
    Permission.read(superAdmin),
    Permission.update(superAdmin),
    Permission.delete(superAdmin),
  ];
}

/** The shared bank: every signed-in user can read; only the platform owner changes it. */
export function globalQuestionPermissions() {
  return [Permission.read(Role.users()), Permission.update(superAdmin), Permission.delete(superAdmin)];
}

/** Picture of a question. */
export function questionFilePermissions(teamId: string | null) {
  return teamId ? schoolFilePermissions(teamId) : [Permission.read(Role.users())];
}
