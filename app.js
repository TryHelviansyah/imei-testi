const CONFIG = {
  SUPABASE_URL: "https://mtcihfoojiitoefrhicr.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_S9EDGNXda9XfmJvX-FWqOw_Mpja2xZz",
};

// State
let supabaseClient = null;
let currentUser = null;
let allData = [];
let filteredData = [];
let uniqueYears = [];
let viewerCurrentIndex = -1;
let uploadFilesToProcess = [];
let isAdminViewActive = false; // true = admin, false = public

// Constants
const BUCKET_NAME = "imei-testimonials";
const TABLE_NAME = "testimonials";
const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB

// DOM Views
const setupView = document.getElementById("setup-view");
const loginView = document.getElementById("login-view");
const appView = document.getElementById("app-view");
const publicView = document.getElementById("public-view");

const showToast = (message, type = "success") => {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="ph-fill ${type === "success" ? "ph-check-circle" : "ph-warning-circle"}"></i> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "fadeOut 0.3s ease forwards";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

const formatBytes = (b) => {
  if (b === 0) return "0 Bytes";
  const k = 1024,
    d = 2,
    s = ["Bytes", "KB", "MB", "GB"],
    i = Math.floor(Math.log(b) / Math.log(k));
  return parseFloat((b / Math.pow(k, i)).toFixed(d)) + " " + s[i];
};
const formatDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

const openModal = (id) => document.getElementById(id).classList.add("active");
const closeModal = (id) => document.getElementById(id).classList.remove("active");
document.querySelectorAll("[data-close]").forEach((btn) => btn.addEventListener("click", (e) => closeModal(e.currentTarget.dataset.close)));

// Init App Logic
const initApp = async () => {
  let url = CONFIG.SUPABASE_URL || localStorage.getItem("sb_url");
  let key = CONFIG.SUPABASE_ANON_KEY || localStorage.getItem("sb_key");

  hideAllViews();

  if (url && key) {
    try {
      supabaseClient = window.supabase.createClient(url, key);
      await checkAuth();
    } catch (error) {
      showToast("Invalid Supabase configuration", "error");
      localStorage.removeItem("sb_url");
      localStorage.removeItem("sb_key");
      setupView.classList.remove("hidden");
    }
  } else {
    setupView.classList.remove("hidden");
  }
};

const hideAllViews = () => {
  setupView.classList.add("hidden");
  loginView.classList.add("hidden");
  appView.classList.add("hidden");
  publicView.classList.add("hidden");
};

document.getElementById("btn-save-setup").addEventListener("click", () => {
  const u = document.getElementById("setup-url").value.trim();
  const k = document.getElementById("setup-key").value.trim();
  if (u && k) {
    localStorage.setItem("sb_url", u);
    localStorage.setItem("sb_key", k);
    initApp();
  } else {
    showToast("Enter URL and Key", "error");
  }
});

const checkAuth = async (forcePublic = false) => {
  const {
    data: { session },
  } = await supabaseClient.auth.getSession();
  hideAllViews();

  if (session && !forcePublic) {
    currentUser = session.user;
    appView.classList.remove("hidden");
    isAdminViewActive = true;
    loadData();
  } else {
    currentUser = null;
    publicView.classList.remove("hidden");
    isAdminViewActive = false;
    loadData();
  }
};

// Navigation Bindings
document.getElementById("link-admin-login").addEventListener("click", (e) => {
  e.preventDefault();
  hideAllViews();
  loginView.classList.remove("hidden");
});
document.getElementById("btn-back-public").addEventListener("click", () => {
  checkAuth(true); // Force show public view
});

document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;
  const btn = document.getElementById("btn-login");
  btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Signing in...';
  btn.disabled = true;

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  btn.innerHTML = '<i class="ph ph-sign-in"></i> Sign In';
  btn.disabled = false;

  if (error) showToast(error.message, "error");
  else {
    showToast("Login successful");
    checkAuth();
    document.getElementById("login-form").reset();
  }
});

document.getElementById("btn-logout").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  checkAuth();
});

const loadData = async () => {
  const { data, error } = await supabaseClient.from(TABLE_NAME).select("*").order("created_at", { ascending: false });
  if (error) {
    showToast("Failed to load data: " + error.message, "error");
    return;
  }
  allData = data || [];
  extractYears();
  applyFilters();
};

