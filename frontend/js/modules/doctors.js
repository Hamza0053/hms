import { api } from "../core/api.js";
import { openLoginDetailsModal, openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderBadge, renderEmptyState, renderPageHeader, renderPagination } from "../core/ui.js";
import { escapeHtml, formatCurrency, formatTime, getQueryParam } from "../core/utils.js";

function buildDoctorFormFields(doctor, departments) {
  const deptOptions = departments
    .map(
      (d) =>
        `<option value="${d.id}" ${Number(doctor.department_id) === Number(d.id) ? "selected" : ""}>${escapeHtml(d.name)}</option>`
    )
    .join("");

  return `
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Department</label>
        <select name="departmentId" required class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">${deptOptions}</select>
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Specialization</label>
        <input name="specialization" type="text" required value="${escapeHtml(doctor.specialization)}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Qualification</label>
        <input name="qualification" type="text" required value="${escapeHtml(doctor.qualification)}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Consultation Fee (PKR)</label>
        <input name="consultationFee" type="number" min="0" step="0.01" required value="${escapeHtml(doctor.consultation_fee)}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div class="sm:col-span-2">
        <label class="mb-1 block text-sm font-medium text-slate-700">Available Days</label>
        <input name="availableDays" type="text" required value="${escapeHtml(doctor.available_days)}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Start Time</label>
        <input name="startTime" type="time" required value="${escapeHtml(formatTime(doctor.start_time))}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">End Time</label>
        <input name="endTime" type="time" required value="${escapeHtml(formatTime(doctor.end_time))}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
    </div>
  `;
}

