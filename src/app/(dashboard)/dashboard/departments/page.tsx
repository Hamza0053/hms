import { Building2 } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { requirePageAuth } from "@/lib/rbac";
import { DeleteDepartmentButton } from "@/modules/departments/components/delete-department-button";
import { DepartmentModal } from "@/modules/departments/components/department-modal";
import { listDepartmentsWithCounts } from "@/modules/departments/queries";

export default async function DepartmentsPage() {
  await requirePageAuth(["admin"]);
  const departments = await listDepartmentsWithCounts();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Manage hospital clinical departments."
        action={<DepartmentModal />}
      />

      {departments.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No departments found"
          description="Click Add Department to create your first hospital department."
          action={<DepartmentModal />}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Doctors</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {departments.map((dept) => (
                  <tr key={dept.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {dept.name}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {dept.description ?? "—"}
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant="info">{dept.doctor_count}</Badge>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <DepartmentModal
                          department={{
                            id: dept.id,
                            name: dept.name,
                            description: dept.description,
                          }}
                        />
                        <DeleteDepartmentButton
                          id={dept.id}
                          name={dept.name}
                          disabled={dept.doctor_count > 0}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
