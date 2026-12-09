import { APP_CONFIG } from "../config/appConfig.js";
import { escapeHtml, formatBytes, formatDate } from "../utils/formatters.js";
import {
  getSupabaseClient,
  resetSupabaseClient,
  resolveSupabaseCredentials,
} from "../services/supabaseClient.js";
import {
  deleteTestimonialRecord,
  fetchAllTestimonials,
  updateTestimonialRecord,
  uploadTestimonialRecord,
} from "../services/testimonialService.js";
import { registerServiceWorker } from "../pwa/registerSw.js";

let currentUser = null;
let allData = [];
let filteredData = [];
let uniqueYears = [];
let viewerCurrentIndex = -1;
let uploadFilesToProcess = [];
let isAdminViewActive = false;

const setupView = document.getElementById("setup-view");
const loginView = document.getElementById("login-view");
const appView = document.getElementById("app-view");
const publicView = document.getElementById("public-view");

const showToast = (message, type = "success") => {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  const icon = type === "success" ? "ph-check-circle" : "ph-warning-circle";
  toast.innerHTML = `<i class="ph-fill ${icon}"></i> ${escapeHtml(message)}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "fadeOut 0.3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

const openModal = (id) => document.getElementById(id)?.classList.add("active");
const closeModal = (id) => document.getElementById(id)?.classList.remove("active");

const hideAllViews = () => {
  setupView?.classList.add("hidden");
  loginView?.classList.add("hidden");
  appView?.classList.add("hidden");
  publicView?.classList.add("hidden");
};

const extractYears = () => {
  const years = new Set(allData.map((d) => d.year));
  years.add(new Date().getFullYear());
  uniqueYears = Array.from(years).sort((a, b) => b - a);

  const populateSelect = (id, prepend = '<option value="ALL">All Years</option>') => {
    const el = document.getElementById(id);
    if (!el) return;
    const current = el.value;
    el.innerHTML = prepend;
    uniqueYears.forEach((y) => {
      el.innerHTML += `<option value="${y}">${y}</option>`;
    });
    if (uniqueYears.includes(parseInt(current, 10))) {
      el.value = current;
    }
  };

  populateSelect("pub-filter-year");
  populateSelect("admin-filter-year");

  const upYear = document.getElementById("upload-year");
  if (upYear) {
    upYear.innerHTML = "";
    uniqueYears.forEach((y) => {
      upYear.innerHTML += `<option value="${y}">${y}</option>`;
    });
    upYear.innerHTML += `<option value="NEW">+ Add New Year</option>`;
  }
};

const updateAdminStats = () => {
  const total = filteredData.length;
  const testi = filteredData.filter((d) => d.status === "TESTIMONIAL").length;
  document.getElementById("stat-total").innerText = total;
  document.getElementById("stat-testi").innerText = testi;
  document.getElementById("stat-nontesti").innerText = total - testi;
  document.getElementById("stat-years").innerText = new Set(filteredData.map((d) => d.year)).size;
};

const renderGrid = () => {
  const gridId = isAdminViewActive ? "admin-image-grid" : "public-image-grid";
  const grid = document.getElementById(gridId);
  if (!grid) return;
  grid.innerHTML = "";

  if (filteredData.length === 0) {
    grid.innerHTML =
      '<div class="empty-state"><i class="ph ph-folder-open"></i><h3>No results found</h3><p>Try adjusting your filters.</p></div>';
    return;
  }

  const fragment = document.createDocumentFragment();

  filteredData.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "img-card";

    const safeFileName = escapeHtml(item.file_name);
    const safeId = escapeHtml(item.id);
    const safeUrl = escapeHtml(item.image_url);
    const safeYear = escapeHtml(item.year);
    const statusLabel = item.status === "TESTIMONIAL" ? "VERIFIED" : "UPDATE";
    const statusClass = item.status === "TESTIMONIAL" ? "badge-testi" : "badge-nontesti";

    const adminActions = isAdminViewActive
      ? `
        <div class="img-actions">
          <button type="button" data-action="download" data-id="${safeId}"><i class="ph ph-download-simple"></i> DL</button>
          <button type="button" data-action="edit" data-id="${safeId}"><i class="ph ph-pencil-simple"></i> Edit</button>
          <button type="button" class="del-btn" data-action="delete" data-id="${safeId}"><i class="ph ph-trash"></i> Del</button>
        </div>`
      : "";

    card.innerHTML = `
      <div class="img-thumb-container" data-action="view" data-index="${index}">
        <span class="badge badge-year">${safeYear}</span>
        <span class="badge ${statusClass}">${statusLabel}</span>
        <img src="${safeUrl}" class="img-thumb" loading="lazy" alt="${safeFileName}" onerror="this.src='https://placehold.co/400x300/111a30/38BDF8?text=Error'">
        <div class="img-thumb-overlay"><i class="ph ph-arrows-out" style="font-size: 32px; color: white;"></i></div>
      </div>
      <div class="img-meta" style="${isAdminViewActive ? "" : "padding-bottom:16px;"}">
        <div class="img-name" title="${safeFileName}">${isAdminViewActive ? safeFileName : "Customer Record"}</div>
        <div class="img-details">
          <span>${isAdminViewActive ? formatBytes(item.file_size) : "ID: " + escapeHtml(String(item.id).split("-")[0])}</span>
          <span>${formatDate(item.created_at)}</span>
        </div>
      </div>
      ${adminActions}
    `;

    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
};

const applyFilters = () => {
  const prefix = isAdminViewActive ? "admin" : "pub";
  const yearF = document.getElementById(`${prefix}-filter-year`).value;
  const statusF = document.getElementById(`${prefix}-filter-status`).value;
  const searchQ = document.getElementById(`${prefix}-search-input`).value.toLowerCase();

  filteredData = allData.filter((item) => {
    const matchYear = yearF === "ALL" || String(item.year) === String(yearF);
    const matchStatus = statusF === "ALL" || item.status === statusF;
    const matchSearch =
      String(item.file_name || "").toLowerCase().includes(searchQ) ||
      String(item.year || "").includes(searchQ);
    return matchYear && matchStatus && matchSearch;
  });

  if (isAdminViewActive) updateAdminStats();
  renderGrid();
};

const loadData = async () => {
  try {
    allData = await fetchAllTestimonials();
    extractYears();
    applyFilters();
  } catch (error) {
    showToast(`Failed to load data: ${error.message}`, "error");
  }
};

const checkAuth = async (forcePublic = false) => {
  const client = getSupabaseClient();
  const {
    data: { session },
  } = await client.auth.getSession();

  hideAllViews();

  if (session && !forcePublic) {
    currentUser = session.user;
    appView.classList.remove("hidden");
    isAdminViewActive = true;
  } else {
    currentUser = null;
    publicView.classList.remove("hidden");
    isAdminViewActive = false;
  }

  await loadData();
};

const initApp = async () => {
  const { url, key } = resolveSupabaseCredentials();
  hideAllViews();

  if (url && key) {
    try {
      getSupabaseClient();
      await checkAuth();
    } catch {
      showToast("Invalid Supabase configuration", "error");
      localStorage.removeItem("sb_url");
      localStorage.removeItem("sb_key");
      resetSupabaseClient();
      setupView.classList.remove("hidden");
    }
  } else {
    setupView.classList.remove("hidden");
  }
};

// Viewer logic
const openViewer = (index) => {
  if (index < 0 || index >= filteredData.length) return;
  viewerCurrentIndex = index;
  const item = filteredData[index];
  document.getElementById("viewer-image").src = item.image_url;
  document.getElementById("viewer-meta-text").innerText = `${item.year} • ${item.status}`;
  openModal("viewer-modal");
};

const downloadImage = async (url, filename) => {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
};

const openEditModal = (id) => {
  const item = allData.find((d) => d.id === id);
  if (!item) return;
  document.getElementById("edit-id").value = item.id;
  document.getElementById("edit-filename").value = item.file_name;
  document.getElementById("edit-year").value = item.year;
  document.getElementById("edit-status").value = item.status;
  document.getElementById("edit-old-url").value = item.image_url;
  openModal("edit-modal");
};

const openDeleteModal = (id, url) => {
  document.getElementById("delete-id").value = id;
  document.getElementById("delete-url").value = url;
  openModal("delete-modal");
};

// Event delegation for public & admin grids (prevents inline onclick XSS)
const bindGridDelegation = (gridId) => {
  const grid = document.getElementById(gridId);
  if (!grid) return;

  grid.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    if (action === "view") {
      openViewer(parseInt(target.dataset.index, 10));
      return;
    }

    const item = allData.find((d) => String(d.id) === String(target.dataset.id));
    if (!item) return;

    if (action === "download") downloadImage(item.image_url, item.file_name);
    else if (action === "edit") openEditModal(item.id);
    else if (action === "delete") openDeleteModal(item.id, item.image_url);
  });
};

const handleFileSelection = (files) => {
  uploadFilesToProcess = [];
  const previewList = document.getElementById("upload-preview-list");
  previewList.innerHTML = "";
  let valid = 0;
  let invalid = 0;

  Array.from(files).forEach((file) => {
    let isValid = true;
    let err = "";

    if (!APP_CONFIG.upload.allowedMimeTypes.includes(file.type)) {
      isValid = false;
      err = "Not a PNG";
    } else if (file.size > APP_CONFIG.upload.maxFileSizeBytes) {
      isValid = false;
      err = "Exceeds 1MB";
    }

    if (isValid) {
      valid++;
      uploadFilesToProcess.push(file);
    } else {
      invalid++;
    }

    previewList.innerHTML += `
      <div class="preview-item ${isValid ? "success" : "error"}">
        <span>${escapeHtml(file.name)} <span style="color:var(--text-muted)">(${formatBytes(file.size)})</span></span>
        <span>${
          isValid
            ? '<i class="ph ph-check" style="color:var(--success)"></i> Valid'
            : `<i class="ph ph-warning-circle" style="color:var(--danger)"></i> ${escapeHtml(err)}`
        }</span>
      </div>`;
  });

  document.getElementById("upload-preview-container").classList.remove("hidden");
  document.getElementById("upload-stats-text").innerHTML =
    `Selected: ${files.length} | Valid: <span style="color:var(--success)">${valid}</span> | Invalid: <span style="color:var(--danger)">${invalid}</span>`;
  const btn = document.getElementById("btn-start-upload");
  btn.disabled = valid === 0;
  btn.innerText = `Upload ${valid} Files`;
};

const bindEvents = () => {
  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", (e) => closeModal(e.currentTarget.dataset.close));
  });

  document.getElementById("btn-save-setup").addEventListener("click", () => {
    const u = document.getElementById("setup-url").value.trim();
    const k = document.getElementById("setup-key").value.trim();
    if (u && k) {
      localStorage.setItem("sb_url", u);
      localStorage.setItem("sb_key", k);
      resetSupabaseClient();
      initApp();
    } else {
      showToast("Enter URL and Key", "error");
    }
  });

  document.getElementById("link-admin-login").addEventListener("click", (e) => {
    e.preventDefault();
    hideAllViews();
    loginView.classList.remove("hidden");
  });

  document.getElementById("btn-back-public").addEventListener("click", () => {
    checkAuth(true);
  });

  document.getElementById("login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;
    const btn = document.getElementById("btn-login");
    btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Signing in...';
    btn.disabled = true;

    try {
      const client = getSupabaseClient();
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) {
        showToast(error.message, "error");
      } else {
        showToast("Login successful");
        await checkAuth();
        document.getElementById("login-form").reset();
      }
    } finally {
      btn.innerHTML = '<i class="ph ph-sign-in"></i> Sign In';
      btn.disabled = false;
    }
  });

  document.getElementById("btn-logout").addEventListener("click", async () => {
    const client = getSupabaseClient();
    await client.auth.signOut();
    await checkAuth();
  });

  ["pub", "admin"].forEach((prefix) => {
    document.getElementById(`${prefix}-filter-year`).addEventListener("change", applyFilters);
    document.getElementById(`${prefix}-filter-status`).addEventListener("change", applyFilters);
    document.getElementById(`${prefix}-search-input`).addEventListener("input", applyFilters);
  });

  bindGridDelegation("public-image-grid");
  bindGridDelegation("admin-image-grid");

  document.getElementById("viewer-prev").addEventListener("click", () => openViewer(viewerCurrentIndex - 1));
  document.getElementById("viewer-next").addEventListener("click", () => openViewer(viewerCurrentIndex + 1));
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("viewer-modal").classList.contains("active")) return;
    if (e.key === "Escape") closeModal("viewer-modal");
    if (e.key === "ArrowLeft") openViewer(viewerCurrentIndex - 1);
    if (e.key === "ArrowRight") openViewer(viewerCurrentIndex + 1);
  });

  const dropZone = document.getElementById("drop-zone");
  const fileInput = document.getElementById("file-input");
  const uploadYearSelect = document.getElementById("upload-year");
  const uploadNewYearInput = document.getElementById("upload-new-year");

  uploadYearSelect.addEventListener("change", (e) => {
    if (e.target.value === "NEW") {
      uploadNewYearInput.classList.remove("hidden");
      uploadNewYearInput.focus();
    } else {
      uploadNewYearInput.classList.add("hidden");
    }
  });

  document.getElementById("btn-open-upload").addEventListener("click", () => {
    uploadFilesToProcess = [];
    document.getElementById("upload-preview-container").classList.add("hidden");
    document.getElementById("upload-progress-container").style.display = "none";
    document.getElementById("upload-progress").style.width = "0%";
    document.getElementById("btn-start-upload").disabled = true;
    openModal("upload-modal");
  });

  dropZone.addEventListener("click", () => fileInput.click());
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    handleFileSelection(e.dataTransfer.files);
  });
  fileInput.addEventListener("change", (e) => handleFileSelection(e.target.files));

  document.getElementById("btn-start-upload").addEventListener("click", async () => {
    if (uploadFilesToProcess.length === 0) return;

    let year = uploadYearSelect.value;
    if (year === "NEW") {
      year = uploadNewYearInput.value;
      if (!year || Number.isNaN(Number(year))) {
        showToast("Invalid year", "error");
        return;
      }
    }

    const status = document.getElementById("upload-status").value;
    const btn = document.getElementById("btn-start-upload");
    btn.disabled = true;
    document.getElementById("upload-progress-container").style.display = "block";
    const progressBar = document.getElementById("upload-progress");

    let successCount = 0;
    const total = uploadFilesToProcess.length;

    for (let i = 0; i < total; i++) {
      const file = uploadFilesToProcess[i];
      btn.innerText = `Uploading... ${i + 1} / ${total}`;
      progressBar.style.width = `${((i + 1) / total) * 100}%`;

      try {
        await uploadTestimonialRecord({
          file,
          year: parseInt(year, 10),
          status,
          userId: currentUser.id,
        });
        successCount++;
      } catch (err) {
        console.error("Upload failed:", err);
      }
    }

    showToast(`${successCount}/${total} files uploaded.`);
    closeModal("upload-modal");
    await loadData();
  });

  document.getElementById("btn-save-edit").addEventListener("click", async () => {
    const id = document.getElementById("edit-id").value;
    const year = document.getElementById("edit-year").value;
    const status = document.getElementById("edit-status").value;
    const oldUrl = document.getElementById("edit-old-url").value;
    const item = allData.find((d) => d.id === id);

    if (!item || (String(item.year) === String(year) && item.status === status)) {
      closeModal("edit-modal");
      return;
    }

    const btn = document.getElementById("btn-save-edit");
    btn.innerText = "Saving...";
    btn.disabled = true;

    try {
      await updateTestimonialRecord({ id, year, status, oldUrl });
      showToast("Updated successfully");
      closeModal("edit-modal");
      await loadData();
    } catch (err) {
      showToast(`Update failed: ${err.message}`, "error");
    } finally {
      btn.innerText = "Save Changes";
      btn.disabled = false;
    }
  });

  document.getElementById("btn-confirm-delete").addEventListener("click", async () => {
    const id = document.getElementById("delete-id").value;
    const imageUrl = document.getElementById("delete-url").value;
    const btn = document.getElementById("btn-confirm-delete");
    btn.innerText = "Deleting...";
    btn.disabled = true;

    try {
      await deleteTestimonialRecord({ id, imageUrl });
      showToast("Deleted");
      closeModal("delete-modal");
      await loadData();
    } catch {
      showToast("Delete failed", "error");
    } finally {
      btn.innerText = "Delete";
      btn.disabled = false;
    }
  });

  document.getElementById("btn-export").addEventListener("click", () => {
    if (filteredData.length === 0) {
      showToast("No data", "error");
      return;
    }
    let csv = "data:text/csv;charset=utf-8,ID,Year,Status,File Name,Size,Created,URL\n";
    filteredData.forEach((r) => {
      csv += `${r.id},${r.year},${r.status},${String(r.file_name).replace(/,/g, "")},${r.file_size},${r.created_at},${r.image_url}\n`;
    });
    const a = document.createElement("a");
    a.href = encodeURI(csv);
    a.download = `export_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });
};

bindEvents();
initApp();
registerServiceWorker();
