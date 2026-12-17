import { escapeHtml } from "./utils.js";

const BADGE_VARIANTS = {
  default: "bg-slate-100 text-slate-700",
  info: "bg-sky-100 text-sky-800",
  success: "bg-emerald-100 text-emerald-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-800",
};

export function renderBadge(label, variant = "default", extraClass = "") {
  const cls = BADGE_VARIANTS[variant] || BADGE_VARIANTS.default;
  return `<span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls} ${extraClass}">${escapeHtml(label)}</span>`;
}

export function renderPageHeader({ title, description = "", actionHtml = "" }) {
  return `
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight text-slate-900">${escapeHtml(title)}</h1>
        ${description ? `<p class="mt-1 text-sm text-slate-600">${escapeHtml(description)}</p>` : ""}
      </div>
      ${actionHtml ? `<div class="shrink-0">${actionHtml}</div>` : ""}
    </div>
  `;
}

export function renderStatCard({ title, value, subtitle = "", iconSvg = "" }) {
  return `
    <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-sm font-medium text-slate-500">${escapeHtml(title)}</p>
          <p class="mt-2 text-2xl font-bold tracking-tight text-slate-900">${escapeHtml(value)}</p>
          ${subtitle ? `<p class="mt-1 text-xs text-slate-500">${escapeHtml(subtitle)}</p>` : ""}
        </div>
        ${iconSvg ? `<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">${iconSvg}</div>` : ""}
      </div>
    </div>
  `;
}

export function renderEmptyState({ title, description = "", actionHtml = "" }) {
  return `
    <div class="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <p class="text-base font-semibold text-slate-900">${escapeHtml(title)}</p>
      ${description ? `<p class="mt-1 text-sm text-slate-500">${escapeHtml(description)}</p>` : ""}
      ${actionHtml ? `<div class="mt-4 inline-flex">${actionHtml}</div>` : ""}
    </div>
  `;
}

export function renderPagination({ page, totalPages, total }) {
  if (totalPages <= 1) return "";
  return `
    <div class="flex items-center justify-between border-t border-slate-200 px-6 py-3 text-sm text-slate-600">
      <span>Page ${page} of ${totalPages} (${total} total)</span>
      <div class="flex gap-2">
        ${page > 1 ? `<button type="button" data-page="${page - 1}" class="rounded-md border border-slate-300 bg-white px-3 py-1 hover:bg-slate-50">Previous</button>` : ""}
        ${page < totalPages ? `<button type="button" data-page="${page + 1}" class="rounded-md border border-slate-300 bg-white px-3 py-1 hover:bg-slate-50">Next</button>` : ""}
      </div>
    </div>
  `;
}
