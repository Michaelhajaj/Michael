export type Role = "viewer" | "editor" | "admin" | "owner";
export type Permission = "view" | "moderate" | "edit_campaign" | "change_goal" | "export" | "refund" | "manage_users";

const MATRIX: Record<Role, Permission[]> = {
  viewer: ["view"],
  editor: ["view", "moderate", "edit_campaign"],
  admin: ["view", "moderate", "edit_campaign", "change_goal", "export", "refund"],
  owner: ["view", "moderate", "edit_campaign", "change_goal", "export", "refund", "manage_users"],
};

export const can = (role: Role, p: Permission) => MATRIX[role]?.includes(p) ?? false;
export const ROLE_LABELS: Record<Role, string> = { viewer: "צפייה בלבד", editor: "עורך", admin: "מנהל", owner: "בעלים" };
