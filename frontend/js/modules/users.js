import { api } from "../core/api.js";
import { openLoginDetailsModal, openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderBadge, renderPageHeader } from "../core/ui.js";
import { escapeHtml } from "../core/utils.js";

function openCreateStaffModal(departments, onSaved) {
  const deptOptions = departments
    .map((d) => `<option value="${d.id}">${escapeHtml(d.name)}</option>`)
    .join("");

  openModal({
    title: "Create Staff Account",
    description: "Add an Admin, Receptionist, or Doctor account.",
    size: "lg",
    contentHtml: `
      <form id="staff-form" class="space-y-4">
        <div id="staff-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label for="staff-name" class="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
            <input id="staff-name" name="fullName" type="text" required minlength="2" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label for="staff-email" class="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <input id="staff-email" name="email" type="email" required class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label for="staff-phone" class="mb-1 block text-sm font-medium text-slate-700">Phone</label>
            <input id="staff-phone" name="phone" type="tel" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label for="staff-password" class="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <input id="staff-password" name="password" type="password" required minlength="6" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div class="sm:col-span-2">
            <label for="staff-role" class="mb-1 block text-sm font-medium text-slate-700">Role</label>
            <select id="staff-role" name="role" class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="receptionist">Receptionist</option>
              <option value="doctor">Doctor</option>
              <option value="admin">Admin</option>
            </select>
          </div>
        </div>

        <div id="doctor-fields" class="hidden grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
          <div>
            <label for="staff-dept" class="mb-1 block text-sm font-medium text-slate-700">Department</label>
            <select id="staff-dept" name="departmentId" class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="">Select department</option>
              ${deptOptions}
            </select>
          </div>
          <div>
            <label for="staff-spec" class="mb-1 block text-sm font-medium text-slate-700">Specialization</label>
            <input id="staff-spec" name="specialization" type="text" placeholder="Cardiology" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label for="staff-qual" class="mb-1 block text-sm font-medium text-slate-700">Qualification</label>
            <input id="staff-qual" name="qualification" type="text" placeholder="MBBS, FCPS" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label for="staff-fee" class="mb-1 block text-sm font-medium text-slate-700">Consultation Fee (PKR)</label>
            <input id="staff-fee" name="consultationFee" type="number" min="0" step="0.01" placeholder="2000" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="staff-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="staff-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Create Account</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#staff-form");
      const roleSelect = body.querySelector("#staff-role");
      const docFields = body.querySelector("#doctor-fields");
      const errBox = body.querySelector("#staff-error");
      const submitBtn = body.querySelector("#staff-submit");

      body.querySelector("#staff-cancel").addEventListener("click", () => close());

      roleSelect.addEventListener("change", () => {
        if (roleSelect.value === "doctor") {
          docFields.classList.remove("hidden");
          docFields.classList.add("grid");
        } else {
          docFields.classList.add("hidden");
          docFields.classList.remove("grid");
        }
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        const role = String(fd.get("role") || "receptionist");
        const payload = {
          fullName: String(fd.get("fullName") || ""),
          email: String(fd.get("email") || ""),
          phone: String(fd.get("phone") || ""),
          password: String(fd.get("password") || ""),
          role,
          ...(role === "doctor"
            ? {
                departmentId: Number(fd.get("departmentId") || 0),
                specialization: String(fd.get("specialization") || ""),
                qualification: String(fd.get("qualification") || ""),
                consultationFee: Number(fd.get("consultationFee") || 0),
              }
            : {}),
        };

        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Creating...";

        try {
          await api.post("/api/users", payload);
          showNotification("Staff account created successfully.");
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Create Account";
          errBox.textContent = err.message || "Failed to create staff account.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

export async function initUsersPage() {
  const currentUser = await initDashboardLayout(["admin"]);
  if (!currentUser) return;

  const container = document.getElementById("main-content");

  async function load() {
    const [{ users }, { departments }] = await Promise.all([
      api.get("/api/users"),
      api.get("/api/departments"),
    ]);

    const rowsHtml = users
      .map((u) => {
        const isSelf = u.id === currentUser.id;
        return `
          <tr class="hover:bg-slate-50">
            <td class="px-6 py-3 font-medium text-slate-900">${escapeHtml(u.full_name)}</td>
            <td class="px-6 py-3 text-slate-600">${escapeHtml(u.email)}</td>
            <td class="px-6 py-3 uppercase text-slate-700">${escapeHtml(u.role)}</td>
            <td class="px-6 py-3">${renderBadge(u.is_active ? "Active" : "Inactive", u.is_active ? "success" : "default")}</td>
            <td class="px-6 py-3 text-right">
              <div class="inline-flex items-center gap-2">
                <button type="button" data-login-id="${u.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Show Login Details</button>
                ${
                  isSelf
                    ? `<span class="text-xs text-slate-400">Current User</span>`
                    : `<button type="button" data-toggle-id="${u.id}" data-next="${!u.is_active}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">${u.is_active ? "Deactivate" : "Activate"}</button>`
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join("");

    container.innerHTML = `
      ${renderPageHeader({
        title: "Users & Staff Management",
        description: "Manage staff accounts and user access.",
        actionHtml: `<button type="button" id="add-staff-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Add Staff Account</button>`,
      })}
      <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th class="px-6 py-3">Name</th>
                <th class="px-6 py-3">Email</th>
                <th class="px-6 py-3">Role</th>
                <th class="px-6 py-3">Status</th>
                <th class="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">${rowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("add-staff-btn")?.addEventListener("click", () => {
      openCreateStaffModal(departments, load);
    });

    container.querySelectorAll("[data-login-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const u = users.find((item) => item.id === Number(btn.dataset.loginId));
        if (!u) return;
        openLoginDetailsModal({
          name: u.full_name,
          role: u.role,
          email: u.email,
          isActive: u.is_active,
          hasAccount: true,
          canResetPassword: true,
          onResetPassword: async (password) => {
            const res = await api.patch(`/api/users/${u.id}/password`, { password });
            showNotification(res.message || "Password updated.");
            return res;
          },
        });
      });
    });

    container.querySelectorAll("[data-toggle-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.toggleId);
        const nextActive = btn.dataset.next === "true";
        btn.disabled = true;
        try {
          await api.patch(`/api/users/${id}/status`, { isActive: nextActive });
          showNotification(nextActive ? "User activated." : "User deactivated.");
          await load();
        } catch (err) {
          btn.disabled = false;
          showNotification(err.message || "Failed to update user status.", "error");
        }
      });
    });
  }

  await load();
}
