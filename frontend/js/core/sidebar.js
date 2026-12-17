import { getCachedUser, logout, requireAuth } from "./auth.js";
import { getNavItemsForRole, NAV_ICONS } from "./navigation.js";
import { escapeHtml } from "./utils.js";

let currentSessionUser = null;
let listenersBound = false;

const ROUTE_LOADERS = {
  "/pages/dashboard/index.html": { title: "Dashboard — Hospital Management System", load: () => import("../modules/dashboard.js").then((m) => m.initDashboardPage()) },
  "/pages/dashboard/": { title: "Dashboard — Hospital Management System", load: () => import("../modules/dashboard.js").then((m) => m.initDashboardPage()) },
  "/pages/dashboard/users.html": { title: "Users & Staff — Hospital Management System", load: () => import("../modules/users.js").then((m) => m.initUsersPage()) },
  "/pages/dashboard/departments.html": { title: "Departments — Hospital Management System", load: () => import("../modules/departments.js").then((m) => m.initDepartmentsPage()) },
  "/pages/dashboard/doctors.html": { title: "Doctors — Hospital Management System", load: () => import("../modules/doctors.js").then((m) => m.initDoctorsPage()) },
  "/pages/dashboard/doctor-detail.html": { title: "Doctor Details — Hospital Management System", load: () => import("../modules/doctors.js").then((m) => m.initDoctorDetailPage()) },
  "/pages/dashboard/patients.html": { title: "Patients — Hospital Management System", load: () => import("../modules/patients.js").then((m) => m.initPatientsPage()) },
  "/pages/dashboard/patient-detail.html": { title: "Patient Details — Hospital Management System", load: () => import("../modules/patients.js").then((m) => m.initPatientDetailPage()) },
  "/pages/dashboard/profile.html": { title: "My Profile — Hospital Management System", load: () => import("../modules/patients.js").then((m) => m.initProfilePage()) },
  "/pages/dashboard/appointments.html": { title: "Appointments — Hospital Management System", load: () => import("../modules/appointments.js").then((m) => m.initAppointmentsPage()) },
  "/pages/dashboard/consultation.html": { title: "Consultation — Hospital Management System", load: () => import("../modules/medical-records.js").then((m) => m.initConsultationPage()) },
  "/pages/dashboard/medical-records.html": { title: "Medical Records — Hospital Management System", load: () => import("../modules/medical-records.js").then((m) => m.initMedicalRecordsPage()) },
  "/pages/dashboard/medical-record-detail.html": { title: "Consultation Record — Hospital Management System", load: () => import("../modules/medical-records.js").then((m) => m.initMedicalRecordDetailPage()) },
  "/pages/dashboard/billing.html": { title: "Billing & Payments — Hospital Management System", load: () => import("../modules/billing.js").then((m) => m.initBillingPage()) },
  "/pages/dashboard/bill-detail.html": { title: "Invoice Details — Hospital Management System", load: () => import("../modules/billing.js").then((m) => m.initBillDetailPage()) },
  "/pages/dashboard/reports.html": { title: "Reports & Analytics — Hospital Management System", load: () => import("../modules/reports.js").then((m) => m.initReportsPage()) },
};

function renderSidebarNavLinks(navItems, currentPath) {
  return navItems
    .map((item) => {
      const isActive = item.match.some((p) => currentPath === p);
      const linkClass = isActive
        ? "bg-gradient-to-r from-[#1d6fe8] to-[#175cd3] text-white shadow-[0_4px_14px_rgba(29,111,232,0.35)]"
        : "text-slate-300/90 hover:bg-white/[0.07] hover:text-white";
      return `
        <a href="${item.href}" data-nav-href="${item.href}" class="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all ${linkClass}">
          <span class="${isActive ? "text-white" : "text-slate-400"}">${NAV_ICONS[item.icon] || ""}</span>
          <span class="truncate">${escapeHtml(item.label)}</span>
        </a>
      `;
    })
    .join("");
}

function updateActiveNavLinks(user) {
  const navItems = getNavItemsForRole(user.role);
  const currentPath = window.location.pathname;
  document.querySelectorAll("[data-sidebar-nav]").forEach((navEl) => {
    navEl.innerHTML = renderSidebarNavLinks(navItems, currentPath);
  });
}

