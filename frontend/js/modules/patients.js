import { api } from "../core/api.js";
import { openLoginDetailsModal, openModal, setModalPending } from "../core/modal.js";
import { showNotification } from "../core/notifications.js";
import { initDashboardLayout } from "../core/sidebar.js";
import { renderBadge, renderEmptyState, renderPageHeader, renderPagination } from "../core/ui.js";
import { escapeHtml, formatDate, formatTime, getQueryParam } from "../core/utils.js";

const STATUS_BADGE = {
  pending: "warning",
  confirmed: "info",
  completed: "success",
  cancelled: "danger",
};

function formatDateInput(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function buildPatientFieldsHtml(patient = {}) {
  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  return `
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
        <input name="fullName" type="text" required value="${escapeHtml(patient.full_name || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Phone</label>
        <input name="phone" type="tel" required value="${escapeHtml(patient.phone || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Email</label>
        <input name="email" type="email" value="${escapeHtml(patient.email || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Date of Birth</label>
        <input name="dateOfBirth" type="date" value="${escapeHtml(formatDateInput(patient.date_of_birth))}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Gender</label>
        <select name="gender" class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">Select</option>
          <option value="male" ${patient.gender === "male" ? "selected" : ""}>Male</option>
          <option value="female" ${patient.gender === "female" ? "selected" : ""}>Female</option>
          <option value="other" ${patient.gender === "other" ? "selected" : ""}>Other</option>
        </select>
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Blood Group</label>
        <select name="bloodGroup" class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
          <option value="">Select</option>
          ${bloodGroups.map((bg) => `<option value="${bg}" ${patient.blood_group === bg ? "selected" : ""}>${bg}</option>`).join("")}
        </select>
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Emergency Contact Name</label>
        <input name="emergencyContactName" type="text" value="${escapeHtml(patient.emergency_contact_name || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div>
        <label class="mb-1 block text-sm font-medium text-slate-700">Emergency Contact Phone</label>
        <input name="emergencyContactPhone" type="tel" value="${escapeHtml(patient.emergency_contact_phone || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
      <div class="sm:col-span-2 lg:col-span-1">
        <label class="mb-1 block text-sm font-medium text-slate-700">Address</label>
        <input name="address" type="text" value="${escapeHtml(patient.address || "")}" class="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
      </div>
    </div>
  `;
}

function readPatientPayload(form) {
  const fd = new FormData(form);
  return {
    fullName: String(fd.get("fullName") || ""),
    phone: String(fd.get("phone") || ""),
    email: String(fd.get("email") || ""),
    dateOfBirth: String(fd.get("dateOfBirth") || ""),
    gender: String(fd.get("gender") || ""),
    bloodGroup: String(fd.get("bloodGroup") || ""),
    address: String(fd.get("address") || ""),
    emergencyContactName: String(fd.get("emergencyContactName") || ""),
    emergencyContactPhone: String(fd.get("emergencyContactPhone") || ""),
  };
}

function openPatientModal(patient = null, onSaved) {
  const isEdit = Boolean(patient);
  const portalLoginSection = !isEdit
    ? `
      <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
        <label class="flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
          <input type="checkbox" id="pat-create-login" name="createLogin" class="h-4 w-4 rounded border-slate-300 text-sky-700" />
          <span>Create portal login account for this patient</span>
        </label>
        <div id="pat-login-fields" class="hidden">
          <label for="pat-password" class="mb-1 block text-xs font-medium text-slate-700">Portal Password (minimum 6 characters)</label>
          <input id="pat-password" name="password" type="password" minlength="6" placeholder="e.g., 12345678" class="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:max-w-xs" />
          <p class="mt-1 text-xs text-slate-500">Email above will be used as the patient's login username.</p>
        </div>
      </div>
    `
    : "";

  openModal({
    title: isEdit ? `Edit Patient (${patient.patient_code})` : "Add Patient",
    description: isEdit
      ? "Update patient demographics and emergency contact details."
      : "Register a new patient record (with optional portal login).",
    size: "xl",
    contentHtml: `
      <form id="patient-modal-form" class="space-y-4">
        <div id="pat-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        ${buildPatientFieldsHtml(patient || {})}
        ${portalLoginSection}
        <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
          <button type="button" id="pat-cancel" class="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
          <button type="submit" id="pat-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">${isEdit ? "Save Changes" : "Register Patient"}</button>
        </div>
      </form>
    `,
    onMount: (body, close) => {
      const form = body.querySelector("#patient-modal-form");
      const errBox = body.querySelector("#pat-error");
      const submitBtn = body.querySelector("#pat-submit");
      const createLoginCheckbox = body.querySelector("#pat-create-login");
      const loginFields = body.querySelector("#pat-login-fields");
      const passwordInput = body.querySelector("#pat-password");
      const emailInput = form.querySelector('input[name="email"]');

      body.querySelector("#pat-cancel").addEventListener("click", () => close());

      createLoginCheckbox?.addEventListener("change", () => {
        const enabled = createLoginCheckbox.checked;
        loginFields?.classList.toggle("hidden", !enabled);
        if (passwordInput) passwordInput.required = enabled;
        if (emailInput) emailInput.required = enabled;
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errBox.classList.add("hidden");
        setModalPending(true);
        submitBtn.disabled = true;
        submitBtn.textContent = "Saving...";
        try {
          const payload = readPatientPayload(form);
          if (!isEdit && createLoginCheckbox?.checked) {
            payload.createLogin = true;
            payload.password = String(passwordInput?.value || "");
          }
          if (isEdit) {
            const res = await api.put(`/api/patients/${patient.id}`, payload);
            showNotification(res.message || "Patient details updated.");
          } else {
            const res = await api.post("/api/patients", payload);
            showNotification(res.message || "Patient registered.");
          }
          setModalPending(false);
          close();
          await onSaved();
        } catch (err) {
          setModalPending(false);
          submitBtn.disabled = false;
          submitBtn.textContent = isEdit ? "Save Changes" : "Register Patient";
          errBox.textContent = err.message || "Failed to save patient.";
          errBox.classList.remove("hidden");
        }
      });
    },
  });
}

export async function initPatientsPage() {
  const user = await initDashboardLayout(["admin", "receptionist", "doctor"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const canManage = user.role === "admin" || user.role === "receptionist";
  let state = {
    search: getQueryParam("search") || "",
    gender: "",
    page: 1,
  };

  async function load() {
    const qs = new URLSearchParams({
      search: state.search,
      gender: state.gender,
      page: String(state.page),
    });
    const { patients, total, page, totalPages } = await api.get(`/api/patients?${qs.toString()}`);

    const addBtnHtml = canManage
      ? `<button type="button" id="add-patient-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Add Patient</button>`
      : "";

    let listHtml = "";
    if (patients.length === 0) {
      listHtml = renderEmptyState({
        title: "No patients found",
        description: "Try adjusting your search criteria or add a new patient.",
        actionHtml: canManage
          ? `<button type="button" id="add-patient-empty-btn" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">+ Add Patient</button>`
          : "",
      });
    } else {
      const rowsHtml = patients
        .map(
          (p) => `
          <tr class="hover:bg-slate-50">
            <td class="px-6 py-3 font-mono text-xs font-medium text-slate-700">${escapeHtml(p.patient_code)}</td>
            <td class="px-6 py-3 font-medium text-slate-900">${escapeHtml(p.full_name)}</td>
            <td class="px-6 py-3 text-slate-600">${escapeHtml(p.phone)}</td>
            <td class="px-6 py-3 capitalize text-slate-600">${escapeHtml(p.gender || "—")}</td>
            <td class="px-6 py-3">${p.blood_group ? renderBadge(p.blood_group, "info") : "—"}</td>
            <td class="px-6 py-3 text-slate-600">${escapeHtml(formatDate(p.created_at))}</td>
            <td class="px-6 py-3 text-right">
              <div class="inline-flex items-center gap-2">
                <a href="/pages/dashboard/patient-detail.html?id=${p.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View</a>
                ${canManage ? `<button type="button" data-login-id="${p.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Show Login Details</button>` : ""}
                ${canManage ? `<button type="button" data-edit-id="${p.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Edit</button>` : ""}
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
                  <th class="px-6 py-3">Code</th>
                  <th class="px-6 py-3">Name</th>
                  <th class="px-6 py-3">Phone</th>
                  <th class="px-6 py-3">Gender</th>
                  <th class="px-6 py-3">Blood Group</th>
                  <th class="px-6 py-3">Registered</th>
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
        title: "Patients",
        description:
          user.role === "doctor"
            ? "Patients assigned to your appointments."
            : "Register and manage patient records.",
        actionHtml: addBtnHtml,
      })}
      <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <form id="patients-filter-form" class="flex flex-col gap-3 sm:flex-row">
          <input name="search" type="text" value="${escapeHtml(state.search)}" placeholder="Search by name, patient code, or phone..." class="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm" />
          <select name="gender" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-44">
            <option value="">All Genders</option>
            <option value="male" ${state.gender === "male" ? "selected" : ""}>Male</option>
            <option value="female" ${state.gender === "female" ? "selected" : ""}>Female</option>
            <option value="other" ${state.gender === "other" ? "selected" : ""}>Other</option>
          </select>
          <button type="submit" class="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">Filter</button>
        </form>
      </div>
      ${listHtml}
    `;

    document.getElementById("add-patient-btn")?.addEventListener("click", () => openPatientModal(null, load));
    document.getElementById("add-patient-empty-btn")?.addEventListener("click", () => openPatientModal(null, load));

    document.getElementById("patients-filter-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.search = String(fd.get("search") || "");
      state.gender = String(fd.get("gender") || "");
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
        const pat = patients.find((p) => p.id === Number(btn.dataset.editId));
        if (pat) openPatientModal(pat, load);
      });
    });

    container.querySelectorAll("[data-login-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pat = patients.find((p) => p.id === Number(btn.dataset.loginId));
        if (!pat) return;
        openLoginDetailsModal({
          name: pat.full_name,
          role: "patient",
          email: pat.login_email || pat.email,
          isActive: pat.login_active !== false,
          hasAccount: Boolean(pat.user_id),
          canResetPassword: user.role === "admin",
          onResetPassword: async (password) => {
            const res = await api.patch(`/api/patients/${pat.id}/password`, { password });
            showNotification(res.message || "Patient password updated.");
            return res;
          },
        });
      });
    });
  }

  await load();
}

export async function initPatientDetailPage() {
  const user = await initDashboardLayout(["admin", "receptionist", "doctor"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const id = getQueryParam("id");
  if (!id) {
    container.innerHTML = `<p class="text-sm text-red-600">Missing patient ID.</p>`;
    return;
  }

  const canEdit = user.role === "admin" || user.role === "receptionist";
  const canViewClinical = user.role === "admin" || user.role === "doctor";

  async function load() {
    const { patient, appointments, clinicalHistory } = await api.get(`/api/patients/${id}`);
    const nextConsultable =
      user.role === "doctor"
        ? appointments.find(
            (a) => (a.status === "pending" || a.status === "confirmed") && !a.medical_record_id
          )
        : null;

    const actionHtml = `
      <div class="flex flex-wrap items-center gap-2">
        ${nextConsultable ? `<a href="/pages/dashboard/consultation.html?id=${nextConsultable.id}" class="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3 py-2 text-sm font-medium text-white hover:bg-sky-800">Prescribe / Consult</a>` : ""}
        ${canEdit ? `<button type="button" id="edit-pat-detail-btn" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Edit</button>` : ""}
        <a href="/pages/dashboard/patients.html" class="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Back to Patients</a>
      </div>
    `;

    const aptRows = appointments
      .map((apt) => {
        const isConsultable =
          user.role === "doctor" &&
          (apt.status === "pending" || apt.status === "confirmed") &&
          !apt.medical_record_id;
        return `
          <tr class="hover:bg-slate-50">
            <td class="px-4 py-2.5">
              <p class="font-medium text-slate-900">${escapeHtml(formatDate(apt.appointment_date))}</p>
              <p class="text-xs text-slate-500">${escapeHtml(formatTime(apt.appointment_time))}</p>
            </td>
            <td class="px-4 py-2.5">
              <p class="font-medium text-slate-900">${escapeHtml(apt.doctor_name)}</p>
              <p class="text-xs text-slate-500">${escapeHtml(apt.department_name)}</p>
            </td>
            <td class="px-4 py-2.5 text-slate-600">${escapeHtml(apt.reason || "—")}</td>
            <td class="px-4 py-2.5 capitalize">${renderBadge(apt.status, STATUS_BADGE[apt.status] || "default")}</td>
            <td class="px-4 py-2.5 text-right">
              ${isConsultable ? `<a href="/pages/dashboard/consultation.html?id=${apt.id}" class="inline-flex rounded-md bg-sky-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-800">Prescribe</a>` : ""}
              ${canViewClinical && apt.medical_record_id ? `<a href="/pages/dashboard/medical-record-detail.html?id=${apt.medical_record_id}" class="inline-flex rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">View Prescription</a>` : ""}
            </td>
          </tr>
        `;
      })
      .join("");

    const clinicalHtml = canViewClinical
      ? `
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Prescription &amp; Medical History (${clinicalHistory.length})</h2>
        ${
          clinicalHistory.length === 0
            ? `<p class="text-sm text-slate-600">No consultations or prescriptions recorded yet.</p>`
            : `<div class="space-y-4">${clinicalHistory
                .map(
                  (rec) => `
                  <div class="space-y-3 rounded-lg border border-slate-200 p-4">
                    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div>
                        <p class="text-sm font-semibold text-slate-900">${escapeHtml(formatDate(rec.appointment_date))} — ${escapeHtml(rec.doctor_name)} (${escapeHtml(rec.department_name)})</p>
                        <p class="text-xs text-slate-500">Diagnosis: ${escapeHtml(rec.diagnosis)}</p>
                      </div>
                      <a href="/pages/dashboard/medical-record-detail.html?id=${rec.id}" class="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">Full Record</a>
                    </div>
                    <div class="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                      <div><span class="font-medium text-slate-500">Symptoms: </span><span class="text-slate-800">${escapeHtml(rec.symptoms)}</span></div>
                      ${rec.treatment_notes ? `<div><span class="font-medium text-slate-500">Treatment Notes: </span><span class="text-slate-800">${escapeHtml(rec.treatment_notes)}</span></div>` : ""}
                    </div>
                    ${
                      rec.prescription_id
                        ? `<div class="rounded-md bg-slate-50 p-3 text-xs">
                            <p class="mb-1.5 font-semibold text-slate-800">Prescribed Medications${rec.prescription_instructions ? ` — ${escapeHtml(rec.prescription_instructions)}` : ""}</p>
                            ${
                              rec.items.length === 0
                                ? `<p class="text-slate-500">No items listed.</p>`
                                : `<ul class="space-y-1 text-slate-700">${rec.items
                                    .map(
                                      (it) =>
                                        `<li><span class="font-medium">${escapeHtml(it.medication_name)}</span> — ${escapeHtml(it.dosage)}, ${escapeHtml(it.frequency)}, ${escapeHtml(it.duration)}${it.notes ? ` (${escapeHtml(it.notes)})` : ""}</li>`
                                    )
                                    .join("")}</ul>`
                            }
                          </div>`
                        : ""
                    }
                  </div>
                `
                )
                .join("")}</div>`
        }
      </div>
    `
      : "";

    container.innerHTML = `
      ${renderPageHeader({
        title: patient.full_name,
        description: `Patient Code: ${patient.patient_code}`,
        actionHtml,
      })}
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Demographics &amp; Contact</h2>
        <div class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div><p class="text-slate-500">Phone</p><p class="font-medium text-slate-900">${escapeHtml(patient.phone)}</p></div>
          <div><p class="text-slate-500">Email</p><p class="font-medium text-slate-900">${escapeHtml(patient.email || "—")}</p></div>
          <div><p class="text-slate-500">Date of Birth</p><p class="font-medium text-slate-900">${escapeHtml(formatDate(patient.date_of_birth))}</p></div>
          <div><p class="text-slate-500">Gender</p><p class="font-medium capitalize text-slate-900">${escapeHtml(patient.gender || "—")}</p></div>
          <div><p class="text-slate-500">Blood Group</p>${patient.blood_group ? renderBadge(patient.blood_group, "info") : `<p class="font-medium text-slate-900">—</p>`}</div>
          <div><p class="text-slate-500">Address</p><p class="font-medium text-slate-900">${escapeHtml(patient.address || "—")}</p></div>
          <div><p class="text-slate-500">Emergency Contact</p><p class="font-medium text-slate-900">${escapeHtml(patient.emergency_contact_name || "—")}</p></div>
          <div><p class="text-slate-500">Emergency Phone</p><p class="font-medium text-slate-900">${escapeHtml(patient.emergency_contact_phone || "—")}</p></div>
        </div>
      </div>

      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-base font-semibold text-slate-900">Appointments</h2>
        ${
          appointments.length === 0
            ? `<p class="text-sm text-slate-600">No appointments found for this patient.</p>`
            : `<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600"><tr><th class="px-4 py-2.5">Date &amp; Time</th><th class="px-4 py-2.5">Doctor</th><th class="px-4 py-2.5">Reason</th><th class="px-4 py-2.5">Status</th><th class="px-4 py-2.5 text-right">Action</th></tr></thead><tbody class="divide-y divide-slate-200">${aptRows}</tbody></table></div>`
        }
      </div>

      ${clinicalHtml}
    `;

    document.getElementById("edit-pat-detail-btn")?.addEventListener("click", () => {
      openPatientModal(patient, load);
    });
  }

  await load();
}

export async function initProfilePage() {
  const user = await initDashboardLayout(["patient"]);
  if (!user) return;

  const container = document.getElementById("main-content");
  const { patient } = await api.get("/api/patients/me");

  container.innerHTML = `
    ${renderPageHeader({
      title: "My Profile",
      description: `Patient Code: ${patient.patient_code}`,
    })}
    <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 class="mb-4 text-base font-semibold text-slate-900">Personal &amp; Emergency Information</h2>
      <form id="profile-form" class="space-y-4">
        <div id="profile-error" class="hidden rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"></div>
        ${buildPatientFieldsHtml(patient)}
        <div class="flex justify-end border-t border-slate-200 pt-4">
          <button type="submit" id="profile-submit" class="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">Update Profile</button>
        </div>
      </form>
    </div>
  `;

  document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errBox = document.getElementById("profile-error");
    const submitBtn = document.getElementById("profile-submit");
    errBox.classList.add("hidden");
    submitBtn.disabled = true;
    submitBtn.textContent = "Saving...";

    try {
      const res = await api.put("/api/patients/me", readPatientPayload(e.target));
      showNotification(res.message || "Profile updated successfully.");
    } catch (err) {
      errBox.textContent = err.message || "Failed to update profile.";
      errBox.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Update Profile";
    }
  });
}
