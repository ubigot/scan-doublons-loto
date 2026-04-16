const STORAGE_KEY = "stock_manager_v1";
const CONFIG_KEY = "stock_cloud_config_v1";
const POLL_MS = 20_000;

const state = {
  articles: [],
  movements: [],
  updatedAt: null,
};

const config = {
  supabaseUrl: "",
  supabaseAnon: "",
  supabaseTable: "stock_backups",
  workspace: "mairie-stock",
};

const els = {
  inventoryBody: document.getElementById("inventoryBody"),
  activityList: document.getElementById("activityList"),
  sumArticles: document.getElementById("sumArticles"),
  sumAlertes: document.getElementById("sumAlertes"),
  sumRuptures: document.getElementById("sumRuptures"),
  sumValeur: document.getElementById("sumValeur"),
  statArticles: document.getElementById("statArticles"),
  statAlertes: document.getElementById("statAlertes"),
  statRuptures: document.getElementById("statRuptures"),
  statValeur: document.getElementById("statValeur"),
  statEntrees: document.getElementById("statEntrees"),
  statSorties: document.getElementById("statSorties"),
  sessionState: document.getElementById("sessionState"),
  addArticleBtn: document.getElementById("addArticleBtn"),
  addMovementBtn: document.getElementById("addMovementBtn"),
  saveBtn: document.getElementById("saveBtn"),
  newBackupBtn: document.getElementById("newBackupBtn"),
  printBtn: document.getElementById("printBtn"),
  serviceBtn: document.getElementById("serviceBtn"),
  servicesDialog: document.getElementById("servicesDialog"),
  supabaseUrl: document.getElementById("supabaseUrl"),
  supabaseAnon: document.getElementById("supabaseAnon"),
  supabaseTable: document.getElementById("supabaseTable"),
  workspace: document.getElementById("workspace"),
};

function money(value) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value || 0);
}

function dateFmt(date) {
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(date));
}

function saveLocal() {
  state.updatedAt = new Date().toISOString();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadLocal() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    Object.assign(state, JSON.parse(raw));
  } else {
    seed();
    saveLocal();
  }
  const cfgRaw = localStorage.getItem(CONFIG_KEY);
  if (cfgRaw) Object.assign(config, JSON.parse(cfgRaw));
}

function seed() {
  state.articles = [
    { id: crypto.randomUUID(), name: "Toner laser cyan", stock: 1, min: 2, price: 89.9 },
    { id: crypto.randomUUID(), name: "Cartouche encre noire XL", stock: 7, min: 4, price: 32.5 },
    { id: crypto.randomUUID(), name: "Classeur rigide dos 8 cm", stock: 28, min: 8, price: 3.2 },
    { id: crypto.randomUUID(), name: "Ramette papier A4 80g", stock: 35, min: 15, price: 4.95 },
    { id: crypto.randomUUID(), name: "Stylo bille bleu", stock: 104, min: 20, price: 0.75 },
    { id: crypto.randomUUID(), name: "Trombones boîtes de 100", stock: 200, min: 20, price: 0.01 },
  ];
  state.movements = [
    { id: crypto.randomUUID(), date: "2026-04-14", type: "entrée", article: "Ramette papier A4 80g", qty: 20 },
    { id: crypto.randomUUID(), date: "2026-04-13", type: "sortie", article: "Toner laser cyan", qty: 1 },
    { id: crypto.randomUUID(), date: "2026-04-11", type: "sortie", article: "Cartouche encre noire XL", qty: 2 },
  ];
}

function computeStats() {
  const alerts = state.articles.filter((a) => a.stock <= a.min && a.stock > 0).length;
  const ruptures = state.articles.filter((a) => a.stock <= 0).length;
  const totalValue = state.articles.reduce((sum, a) => sum + a.stock * a.price, 0);
  const entries = state.movements.filter((m) => m.type === "entrée").reduce((sum, m) => sum + m.qty, 0);
  const sorties = state.movements.filter((m) => m.type === "sortie").reduce((sum, m) => sum + m.qty, 0);
  return { alerts, ruptures, totalValue, entries, sorties };
}

function badge(stock, min) {
  if (stock <= 0) return '<span class="badge rupture">Rupture</span>';
  if (stock <= min) return '<span class="badge alert">Sous seuil</span>';
  return '<span class="badge ok">OK</span>';
}

