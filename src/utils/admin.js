export const ADMIN_EMAIL =
  "kingarnett87@gmail.com";

export function isAdminUser(user) {
  return (
    user?.email?.toLowerCase() ===
    ADMIN_EMAIL.toLowerCase()
  );
}
