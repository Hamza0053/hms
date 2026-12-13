import type { UserRole } from "@/types/database";

export type NavIconKey =
  | "dashboard"
  | "users"
  | "departments"
  | "doctors"
  | "patients"
  | "appointments"
  | "records"
  | "billing"
  | "reports"
  | "profile";

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  roles: readonly UserRole[];
}

export const DASHBOARD_NAV_ITEMS: readonly NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "dashboard",
    roles: ["admin", "receptionist", "doctor", "patient"],
  },
  {
    label: "Users & Staff",
    href: "/dashboard/users",
    icon: "users",
    roles: ["admin"],
  },
  {
    label: "Departments",
    href: "/dashboard/departments",
    icon: "departments",
    roles: ["admin"],
  },
  {
    label: "Doctors",
    href: "/dashboard/doctors",
    icon: "doctors",
    roles: ["admin", "receptionist"],
  },
  {
    label: "Patients",
    href: "/dashboard/patients",
    icon: "patients",
    roles: ["admin", "receptionist", "doctor"],
  },
  {
    label: "Appointments",
    href: "/dashboard/appointments",
    icon: "appointments",
    roles: ["admin", "receptionist", "doctor", "patient"],
  },
  {
    label: "Medical Records",
    href: "/dashboard/medical-records",
    icon: "records",
    roles: ["admin", "doctor", "patient"],
  },
  {
    label: "Billing & Payments",
    href: "/dashboard/billing",
    icon: "billing",
    roles: ["admin", "receptionist", "patient"],
  },
  {
    label: "Reports",
    href: "/dashboard/reports",
    icon: "reports",
    roles: ["admin"],
  },
  {
    label: "My Profile",
    href: "/dashboard/profile",
    icon: "profile",
    roles: ["patient"],
  },
];

export function getNavItemsForRole(role: UserRole): NavItem[] {
  return DASHBOARD_NAV_ITEMS.filter((item) => item.roles.includes(role));
}