function openEditDoctorModal(doctor, departments, onSaved) {
  openModal({
    title: `Edit Doctor — ${doctor.full_name}`,
    description: "Update department, consultation fee, and weekly schedule.",
    size: "lg",
    contentHtml: `
      <form id="edit-doctor-form" class="space-y-4">
        <div id="doc-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        ${buildDoctorFormFields(doctor, departments)}
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="doc-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="doc-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Save Changes</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#edit-doctor-form");
      const errBox = body.querySelector("#doc-error");
      const submitBtn = body.querySelector("#doc-submit");
      body.querySelector("#doc-cancel").addEventListener("click", () => close());

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        const fd = new FormData(form);
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Saving...";

        try {
          await api.put(`/api/doctors/${doctor.id}`, {
            departmentId: Number(fd.get("departmentId")),
            specialization: String(fd.get("specialization") || ""),
            qualification: String(fd.get("qualification") || ""),
            consultationFee: Number(fd.get("consultationFee")),
            availableDays: String(fd.get("availableDays") || ""),
            startTime: String(fd.get("startTime") || ""),
            endTime: String(fd.get("endTime") || ""),
          });
          showNotification("Doctor profile and schedule updated.");
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = "Save Changes";
          errBox.textContent = err.message || "Failed to update doctor.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

export async function initDoctorsPage() {
  const user = await initDashboardLayout(["admin", "receptionist"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  let state = { search: "", departmentId: "", page: 1 };

  async function load() {
    const qs = new URLSearchParams({
      search: state.search,
      departmentId: state.departmentId,
      page: String(state.page),
    });
    const [{ doctors, total, page, totalPages }, { departments }] = await Promise.all([
      api.get(`/api/doctors?${qs.toString()}`),
      api.get("/api/departments"),
    ]);

    const deptOptions = departments
      .map(
        (d) =>
          `<option value="${d.id}" ${String(state.departmentId) === String(d.id) ? "selected" : ""}>${escapeHtml(d.name)}</option>`
      )
      .join("");

    const actionHtml =
      user.role === "admin"
        ? `<a href="/pages/dashboard/users.html" class="inline-flex rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Add Doctor Account</a>`
        : "";

    let listHtml = "";
    if (doctors.length === 0) {
      listHtml = renderEmptyState({
        title: "No doctors found",
        description: "Try adjusting your search or department filter.",
      });
    } else {
      const rowsHtml = doctors
        .map(
          (doc) => `
          <tr class="hover:bg-slate-50">
            <td class="px-6 py-3">
              <p class="font-medium text-slate-900">${escapeHtml(doc.full_name)}</p>
              <p class="text-xs text-slate-500">${escapeHtml(doc.qualification)}</p>
            </td>
            <td class="px-6 py-3 text-slate-700">${escapeHtml(doc.department_name)}</td>
            <td class="px-6 py-3 text-slate-700">${escapeHtml(doc.specialization)}</td>
            <td class="px-6 py-3 text-slate-700">${escapeHtml(formatCurrency(doc.consultation_fee))}</td>
            <td class="px-6 py-3 text-xs text-slate-600">
              <p>${escapeHtml(doc.available_days)}</p>
              <p>${escapeHtml(formatTime(doc.start_time))} - ${escapeHtml(formatTime(doc.end_time))}</p>
            </td>
            <td class="px-6 py-3">${renderBadge(doc.is_active ? "Active" : "Inactive", doc.is_active ? "success" : "default")}</td>
            <td class="px-6 py-3 text-right">
              <div class="inline-flex items-center gap-2">
                <a href="/pages/dashboard/doctor-detail.html?id=${doc.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View</a>
                ${user.role === "admin" ? `<button type="button" data-login-id="${doc.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Show Login Details</button>` : ""}
                ${user.role === "admin" ? `<button type="button" data-edit-id="${doc.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Edit</button>` : ""}
              </div>
            </td>
          </tr>
        `
        )
        .join("");

      listHtml = `
        <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th class="px-6 py-3">Doctor</th>
                  <th class="px-6 py-3">Department</th>
                  <th class="px-6 py-3">Specialization</th>
                  <th class="px-6 py-3">Fee</th>
                  <th class="px-6 py-3">Schedule</th>
                  <th class="px-6 py-3">Status</th>
                  <th class="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">${rowsHtml}</tbody>
            </table>
          </div>
          ${renderPagination({ page, totalPages, total })}
        </div>
      `;
    }

    container.innerHTML = `
      ${renderPageHeader({
        title: "Doctors",
        description: "View doctor directory, schedules, and consultation fees.",
        actionHtml,
      })}
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form id="doctors-filter-form" class="flex flex-col gap-3 sm:flex-row">
          <input name="search" type="text" value="${escapeHtml(state.search)}" placeholder="Search by doctor name or specialization..." class="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <select name="departmentId" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-52">
            <option value="">All Departments</option>
            ${deptOptions}
          </select>
          <button type="submit" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Filter</button>
        </form>
      </div>
      ${listHtml}
    `;

    document.getElementById("doctors-filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.search = String(fd.get("search") || "");
      state.departmentId = String(fd.get("departmentId") || "");
      state.page = 1;
      load();
    });

    container.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.page = Number(btn.dataset.page);
        load();
      });
    });

    container.querySelectorAll("[data-edit-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = doctors.find((d) => d.id === Number(btn.dataset.editId));
        if (doc) openEditDoctorModal(doc, departments, load);
      });
    });

    container.querySelectorAll("[data-login-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const doc = doctors.find((d) => d.id === Number(btn.dataset.loginId));
        if (!doc) return;
        openLoginDetailsModal({
          name: doc.full_name,
          role: "doctor",
          email: doc.email,
          isActive: doc.is_active,
          hasAccount: true,
          canResetPassword: user.role === "admin",
          onResetPassword: async (password) => {
            const res = await api.patch(`/api/users/${doc.user_id}/password`, { password });
            showNotification(res.message || "Password updated.");
            return res;
          },
        });
      });
    });
  }

  await load();
}

export async function initDoctorDetailPage() {
  const user = await initDashboardLayout(["admin", "receptionist"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const id = getQueryParam("id");
  if (!id) {
    container.innerHTML = `<p class="text-sm text-red-600">Missing doctor ID.</p>`;
    return;
  }

  const [{ doctor }, { departments }] = await Promise.all([
    api.get(`/api/doctors/${id}`),
    api.get("/api/departments"),
  ]);

  container.innerHTML = `
    ${renderPageHeader({
      title: doctor.full_name,
      description: `${doctor.specialization} · ${doctor.department_name}`,
      actionHtml: `<a href="/pages/dashboard/doctors.html" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Back to Doctors</a>`,
    })}
    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 class="mb-4 text-base font-semibold text-slate-900">Doctor Overview</h2>
      <div class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
        <div><p class="text-slate-500">Email</p><p class="font-medium text-slate-900">${escapeHtml(doctor.email)}</p></div>
        <div><p class="text-slate-500">Phone</p><p class="font-medium text-slate-900">${escapeHtml(doctor.phone || "—")}</p></div>
        <div><p class="text-slate-500">Qualification</p><p class="font-medium text-slate-900">${escapeHtml(doctor.qualification)}</p></div>
        <div><p class="text-slate-500">Consultation Fee</p><p class="font-medium text-slate-900">${escapeHtml(formatCurrency(doctor.consultation_fee))}</p></div>
        <div><p class="text-slate-500">Available Days</p><p class="font-medium text-slate-900">${escapeHtml(doctor.available_days)}</p></div>
        <div><p class="text-slate-500">Hours</p><p class="font-medium text-slate-900">${escapeHtml(formatTime(doctor.start_time))} - ${escapeHtml(formatTime(doctor.end_time))}</p></div>
      </div>
    </div>
    ${
      user.role === "admin"
        ? `
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Update Schedule &amp; Profile</h2>
        <form id="doctor-detail-form" class="space-y-4">
          <div id="doc-detail-err" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
          ${buildDoctorFormFields(doctor, departments)}
          <div class="flex justify-end border-t border-slate-200 pt-4">
            <button type="submit" id="doc-detail-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Save Changes</button>
          </div>
        </form>
      </div>
    `
        : ""
    }
  `;

  document.getElementById("doctor-detail-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("doc-detail-err");
    const submitBtn = document.getElementById("doc-detail-submit");
    errBox.classList.add("hidden");
    const fd = new FormData(e.target);
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";

    try {
      await api.put(`/api/doctors/${doctor.id}`, {
        departmentId: Number(fd.get("departmentId")),
        specialization: String(fd.get("specialization") || ""),
        qualification: String(fd.get("qualification") || ""),
        consultationFee: Number(fd.get("consultationFee")),
        availableDays: String(fd.get("availableDays") || ""),
        startTime: String(fd.get("startTime") || ""),
        endTime: String(fd.get("endTime") || ""),
      });
      showNotification("Doctor profile and schedule updated.");
      await initDoctorDetailPage();
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Save Changes";
      errBox.textContent = err.message || "Failed to update doctor.";
      errBox.classList.remove("hidden");
    }
  });
}