const extractYears = () => {
  const years = new Set(allData.map((d) => d.year));
  const currentYear = new Date().getFullYear();
  years.add(currentYear);
  uniqueYears = Array.from(years).sort((a, b) => b - a);

  // Populate Dropdowns based on active view
  const popSelect = (id, prepend = '<option value="ALL">All Years</option>') => {
    const el = document.getElementById(id);
    if (!el) return;
    const cur = el.value;
    el.innerHTML = prepend;
    uniqueYears.forEach((y) => (el.innerHTML += `<option value="${y}">${y}</option>`));
    if (uniqueYears.includes(parseInt(cur))) el.value = cur;
  };

  popSelect("pub-filter-year");
  popSelect("admin-filter-year");

  const upYear = document.getElementById("upload-year");
  if (upYear) {
    upYear.innerHTML = "";
    uniqueYears.forEach((y) => (upYear.innerHTML += `<option value="${y}">${y}</option>`));
    upYear.innerHTML += `<option value="NEW">+ Add New Year</option>`;
  }
};

const applyFilters = () => {
  // Get values based on active view
  const prefix = isAdminViewActive ? "admin" : "pub";
  const yearF = document.getElementById(`${prefix}-filter-year`).value;
  const statusF = document.getElementById(`${prefix}-filter-status`).value;
  const searchQ = document.getElementById(`${prefix}-search-input`).value.toLowerCase();

  filteredData = allData.filter((item) => {
    const matchYear = yearF === "ALL" || item.year == yearF;
    const matchStatus = statusF === "ALL" || item.status === statusF;
    const matchSearch = item.file_name.toLowerCase().includes(searchQ) || item.year.toString().includes(searchQ);
    return matchYear && matchStatus && matchSearch;
  });

  if (isAdminViewActive) updateAdminStats();
  renderGrid();
};

// Attach listeners for both public and admin inputs
["pub", "admin"].forEach((p) => {
  document.getElementById(`${p}-filter-year`).addEventListener("change", applyFilters);
  document.getElementById(`${p}-filter-status`).addEventListener("change", applyFilters);
  document.getElementById(`${p}-search-input`).addEventListener("input", applyFilters);
});

const updateAdminStats = () => {
  const t = filteredData.length;
  const testi = filteredData.filter((d) => d.status === "TESTIMONIAL").length;
  document.getElementById("stat-total").innerText = t;
  document.getElementById("stat-testi").innerText = testi;
  document.getElementById("stat-nontesti").innerText = t - testi;
  document.getElementById("stat-years").innerText = new Set(filteredData.map((d) => d.year)).size;
};

const renderGrid = () => {
  const gridId = isAdminViewActive ? "admin-image-grid" : "public-image-grid";
  const grid = document.getElementById(gridId);
  grid.innerHTML = "";

  if (filteredData.length === 0) {
    grid.innerHTML = `<div class="empty-state"><i class="ph ph-folder-open"></i><h3>No results found</h3><p>Try adjusting your filters.</p></div>`;
    return;
  }

  filteredData.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "img-card";

    let adminActions = "";
    if (isAdminViewActive) {
      adminActions = `
                    <div class="img-actions">
                        <button onclick="downloadImage('${item.image_url}', '${item.file_name}')"><i class="ph ph-download-simple"></i> DL</button>
                        <button onclick="openEditModal('${item.id}')"><i class="ph ph-pencil-simple"></i> Edit</button>
                        <button class="del-btn" onclick="openDeleteModal('${item.id}', '${item.image_url}')"><i class="ph ph-trash"></i> Del</button>
                    </div>`;
    }

    card.innerHTML = `
                    <div class="img-thumb-container" onclick="openViewer(${index})">
                        <span class="badge badge-year">${item.year}</span>
                        <span class="badge ${item.status === "TESTIMONIAL" ? "badge-testi" : "badge-nontesti"}">${item.status === "TESTIMONIAL" ? "VERIFIED" : "UPDATE"}</span>
                        <img src="${item.image_url}" class="img-thumb" loading="lazy" onerror="this.src='https://placehold.co/400x300/111a30/38BDF8?text=Error'">
                        <div class="img-thumb-overlay"><i class="ph ph-arrows-out" style="font-size: 32px; color: white;"></i></div>
                    </div>
                    <div class="img-meta" style="${isAdminViewActive ? "" : "padding-bottom:16px;"}">
                        <div class="img-name" title="${item.file_name}">${isAdminViewActive ? item.file_name : "Customer Record"}</div>
                        <div class="img-details">
                            <span>${isAdminViewActive ? formatBytes(item.file_size) : "ID: " + item.id.split("-")[0]}</span>
                            <span>${formatDate(item.created_at)}</span>
                        </div>
                    </div>
                    ${adminActions}
                `;
    grid.appendChild(card);
  });
};

