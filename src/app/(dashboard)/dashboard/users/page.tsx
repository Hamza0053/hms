import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requirePageAuth } from "@/lib/rbac";
import { CreateStaffModal } from "@/modules/auth/components/create-staff-modal";
import { UserStatusButton } from "@/modules/auth/components/user-status-button";
import { listDepartments, listUsers } from "@/modules/auth/queries";

export default async function AdminUsersPage() {
  const currentUser = await requirePageAuth(["admin"]);
  const [users, departments] = await Promise.all([
    listUsers(),
    listDepartments(),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Staff Management"
        description="Manage staff accounts and user access."
        action={<CreateStaffModal departments={departments} />}
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {u.full_name}
                  </td>
                  <td className="px-6 py-3 text-slate-600">{u.email}</td>
                  <td className="px-6 py-3 uppercase text-slate-700">
                    {u.role}
                  </td>
                  <td className="px-6 py-3">
                    <Badge variant={u.is_active ? "success" : "default"}>
                      {u.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-6 py-3 text-right">
                    <UserStatusButton
                      userId={u.id}
                      isActive={u.is_active}
                      isSelf={u.id === currentUser.id}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
