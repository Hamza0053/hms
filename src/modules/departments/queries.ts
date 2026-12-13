import { query } from "@/lib/db";

export interface DepartmentWithCount {
  id: number;
  name: string;
  description: string | null;
  doctor_count: number;
  created_at: Date;
}

export async function listDepartmentsWithCounts(): Promise<
  DepartmentWithCount[]
> {
  const result = await query<
    Omit<DepartmentWithCount, "doctor_count"> & { doctor_count: string }
  >(
    `SELECT d.id, d.name, d.description, d.created_at, COUNT(doc.id) AS doctor_count
     FROM departments d
     LEFT JOIN doctors doc ON doc.department_id = d.id
     GROUP BY d.id
     ORDER BY d.name ASC`
  );

  return result.rows.map((row) => ({
    ...row,
    doctor_count: Number(row.doctor_count),
  }));
}

export async function createDepartment(params: {
  name: string;
  description?: string;
}): Promise<void> {
  await query(
    `INSERT INTO departments (name, description) VALUES ($1, $2)`,
    [params.name.trim(), params.description?.trim() || null]
  );
}

export async function updateDepartment(
  id: number,
  params: { name: string; description?: string }
): Promise<void> {
  await query(
    `UPDATE departments SET name = $1, description = $2 WHERE id = $3`,
    [params.name.trim(), params.description?.trim() || null, id]
  );
}

export async function deleteDepartment(id: number): Promise<void> {
  await query(`DELETE FROM departments WHERE id = $1`, [id]);
}

export async function countDoctorsInDepartment(id: number): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM doctors WHERE department_id = $1`,
    [id]
  );
  return Number(result.rows[0]?.count ?? 0);
}
