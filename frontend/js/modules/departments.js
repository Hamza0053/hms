import { api } from "../core/api.js";
import { confirmDialog, openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderBadge, renderEmptyState, renderPageHeader } from "../core/ui.js";
import { escapeHtml } from "../core/utils.js";

function openDepartmentModal(dept = null, onSaved) {
  const isEdit = Boolean(dept);
  openModal({
    title: isEdit ? `Edit Department (${dept.name})` : "Add Department",
    description: isEdit
      ? "Update department name or description."
      : "Create a new clinical department.",
    contentHtml: `
      <form id="department-form" class="space-y-4">
        <div id="dept-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        <div>
          <label for="dept-name" class="mb-1 block text-sm font-medium text-slate-700">Department Name</label>
          <input id="dept-name" name="name" type="text" required minlength="2" value="${escapeHtml(dept?.name || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label for="dept-desc" class="mb-1 block text-sm font-medium text-slate-700">Description</label>
          <textarea id="dept-desc" name="description" rows="3" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm">${escapeHtml(dept?.description || "")}</textarea>
        </div>
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="dept-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="dept-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">${isEdit ? "Save Changes" : "Create Department"}</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#department-form");
      const errBox = body.querySelector("#dept-error");
      const submitBtn = body.querySelector("#dept-submit");
      body.querySelector("#dept-cancel").addEventListener("click", () => close());

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        const payload = {
          name: String(fd.get("name") || ""),
          description: String(fd.get("description") || ""),
        };

        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Saving...";

        try {
          if (isEdit) {
            await api.put(`/api/departments/${dept.id}`, payload);
            showNotification("Department updated.");
          } else {
            await api.post("/api/departments", payload);
            showNotification("Department created.");
          }
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = isEdit ? "Save Changes" : "Create Department";
          errBox.textContent = err.message || "Failed to save department.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

export async function initDepartmentsPage() {
  const user = await initDashboardLayout(["admin"]);
  if (!user) return;

  const container = document.getElementById("main-content");

  async function load() {
    const { departments } = await api.get("/api/departments");

    const addBtnHtml = `<button type="button" id="add-dept-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Add Department</button>`;

    let bodyHtml = "";
    if (departments.length === 0) {
      bodyHtml = renderEmptyState({
        title: "No departments found",
        description: "Click Add Department to create your first hospital department.",
        actionHtml: `<button type="button" id="add-dept-empty-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Add Department</button>`,
      });
    } else {
      const rowsHtml = departments
        .map(
          (dept) => `
          <tr class="hover:bg-slate-50">
            <td class="px-6 py-3 font-medium text-slate-900">${escapeHtml(dept.name)}</td>
            <td class="px-6 py-3 text-slate-600">${escapeHtml(dept.description || "—")}</td>
            <td class="px-6 py-3">${renderBadge(dept.doctor_count, "info")}</td>
            <td class="px-6 py-3 text-right">
              <div class="inline-flex items-center gap-2">
                <button type="button" data-edit-id="${dept.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Edit</button>
                <button type="button" data-delete-id="${dept.id}" class="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50">Delete</button>
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      bodyHtml = `
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th class="px-6 py-3">Name</th>
                  <th class="px-6 py-3">Description</th>
                  <th class="px-6 py-3">Doctors</th>
                  <th class="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">${rowsHtml}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      ${renderPageHeader({
        title: "Departments",
        description: "Manage hospital clinical departments.",
        actionHtml: addBtnHtml,
      })}
      ${bodyHtml}
    `;

    document.getElementById("add-dept-btn")?.addEventListener("click", () => openDepartmentModal(null, load));
    document.getElementById("add-dept-empty-btn")?.addEventListener("click", () => openDepartmentModal(null, load));

    container.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dept = departments.find((d) => d.id === Number(btn.dataset.editId));
        if (dept) openDepartmentModal(dept, load);
      });
    });

    container.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dept = departments.find((d) => d.id === Number(btn.dataset.deleteId));
        if (!dept) return;
        confirmDialog({
          title: `Delete ${dept.name}?`,
          description: "This action cannot be undone. Departments with assigned doctors cannot be deleted.",
          confirmLabel: "Delete",
          onConfirm: async () => {
            await api.del(`/api/departments/${dept.id}`);
            showNotification("Department deleted.");
            await load();
          },
        });
      });
    });
  }

  await load();
}