function renderSidebarHtml(user, navItems, currentPath) {
  const initial = escapeHtml((user.name?.trim()[0] || "U").toUpperCase());
  const linksHtml = renderSidebarNavLinks(navItems, currentPath);

  return `
    <div class="relative flex h-full flex-col overflow-hidden bg-[#0e1b33] text-slate-200">
      <div aria-hidden="true" class="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-blue-600/15 blur-3xl"></div>
      <div class="flex h-16 shrink-0 items-center gap-3 px-5 pt-1">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1d6fe8] text-white shadow-[0_4px_12px_rgba(29,111,232,0.4)]">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
        </div>
        <div class="min-w-0">
          <p class="truncate text-[15px] font-semibold tracking-tight text-white">HMS Portal</p>
          <p class="truncate text-xs text-slate-400">Hospital System</p>
        </div>
      </div>

      <nav data-sidebar-nav class="relative z-10 flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        ${linksHtml}
      </nav>

      <div class="relative z-10 border-t border-white/10 px-4 py-3.5">
        <div id="sidebar-user-menu" class="mb-2 hidden rounded-xl border border-white/10 bg-[#152645] p-2 shadow-xl">
          <div class="mb-2 flex items-center justify-between px-2 py-1">
            <span class="text-[11px] uppercase tracking-wider text-slate-400">Role</span>
            <span class="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium uppercase text-sky-800">${escapeHtml(user.role)}</span>
          </div>
          <button type="button" data-logout-btn class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-red-300 transition-colors hover:bg-white/10 hover:text-red-200">
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
            <span>Sign out</span>
          </button>
        </div>

        <button type="button" id="sidebar-user-toggle" class="flex w-full items-center justify-between gap-2.5 rounded-xl p-1 text-left transition-colors hover:bg-white/[0.06]">
          <div class="flex min-w-0 items-center gap-3">
            <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#243b61] text-sm font-semibold text-blue-200">${initial}</div>
            <div class="min-w-0">
              <p class="truncate text-sm font-medium text-white">${escapeHtml(user.name)}</p>
              <p class="truncate text-xs text-slate-400">${escapeHtml(user.email)}</p>
            </div>
          </div>
          <svg class="h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
        </button>
      </div>
    </div>
  `;
}