function render() {
  const stats = computeStats();
  els.statArticles.textContent = state.articles.length;
  els.statAlertes.textContent = stats.alerts;
  els.statRuptures.textContent = stats.ruptures;
  els.statValeur.textContent = money(stats.totalValue);
  els.statEntrees.textContent = stats.entries;
  els.statSorties.textContent = stats.sorties;

  els.sumArticles.textContent = state.articles.length;
  els.sumAlertes.textContent = stats.alerts;
  els.sumRuptures.textContent = stats.ruptures;
  els.sumValeur.textContent = money(stats.totalValue);

  els.inventoryBody.innerHTML = state.articles
    .map(
      (a) => `<tr>
        <td>${a.name}</td>
        <td>${a.stock}</td>
        <td>${a.min}</td>
        <td>${badge(a.stock, a.min)}</td>
        <td>${money(a.stock * a.price)}</td>
      </tr>`
    )
    .join("");

  const rows = [...state.movements].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  els.activityList.innerHTML = rows.length
    ? rows.map((m) => `<li><span>${dateFmt(m.date)} · ${m.type}</span><b>${m.article} (${m.qty})</b></li>`).join("")
    : '<li class="empty">Aucun mouvement</li>';
}

function addArticle() {
  const name = prompt("Désignation de l'article ?");
  if (!name) return;
  const min = Number(prompt("Seuil mini ?", "1") || 1);
  const stock = Number(prompt("Stock initial ?", "0") || 0);
  const price = Number(prompt("Prix unitaire (€) ?", "0") || 0);
  state.articles.unshift({ id: crypto.randomUUID(), name, min, stock, price });
  saveLocal();
  render();
}

function addMovement() {
  if (!state.articles.length) return alert("Ajoute d'abord un article.");
  const names = state.articles.map((a) => a.name).join("\n- ");
  const name = prompt(`Nom exact de l'article :\n- ${names}`);
  const article = state.articles.find((a) => a.name.toLowerCase() === String(name).toLowerCase());
  if (!article) return;
  const type = prompt("Type (entrée/sortie)", "sortie");
  if (!["entrée", "sortie"].includes(type)) return;
  const qty = Math.max(1, Number(prompt("Quantité ?", "1") || 1));

  article.stock += type === "entrée" ? qty : -qty;
  state.movements.unshift({ id: crypto.randomUUID(), date: new Date().toISOString(), type, article: article.name, qty });
  saveLocal();
  render();
}

function exportJSON() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `stock-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function saveConfig() {
  config.supabaseUrl = els.supabaseUrl.value.trim();
  config.supabaseAnon = els.supabaseAnon.value.trim();
  config.supabaseTable = els.supabaseTable.value.trim() || "stock_backups";
  config.workspace = els.workspace.value.trim() || "mairie-stock";
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
}

function openServices() {
  els.supabaseUrl.value = config.supabaseUrl;
  els.supabaseAnon.value = config.supabaseAnon;
  els.supabaseTable.value = config.supabaseTable;
  els.workspace.value = config.workspace;
  els.servicesDialog.showModal();
}

async function pushCloud() {
  if (!config.supabaseUrl || !config.supabaseAnon) {
    els.sessionState.textContent = "Local";
    return;
  }

  const url = `${config.supabaseUrl}/rest/v1/${config.supabaseTable}`;
  const payload = { workspace: config.workspace, payload: state, updated_at: new Date().toISOString() };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: config.supabaseAnon,
      Authorization: `Bearer ${config.supabaseAnon}`,
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) throw new Error("push cloud failed");
  els.sessionState.textContent = "Synchronisé";
}

async function pullCloud() {
  if (!config.supabaseUrl || !config.supabaseAnon) return;
  const q = encodeURIComponent(`workspace=eq.${config.workspace}&select=payload,updated_at&limit=1`);
  const url = `${config.supabaseUrl}/rest/v1/${config.supabaseTable}?${q}`;
  const res = await fetch(url, {
    headers: {
      apikey: config.supabaseAnon,
      Authorization: `Bearer ${config.supabaseAnon}`,
    },
  });
  if (!res.ok) throw new Error("pull cloud failed");

  const [remote] = await res.json();
  if (!remote?.payload) return;

  const remoteDate = new Date(remote.updated_at || 0);
  const localDate = new Date(state.updatedAt || 0);
  if (remoteDate > localDate) {
    Object.assign(state, remote.payload);
    saveLocal();
    render();
  }
  els.sessionState.textContent = "Synchronisé";
}

function bindEvents() {
  els.addArticleBtn.addEventListener("click", addArticle);
  els.addMovementBtn.addEventListener("click", addMovement);
  els.printBtn.addEventListener("click", () => window.print());
  els.newBackupBtn.addEventListener("click", exportJSON);
  els.saveBtn.addEventListener("click", async () => {
    saveLocal();
    try {
      await pushCloud();
    } catch {
      els.sessionState.textContent = "Erreur sync";
    }
  });
  els.serviceBtn.addEventListener("click", openServices);
  document.getElementById("saveServicesBtn").addEventListener("click", async () => {
    saveConfig();
    try {
      await pushCloud();
    } catch {
      els.sessionState.textContent = "Local";
    }
  });
}

async function init() {
  loadLocal();
  bindEvents();
  render();

  try {
    await pullCloud();
  } catch {
    els.sessionState.textContent = "Local";
  }

  setInterval(async () => {
    try {
      await pullCloud();
    } catch {
      els.sessionState.textContent = "Local";
    }
  }, POLL_MS);
}

init();
