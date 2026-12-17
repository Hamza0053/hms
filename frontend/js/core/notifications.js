import { escapeHtml } from "./utils.js";

function getToastContainer() {
  let container = document.getElementById("hms-toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "hms-toast-container";
    container.className =
      "fixed bottom-4 right-4 z-[100] flex max-w-sm flex-col gap-2 print:hidden";
    document.body.appendChild(container);
  }
  return container;
}

export function showNotification(message, type = "success") {
  const container = getToastContainer();
  const toast = document.createElement("div");
  const styles =
    type === "error"
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-emerald-200 bg-emerald-50 text-emerald-800";

  toast.className = `rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-opacity ${styles}`;
  toast.innerHTML = escapeHtml(message);
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("opacity-0");
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}