function mountShell(user) {
  const mainContent = document.getElementById("main-content");
  if (!mainContent) return;

  const navItems = getNavItemsForRole(user.role);
  const currentPath = window.location.pathname;
  const initial = escapeHtml((user.name?.trim()[0] || "U").toUpperCase());

  const shell = document.createElement("div");
  shell.id = "hms-dashboard-shell";
  shell.className = "min-h-screen bg-[#f4f7fb] text-slate-900 lg:flex";

  shell.innerHTML = `
    <aside class="hidden w-64 shrink-0 print:hidden lg:sticky lg:top-0 lg:block lg:h-screen">
      ${renderSidebarHtml(user, navItems, currentPath)}
    </aside>

    <div id="mobile-drawer" class="fixed inset-0 z-50 hidden lg:hidden print:hidden">
      <div id="mobile-backdrop" class="fixed inset-0 bg-slate-900/60"></div>
      <aside class="relative z-10 h-full w-64 shadow-2xl">
        <button type="button" id="mobile-close-btn" aria-label="Close navigation" class="absolute right-3 top-4 z-20 rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
        </button>
        ${renderSidebarHtml(user, navItems, currentPath)}
      </aside>
    </div>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6 print:hidden">
        <div class="flex items-center gap-3">
          <button type="button" id="mobile-open-btn" aria-label="Open navigation" class="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
            <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
          </button>

          <div class="flex items-center gap-2.5">
            <div class="hidden h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 sm:flex">
              <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v4"/><path d="M14 14h-4"/><path d="M14 18h-4"/><path d="M14 8h-4"/><path d="M18 12h2a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h2"/><path d="M18 22V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v18"/></svg>
            </div>
            <span class="text-[15px] font-semibold tracking-tight text-slate-900">City Care Hospital</span>
            <span class="mx-1 hidden h-5 w-px bg-slate-200 md:inline-block"></span>
            <span class="hidden text-xs text-slate-500 md:inline">Better Care. Healthier Tomorrow.</span>
          </div>
        </div>

        <div class="flex items-center gap-2.5 sm:gap-4">
          <form id="quick-search-form" class="relative hidden md:block">
            <svg class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input id="quick-search-input" type="text" placeholder="Search anything..." class="h-10 w-64 rounded-full border border-slate-200 bg-white pl-10 pr-16 text-sm text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-blue-500 focus:outline-none lg:w-72" />
            <kbd class="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-400">Ctrl + K</kbd>
          </form>

          <div id="bell-wrapper" class="relative">
            <button type="button" id="bell-toggle" aria-label="Notifications" class="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100">
              <svg class="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
            </button>
            <div id="bell-popover" class="absolute right-0 mt-2 hidden w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              <p class="text-xs font-semibold text-slate-900">Notifications</p>
              <p class="mt-1 text-xs text-slate-500">Check upcoming schedules and open items in your portal.</p>
              <div class="mt-3 flex flex-col gap-1.5 border-t border-slate-100 pt-2">
                <a href="/pages/dashboard/appointments.html" class="rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50">View Appointments →</a>
                ${user.role !== "doctor" ? `<a href="/pages/dashboard/billing.html" class="rounded-lg px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">View Billing &amp; Invoices →</a>` : ""}
              </div>
            </div>
          </div>

          <div id="topbar-menu-wrapper" class="relative">
            <button type="button" id="topbar-menu-toggle" class="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100">
              <div class="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">${initial}</div>
              <span class="hidden text-sm font-medium text-slate-800 sm:inline">${escapeHtml(user.name)}</span>
              <svg class="hidden h-4 w-4 text-slate-400 sm:inline" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </button>

            <div id="topbar-menu-popover" class="absolute right-0 mt-2 hidden w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
              <div class="border-b border-slate-100 px-3 py-2">
                <p class="truncate text-sm font-medium text-slate-900">${escapeHtml(user.name)}</p>
                <p class="truncate text-xs text-slate-500">${escapeHtml(user.email)}</p>
                <span class="mt-1.5 inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium uppercase text-sky-800">${escapeHtml(user.role)}</span>
              </div>
              <div class="pt-1">
                ${user.role === "patient" ? `<a href="/pages/dashboard/profile.html" class="block rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">My Profile</a>` : ""}
                <button type="button" data-logout-btn class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50">
                  <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main id="layout-main-slot" class="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6"></main>
    </div>
  `;

  mainContent.parentNode.insertBefore(shell, mainContent);
  document.getElementById("layout-main-slot").appendChild(mainContent);
  mainContent.classList.remove("hidden");

  bindShellEvents(shell, user);
}

