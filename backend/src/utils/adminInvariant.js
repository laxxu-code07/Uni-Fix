export function assertAnotherAdminRemains(adminCount) {
  if (adminCount <= 1) {
    const error = new Error("The last admin account cannot be demoted or deleted");
    error.code = "LAST_ADMIN_REQUIRED";
    throw error;
  }
}