// Viewer Logic
const viewerImage = document.getElementById("viewer-image");
const viewerMeta = document.getElementById("viewer-meta-text");

window.openViewer = (index) => {
  if (index < 0 || index >= filteredData.length) return;
  viewerCurrentIndex = index;
  const item = filteredData[index];
  viewerImage.src = item.image_url;
  viewerMeta.innerText = `${item.year} • ${item.status}`;
  openModal("viewer-modal");
};

document.getElementById("viewer-prev").addEventListener("click", () => openViewer(viewerCurrentIndex - 1));
document.getElementById("viewer-next").addEventListener("click", () => openViewer(viewerCurrentIndex + 1));
document.addEventListener("keydown", (e) => {
  if (!document.getElementById("viewer-modal").classList.contains("active")) return;
  if (e.key === "Escape") closeModal("viewer-modal");
  if (e.key === "ArrowLeft") openViewer(viewerCurrentIndex - 1);
  if (e.key === "ArrowRight") openViewer(viewerCurrentIndex + 1);
});

// UPLOAD LOGIC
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

const handleFileSelection = (files) => {
  uploadFilesToProcess = [];
  const previewList = document.getElementById("upload-preview-list");
  previewList.innerHTML = "";
  let valid = 0,
    invalid = 0;

  Array.from(files).forEach((f) => {
    let isV = true,
      err = "";
    if (f.type !== "image/png") {
      isV = false;
      err = "Not a PNG";
    } else if (f.size > MAX_FILE_SIZE) {
      isV = false;
      err = "Exceeds 1MB";
    }

    if (isV) {
      valid++;
      uploadFilesToProcess.push(f);
    } else {
      invalid++;
    }

    previewList.innerHTML += `
                    <div class="preview-item ${isV ? "success" : "error"}">
                        <span>${f.name} <span style="color:var(--text-muted)">(${formatBytes(f.size)})</span></span>
                        <span>${isV ? '<i class="ph ph-check" style="color:var(--success)"></i> Valid' : `<i class="ph ph-warning-circle" style="color:var(--danger)"></i> ${err}`}</span>
                    </div>`;
  });

  document.getElementById("upload-preview-container").classList.remove("hidden");
  document.getElementById("upload-stats-text").innerHTML =
    `Selected: ${files.length} | Valid: <span style="color:var(--success)">${valid}</span> | Invalid: <span style="color:var(--danger)">${invalid}</span>`;
  document.getElementById("btn-start-upload").disabled = valid === 0;
  document.getElementById("btn-start-upload").innerText = `Upload ${valid} Files`;
};

const extractPathFromUrl = (url) => {
  try {
    return url.split(`/public/${BUCKET_NAME}/`)[1] || null;
  } catch (e) {
    return null;
  }
};

document.getElementById("btn-start-upload").addEventListener("click", async () => {
  if (uploadFilesToProcess.length === 0) return;
  let year = uploadYearSelect.value;
  if (year === "NEW") {
    year = uploadNewYearInput.value;
    if (!year || isNaN(year)) {
      showToast("Invalid year", "error");
      return;
    }
  }
  const status = document.getElementById("upload-status").value;

  const btn = document.getElementById("btn-start-upload");
  btn.disabled = true;
  document.getElementById("upload-progress-container").style.display = "block";
  const pb = document.getElementById("upload-progress");

  let suc = 0,
    tot = uploadFilesToProcess.length;

  for (let i = 0; i < tot; i++) {
    const f = uploadFilesToProcess[i];
    btn.innerText = `Uploading... ${i + 1} / ${tot}`;
    pb.style.width = `${((i + 1) / tot) * 100}%`;
    const cleanName = f.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const path = `${year}/${status.toLowerCase()}/${crypto.randomUUID()}-${cleanName}`;

    try {
      const { error: upErr } = await supabaseClient.storage.from(BUCKET_NAME).upload(path, f, { cacheControl: "3600", upsert: false });
      if (upErr) throw upErr;
      const {
        data: { publicUrl },
      } = supabaseClient.storage.from(BUCKET_NAME).getPublicUrl(path);
      const { error: dbErr } = await supabaseClient.from(TABLE_NAME).insert([
        {
          year: parseInt(year),
          status: status,
          image_url: publicUrl,
          file_name: f.name,
          file_size: f.size,
          user_id: currentUser.id,
        },
      ]);
      if (dbErr) throw dbErr;
      suc++;
    } catch (err) {
      console.error("Upload failed", err);
    }
  }
  showToast(`${suc}/${tot} files uploaded.`);
  closeModal("upload-modal");
  loadData();
});