function bindShellEvents(shell, user) {
  const drawer = document.getElementById("mobile-drawer");
  document.getElementById("mobile-open-btn")?.addEventListener("click", () => drawer.classList.remove("hidden"));
  document.getElementById("mobile-close-btn")?.addEventListener("click", () => drawer.classList.add("hidden"));
  document.getElementById("mobile-backdrop")?.addEventListener("click", () => drawer.classList.add("hidden"));

  const sidebarMenu = document.getElementById("sidebar-user-menu");
  document.getElementById("sidebar-user-toggle")?.addEventListener("click", () => {
    sidebarMenu?.classList.toggle("hidden");
  });

  const bellPopover = document.getElementById("bell-popover");
  document.getElementById("bell-toggle")?.addEventListener("click", (e) => {
    e.stopPropagation();
    bellPopover?.classList.toggle("hidden");
    document.getElementById("topbar-menu-popover")?.classList.add("hidden");
  });

  const topbarPopover = document.getElementById("topbar-menu-popover");
  document.getElementById("topbar-menu-toggle")?.addEventListener("click", (e) => {
    e.stopPropagation();
    topbarPopover?.classList.toggle("hidden");
    bellPopover?.classList.add("hidden");
  });

  document.getElementById("quick-search-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("quick-search-input");
    const q = input?.value.trim();
    if (!q) return;

    const navItems = getNavItemsForRole(user.role);
    const matched = navItems.find((item) => item.label.toLowerCase().includes(q.toLowerCase()));
    if (input) input.value = "";
    if (matched) {
      navigateTo(matched.href);
      return;
    }
    if (user.role === "patient") {
      navigateTo(`/pages/dashboard/appointments.html?search=${encodeURIComponent(q)}`);
    } else {
      navigateTo(`/pages/dashboard/patients.html?search=${encodeURIComponent(q)}`);
    }
  });

  shell.querySelectorAll("[data-logout-btn]").forEach((btn) => {
    btn.addEventListener("click", () => logout());
  });

  if (listenersBound) return;
  listenersBound = true;

  document.addEventListener("click", (e) => {
    if (!document.getElementById("bell-wrapper")?.contains(e.target)) {
      document.getElementById("bell-popover")?.classList.add("hidden");
    }
    if (!document.getElementById("topbar-menu-wrapper")?.contains(e.target)) {
      document.getElementById("topbar-menu-popover")?.classList.add("hidden");
    }

    // Intercept internal dashboard links for smooth zero-jerk navigation
    const link = e.target.closest?.("a[href]");
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank") return;

    const url = new URL(link.href, window.location.origin);
    if (url.origin !== window.location.origin) return;
    if (ROUTE_LOADERS[url.pathname]) {
      e.preventDefault();
      navigateTo(url.pathname + url.search);
    }
  });

  window.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      document.getElementById("quick-search-input")?.focus();
    }
    if (e.key === "Escape") {
      document.getElementById("bell-popover")?.classList.add("hidden");
      document.getElementById("topbar-menu-popover")?.classList.add("hidden");
      document.getElementById("sidebar-user-menu")?.classList.add("hidden");
    }
  });

  window.addEventListener("popstate", () => {
    loadCurrentRoute();
  });
}

async function loadCurrentRoute() {
  const route = ROUTE_LOADERS[window.location.pathname];
  if (!route) {
    window.location.reload();
    return;
  }

  document.title = route.title;
  document.getElementById("mobile-drawer")?.classList.add("hidden");
  document.getElementById("bell-popover")?.classList.add("hidden");
  document.getElementById("topbar-menu-popover")?.classList.add("hidden");

  if (currentSessionUser) {
    updateActiveNavLinks(currentSessionUser);
  }

  const mainContent = document.getElementById("main-content");
  if (mainContent) {
    mainContent.innerHTML = `
      <div class="space-y-4 animate-pulse">
        <div class="h-8 w-48 rounded-lg bg-slate-200/80"></div>
        <div class="h-32 rounded-xl bg-white border border-slate-200"></div>
      </div>
    `;
  }

  await route.load();
}

export function navigateTo(url) {
  const target = new URL(url, window.location.origin);
  if (target.pathname + target.search === window.location.pathname + window.location.search) {
    return;
  }
  window.history.pushState({}, "", target.pathname + target.search);
  loadCurrentRoute();
}

export async function initDashboardLayout(allowedRoles) {
  // Fast path: shell is already mounted during SPA navigation
  if (document.getElementById("hms-dashboard-shell") && currentSessionUser) {
    if (Array.isArray(allowedRoles) && !allowedRoles.includes(currentSessionUser.role)) {
      navigateTo("/pages/dashboard/index.html");
      return null;
    }
    updateActiveNavLinks(currentSessionUser);
    return currentSessionUser;
  }

  // Initial load: mount shell immediately from cached user (zero sidebar flash)
  const cached = getCachedUser();
  if (cached && !document.getElementById("hms-dashboard-shell")) {
    if (!Array.isArray(allowedRoles) || allowedRoles.includes(cached.role)) {
      mountShell(cached);
    }
  }

  // Verify live session & role with Express backend
  const user = await requireAuth(allowedRoles);
  if (!user) return null;

  currentSessionUser = user;
  if (!document.getElementById("hms-dashboard-shell")) {
    mountShell(user);
  } else {
    updateActiveNavLinks(user);
  }

  return user;
}