window.openEditModal = (id) => {
  const item = allData.find((d) => d.id === id);
  if (!item) return;
  document.getElementById("edit-id").value = item.id;
  document.getElementById("edit-filename").value = item.file_name;
  document.getElementById("edit-year").value = item.year;
  document.getElementById("edit-status").value = item.status;
  document.getElementById("edit-old-url").value = item.image_url;
  openModal("edit-modal");
};

document.getElementById("btn-save-edit").addEventListener("click", async () => {
  const id = document.getElementById("edit-id").value;
  const y = document.getElementById("edit-year").value;
  const s = document.getElementById("edit-status").value;
  const oldUrl = document.getElementById("edit-old-url").value;
  const item = allData.find((d) => d.id === id);

  if (item.year == y && item.status == s) {
    closeModal("edit-modal");
    return;
  }
  const btn = document.getElementById("btn-save-edit");
  btn.innerText = "Saving...";
  btn.disabled = true;

  const oldPath = extractPathFromUrl(oldUrl);
  const newPath = `${y}/${s.toLowerCase()}/${oldPath.split("/").pop()}`;
  try {
    const { error: mErr } = await supabaseClient.storage.from(BUCKET_NAME).move(oldPath, newPath);
    if (mErr) throw mErr;
    const {
      data: { publicUrl },
    } = supabaseClient.storage.from(BUCKET_NAME).getPublicUrl(newPath);
    const { error: dbErr } = await supabaseClient
      .from(TABLE_NAME)
      .update({ year: parseInt(y), status: s, image_url: publicUrl })
      .eq("id", id);
    if (dbErr) throw dbErr;
    showToast("Updated successfully");
    closeModal("edit-modal");
    loadData();
  } catch (err) {
    showToast("Update failed: " + err.message, "error");
  } finally {
    btn.innerText = "Save Changes";
    btn.disabled = false;
  }
});

window.openDeleteModal = (id, url) => {
  document.getElementById("delete-id").value = id;
  document.getElementById("delete-url").value = url;
  openModal("delete-modal");
};

document.getElementById("btn-confirm-delete").addEventListener("click", async () => {
  const id = document.getElementById("delete-id").value,
    url = document.getElementById("delete-url").value;
  const btn = document.getElementById("btn-confirm-delete");
  btn.innerText = "Deleting...";
  btn.disabled = true;
  try {
    const path = extractPathFromUrl(url);
    if (path) await supabaseClient.storage.from(BUCKET_NAME).remove([path]);
    const { error: dbErr } = await supabaseClient.from(TABLE_NAME).delete().eq("id", id);
    if (dbErr) throw dbErr;
    showToast("Deleted");
    closeModal("delete-modal");
    loadData();
  } catch (err) {
    showToast("Delete failed", "error");
  } finally {
    btn.innerText = "Delete";
    btn.disabled = false;
  }
});

window.downloadImage = async (url, filename) => {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch (err) {
    window.open(url, "_blank");
  }
};

document.getElementById("btn-export").addEventListener("click", () => {
  if (filteredData.length === 0) {
    showToast("No data", "error");
    return;
  }
  let csv = "data:text/csv;charset=utf-8,ID,Year,Status,File Name,Size,Created,URL\n";
  filteredData.forEach((r) => (csv += `${r.id},${r.year},${r.status},${r.file_name.replace(/,/g, "")},${r.file_size},${r.created_at},${r.image_url}\n`));
  const a = document.createElement("a");
  a.href = encodeURI(csv);
  a.download = `export_${new Date().getTime()}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
});

window.onload = initApp;
