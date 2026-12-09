/* ==========================================================
   PatriGastos — Lógica 100% Local (Sin dependencias)
   ========================================================== */

(() => {
  "use strict";

  const STORAGE_KEY = "patrigastos_v1";

  const PROFILE_COLORS = [
    "#10b981", "#3b82f6", "#8b5cf6", "#f43f5e", "#f59e0b", "#06b6d4", "#ec4899"
  ];

  const CURRENCIES = {
    EUR: { symbol: "€", locale: "es-ES" },
    USD: { symbol: "$", locale: "en-US" },
    MXN: { symbol: "$", locale: "es-MX" },
    GBP: { symbol: "£", locale: "en-GB" }
  };

  const ACCOUNT_TYPES = [
    { id: "cash", label: "Efectivo", icon: "💵", color: "#10b981" },
    { id: "card", label: "Tarjeta", icon: "💳", color: "#3b82f6" },
    { id: "bank", label: "Banco", icon: "🏦", color: "#8b5cf6" },
    { id: "savings", label: "Ahorro", icon: "📈", color: "#f59e0b" }
  ];

  const ASSET_TYPES = [
    { id: "property", label: "Propiedad / Inmueble", icon: "🏠", color: "#06b6d4" },
    { id: "investment", label: "Inversión / Fondos", icon: "📊", color: "#8b5cf6" },
    { id: "crypto", label: "Criptomonedas", icon: "₿", color: "#f59e0b" },
    { id: "vehicle", label: "Vehículo", icon: "🚗", color: "#3b82f6" },
    { id: "business", label: "Negocio", icon: "🏢", color: "#10b981" },
    { id: "other_asset", label: "Otros bienes", icon: "💎", color: "#ec4899" }
  ];

  const EXPENSE_CATEGORIES = [
    { id: "food", label: "Comida", icon: "🍽️", color: "#f43f5e" },
    { id: "groceries", label: "Supermercado", icon: "🛒", color: "#f97316" },
    { id: "transport", label: "Transporte", icon: "🚗", color: "#3b82f6" },
    { id: "leisure", label: "Ocio", icon: "🎬", color: "#8b5cf6" },
    { id: "home", label: "Casa", icon: "🏠", color: "#14b8a6" },
    { id: "shopping", label: "Compras", icon: "🛍️", color: "#ec4899" },
    { id: "health", label: "Salud", icon: "💊", color: "#22c55e" },
    { id: "subs", label: "Suscripciones", icon: "📱", color: "#eab308" },
    { id: "other", label: "Otros", icon: "📦", color: "#64748b" }
  ];

  const INCOME_CATEGORIES = [
    { id: "salary", label: "Nómina", icon: "💼", color: "#10b981" },
    { id: "freelance", label: "Extra", icon: "⚡", color: "#3b82f6" },
    { id: "gift", label: "Regalo", icon: "🎁", color: "#ec4899" },
    { id: "sale", label: "Venta", icon: "🏷️", color: "#f59e0b" },
    { id: "invest", label: "Rendimiento", icon: "📈", color: "#8b5cf6" },
    { id: "other_in", label: "Otros", icon: "✨", color: "#64748b" }
  ];

  /* ==================== ESTADO ==================== */
  let state = {
    theme: "dark",
    password: "",
    activeProfileId: null,
    profiles: []
  };

  // Estado temporal de modales y UI
  let currentView = "dashboard";
  let isUnlocked = false;
  let revealedKeys = new Set(); // Vacío por defecto: cada saldo oculto de forma individual
  let obSelectedColor = PROFILE_COLORS[0];
  let npSelectedColor = PROFILE_COLORS[1];
  let txModalState = {
    type: "expense",
    accountId: null,
    toAccountId: null,
    categoryId: "food"
  };
  let accSelectedType = "cash";
  let assetSelectedType = "property";

  // Estado del calendario
  const nowDate = new Date();
  let calendarYear = nowDate.getFullYear();
  let calendarMonth = nowDate.getMonth(); // 0..11
  let selectedCalendarDate = todayISO();

  /* ==================== UTILIDADES ==================== */
  const $ = (id) => document.getElementById(id);

  function uid(prefix = "id") {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function currentMonthKey() {
    return todayISO().slice(0, 7);
  }

  function formatMonthLabel(ym) {
    if (ym === "all") return "Todos los meses";
    const [y, m] = ym.split("-").map(Number);
    const d = new Date(y, m - 1, 1);
    const str = d.toLocaleDateString("es-ES", { month: "long", year: "numeric" });
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function formatDateShort(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
  }

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function getActiveProfile() {
    return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0] || null;
  }

  function formatMoney(amount, currencyCode) {
    const profile = getActiveProfile();
    const code = currencyCode || (profile ? profile.currency : "EUR");
    const cfg = CURRENCIES[code] || CURRENCIES.EUR;
    try {
      return new Intl.NumberFormat(cfg.locale, {
        style: "currency",
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(Number(amount) || 0);
    } catch {
      return `${(Number(amount) || 0).toFixed(2)} ${cfg.symbol}`;
    }
  }

  function getAccountTypeInfo(typeId) {
    return ACCOUNT_TYPES.find((t) => t.id === typeId) || ACCOUNT_TYPES[0];
  }

  function getAssetTypeInfo(typeId) {
    return ASSET_TYPES.find((t) => t.id === typeId) || ASSET_TYPES[ASSET_TYPES.length - 1];
  }

  function getCategoryInfo(type, catId) {
    const list = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return list.find((c) => c.id === catId) || list[list.length - 1];
  }

  function getProfileAssetsTotal(profile) {
    return round2((profile.assets || []).reduce((sum, a) => sum + (Number(a.value) || 0), 0));
  }

  function getProfileWealth(profile) {
    const accountsSum = (profile.accounts || []).reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
    const assetsSum = (profile.assets || []).reduce((sum, a) => sum + (Number(a.value) || 0), 0);
    return round2(accountsSum + assetsSum);
  }

  function getProfileSavings(profile) {
    return round2(
      (profile.accounts || [])
        .filter((a) => a.type === "savings")
        .reduce((sum, a) => sum + (Number(a.balance) || 0), 0)
    );
  }

  function isRevealed(key) {
    return revealedKeys.has(key);
  }

  function toggleReveal(key) {
    if (revealedKeys.has(key)) revealedKeys.delete(key);
    else revealedKeys.add(key);
    renderAll();
  }

  function getAllRevealableKeys(profile) {
    const keys = ["hero_wealth", "hero_savings", "global_wealth"];
    if (profile) {
      (profile.accounts || []).forEach((a) => keys.push(a.id));
      (profile.assets || []).forEach((a) => keys.push(a.id));
    }
    state.profiles.forEach((p) => keys.push(`prof_${p.id}`));
    return keys;
  }

  function areAllRevealed(profile) {
    const keys = getAllRevealableKeys(profile);
    return keys.length > 0 && keys.every((k) => revealedKeys.has(k));
  }

  function formatBalance(amount, currencyCode, key) {
    if (!isRevealed(key)) return "••••••";
    return formatMoney(amount, currencyCode);
  }

  function formatCompactAmount(amount, currencyCode) {
    const profile = getActiveProfile();
    const code = currencyCode || (profile ? profile.currency : "EUR");
    const sym = (CURRENCIES[code] || CURRENCIES.EUR).symbol;
    const n = Number(amount) || 0;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}k${sym}`;
    return Number.isInteger(n) ? `${n}${sym}` : `${n.toFixed(2)}${sym}`;
  }

  function updatePrivacyUI() {
    const profile = getActiveProfile();
    const allOpen = areAllRevealed(profile);
    $("eye-icon-open").classList.toggle("hidden", !allOpen);
    $("eye-icon-closed").classList.toggle("hidden", allOpen);
    const label = $("hero-privacy-text");
    if (label) {
      label.textContent = allOpen ? "🙈 Ocultar todos" : "👁 Ver todos";
    }
    document.querySelectorAll(".mini-eye-btn[data-reveal-key]").forEach((btn) => {
      const open = isRevealed(btn.dataset.revealKey);
      btn.textContent = open ? "🙈" : "👁";
      btn.classList.toggle("active", open);
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  /* ==================== PERSISTENCIA LOCAL + SERVIDOR PC OPCIONAL ==================== */
  const useLocalApi =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.endsWith(".trycloudflare.com");

  function hydrateState(parsed) {
    if (!parsed || !Array.isArray(parsed.profiles)) return false;
    state = {
      theme: parsed.theme || "dark",
      password: parsed.password || "",
      activeProfileId: parsed.activeProfileId || (parsed.profiles[0] ? parsed.profiles[0].id : null),
      profiles: parsed.profiles.map((p) => {
        const accs = Array.isArray(p.accounts) ? p.accounts : [];
        const defaultAp = accs.find((a) => a.type === "card") || accs[0];
        return {
          ...p,
          accounts: accs,
          assets: Array.isArray(p.assets) ? p.assets : [],
          transactions: Array.isArray(p.transactions) ? p.transactions : [],
          applePayAccountId: p.applePayAccountId || (defaultAp ? defaultAp.id : null)
        };
      })
    };
    isUnlocked = !state.password;
    return true;
  }

  function saveState() {
    const json = JSON.stringify(state);
    try {
      localStorage.setItem(STORAGE_KEY, json);
    } catch (err) {
      console.error("Error guardando en localStorage:", err);
    }
    if (useLocalApi) {
      fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: json
      }).catch(() => {});
    }
  }

  async function loadState() {
    let loadedFromServer = false;
    if (useLocalApi) {
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok) {
          const parsed = await res.json();
          if (hydrateState(parsed)) {
            loadedFromServer = true;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
          }
        }
      } catch {}
    }

    if (!loadedFromServer) {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          hydrateState(JSON.parse(raw));
        }
      } catch (err) {
        console.error("Error leyendo localStorage:", err);
      }
    }
  }

  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const isDark = state.theme === "dark";
    $("theme-icon-sun").classList.toggle("hidden", !isDark);
    $("theme-icon-moon").classList.toggle("hidden", isDark);
  }

  /* ==================== CREACIÓN DE PERFILES ==================== */
  function createProfile({ name, currency = "EUR", color = PROFILE_COLORS[0], initialCash = 0, initialCard = 0, initialSavings = 0 }) {
    const accounts = [
      { id: uid("acc"), name: "Efectivo", type: "cash", balance: round2(initialCash) },
      { id: uid("acc"), name: "Tarjeta principal", type: "card", balance: round2(initialCard) },
      { id: uid("acc"), name: "Ahorros", type: "savings", balance: round2(initialSavings) }
    ];
    const profile = {
      id: uid("prof"),
      name: name.trim(),
      currency,
      color,
      accounts,
      assets: [],
      transactions: [],
      applePayAccountId: accounts[1] ? accounts[1].id : accounts[0].id
    };
    state.profiles.push(profile);
    state.activeProfileId = profile.id;
    saveState();
    return profile;
  }

  /* ==================== MOVIMIENTOS Y SALDOS ==================== */
  function applyTxToBalances(profile, tx, sign) {
    // sign = +1 para aplicar, -1 para revertir
    const amount = Number(tx.amount) || 0;
    const acc = profile.accounts.find((a) => a.id === tx.accountId);
    if (tx.type === "expense") {
      if (acc) acc.balance = round2(acc.balance - amount * sign);
    } else if (tx.type === "income") {
      if (acc) acc.balance = round2(acc.balance + amount * sign);
    } else if (tx.type === "transfer") {
      const toAcc = profile.accounts.find((a) => a.id === tx.toAccountId);
      if (acc) acc.balance = round2(acc.balance - amount * sign);
      if (toAcc) toAcc.balance = round2(toAcc.balance + amount * sign);
    }
  }

  function upsertTransaction(txData) {
    const profile = getActiveProfile();
    if (!profile) return;

    const existingIdx = profile.transactions.findIndex((t) => t.id === txData.id);
    if (existingIdx >= 0) {
      // Revertir efecto anterior
      applyTxToBalances(profile, profile.transactions[existingIdx], -1);
      profile.transactions[existingIdx] = txData;
      applyTxToBalances(profile, txData, 1);
      showToast("Movimiento actualizado");
    } else {
      txData.id = uid("tx");
      txData.createdAt = Date.now();
      profile.transactions.unshift(txData);
      applyTxToBalances(profile, txData, 1);
      showToast(
        txData.type === "expense"
          ? "Gasto registrado"
          : txData.type === "income"
          ? "Ingreso registrado"
          : "Transferencia realizada"
      );
    }
    saveState();
    renderAll();
  }

  function deleteTransaction(txId) {
    const profile = getActiveProfile();
    if (!profile) return;
    const idx = profile.transactions.findIndex((t) => t.id === txId);
    if (idx < 0) return;
    applyTxToBalances(profile, profile.transactions[idx], -1);
    profile.transactions.splice(idx, 1);
    saveState();
    renderAll();
    showToast("Movimiento eliminado y saldo ajustado");
  }

  /* ==================== APPLE PAY (ATAJOS IPHONE) ==================== */
  function parseFlexibleAmount(raw) {
    if (!raw) return 0;
    let cleaned = String(raw).replace(/[^\d.,-]/g, "").trim();
    if (!cleaned) return 0;
    // Si tiene tanto punto como coma, decide cuál es el decimal según el último separador
    if (cleaned.includes(",") && cleaned.includes(".")) {
      if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
        cleaned = cleaned.replace(/\./g, "").replace(",", ".");
      } else {
        cleaned = cleaned.replace(/,/g, "");
      }
    } else if (cleaned.includes(",")) {
      cleaned = cleaned.replace(",", ".");
    }
    const val = Math.abs(parseFloat(cleaned));
    return Number.isFinite(val) ? round2(val) : 0;
  }

  function guessCategoryFromMerchant(merchant) {
    const m = String(merchant || "").toLowerCase();
    if (/mercadona|lidl|carrefour|aldi|dia\b|alcampo|consum|eroski|hipercor|super/.test(m)) return "groceries";
    if (/cafe|cafeter|starbucks|mcdonald|burger|kfc|glovo|uber eats|just eat|bar\b|restaur|pizza|sushi|taco|panader/.test(m)) return "food";
    if (/uber|cabify|bolt|metro|renfe|bus|taxi|repsol|cepsa|bp\b|galp|shell|gasolin|parking|peaje/.test(m)) return "transport";
    if (/netflix|spotify|apple\.com|icloud|prime|hbo|disney|youtube|chatgpt|suscrip/.test(m)) return "subs";
    if (/farmacia|clinica|hospital|dentist|medic|salud|optica/.test(m)) return "health";
    if (/zara|hm|pull|bershka|mango|amazon|el corte|ikea|mediamarkt|decathlon|primark|nike|adidas/.test(m)) return "shopping";
    if (/cine|yelmo|cinesa|entrada|teatro|concierto|ticket|ocio|bolera|steam|playstation/.test(m)) return "leisure";
    return "other";
  }

  function registerApplePayExpense(rawAmount, rawMerchant) {
    const profile = getActiveProfile();
    if (!profile || !profile.accounts.length) return false;
    const amount = parseFlexibleAmount(rawAmount);
    if (!amount || amount <= 0) return false;

    const merchant = String(rawMerchant || "Pago Apple Pay").trim() || "Pago Apple Pay";
    const acc =
      profile.accounts.find((a) => a.id === profile.applePayAccountId) ||
      profile.accounts.find((a) => a.type === "card") ||
      profile.accounts[0];

    const tx = {
      id: uid("tx"),
      type: "expense",
      amount,
      accountId: acc.id,
      toAccountId: null,
      categoryId: guessCategoryFromMerchant(merchant),
      note: merchant,
      date: todayISO(),
      source: "applepay",
      createdAt: Date.now()
    };

    profile.transactions.unshift(tx);
    applyTxToBalances(profile, tx, 1);
    saveState();
    showToast(` Apple Pay: −${formatMoney(amount, profile.currency)} en ${merchant}`);
    return true;
  }

  function handleApplePayUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const isAp = params.get("applepay") === "1" || params.has("amount") || params.has("importe");
      if (!isAp) return;
      const rawAmount = params.get("amount") || params.get("importe");
      const rawMerchant = params.get("merchant") || params.get("comercio") || params.get("note") || "Pago Apple Pay";
      if (rawAmount && state.profiles.length) {
        registerApplePayExpense(rawAmount, rawMerchant);
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    } catch (err) {
      console.error("Error procesando parámetros Apple Pay:", err);
    }
  }

  /* ==================== RENDERIZADO GENERAL ==================== */
  function renderAll() {
    applyTheme();

    if (!state.profiles.length) {
      $("lock-screen").classList.add("hidden");
      $("onboarding-screen").classList.remove("hidden");
      $("app-shell").classList.add("hidden");
      renderColorPicker("ob-colors", obSelectedColor, (c) => { obSelectedColor = c; });
      return;
    }

    if (state.password && !isUnlocked) {
      $("lock-screen").classList.remove("hidden");
      $("onboarding-screen").classList.add("hidden");
      $("app-shell").classList.add("hidden");
      setTimeout(() => $("lock-input").focus(), 40);
      return;
    }

    $("lock-screen").classList.add("hidden");
    $("onboarding-screen").classList.add("hidden");
    $("app-shell").classList.remove("hidden");

    const profile = getActiveProfile();
    if (!profile) return;

    // Header perfil activo
    const av = $("active-profile-avatar");
    av.textContent = (profile.name[0] || "U").toUpperCase();
    av.style.background = profile.color || PROFILE_COLORS[0];
    $("active-profile-name").textContent = profile.name;

    renderDashboard(profile);
    renderWealth(profile);
    populateFilterOptions(profile);
    renderTransactions(profile);
    renderCalendar(profile);
    renderStats(profile);
    updatePrivacyUI();
  }

  function renderColorPicker(containerId, selected, onSelect) {
    const el = $(containerId);
    el.innerHTML = PROFILE_COLORS.map((c) => `
      <button type="button" class="color-swatch ${c === selected ? "selected" : ""}" style="background:${c}" data-color="${c}" aria-label="Color ${c}"></button>
    `).join("");
    el.querySelectorAll(".color-swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        onSelect(btn.dataset.color);
        renderColorPicker(containerId, btn.dataset.color, onSelect);
      });
    });
  }

  /* ==================== VISTA 1: DASHBOARD ==================== */
  function renderDashboard(profile) {
    const totalWealth = getProfileWealth(profile);
    const totalSavings = getProfileSavings(profile);
    $("hero-total-wealth").textContent = formatBalance(totalWealth, profile.currency, "hero_wealth");
    $("hero-total-savings").textContent = formatBalance(totalSavings, profile.currency, "hero_savings");

    const monthKey = currentMonthKey();
    let monthIncome = 0;
    let monthExpense = 0;

    profile.transactions.forEach((tx) => {
      if ((tx.date || "").startsWith(monthKey)) {
        if (tx.type === "income") monthIncome += Number(tx.amount) || 0;
        if (tx.type === "expense") monthExpense += Number(tx.amount) || 0;
      }
    });

    const balance = round2(monthIncome - monthExpense);
    $("hero-month-income").textContent = formatMoney(monthIncome, profile.currency);
    $("hero-month-expense").textContent = formatMoney(monthExpense, profile.currency);
    $("hero-month-balance").textContent = `${balance >= 0 ? "+" : ""}${formatMoney(balance, profile.currency)}`;

    // Cuentas en dashboard
    const accGrid = $("dashboard-accounts-grid");
    if (!profile.accounts.length) {
      accGrid.innerHTML = `<div class="card empty-state">No tienes cuentas aún. Pulsa "+ Añadir cuenta".</div>`;
    } else {
      accGrid.innerHTML = profile.accounts.map((acc) => {
        const info = getAccountTypeInfo(acc.type);
        const open = isRevealed(acc.id);
        return `
          <div class="account-card" data-acc-id="${acc.id}">
            <div class="account-card-top">
              <span class="account-icon">${info.icon}</span>
              <span class="account-type-badge">${info.label}</span>
            </div>
            <div class="account-name">${escapeHtml(acc.name)}</div>
            <div class="card-balance-row">
              <div class="account-balance ${open && acc.balance < 0 ? "negative" : ""}">${formatBalance(acc.balance, profile.currency, acc.id)}</div>
              <button type="button" class="mini-eye-btn card-eye ${open ? "active" : ""}" data-reveal-key="${acc.id}" title="Ver u ocultar saldo">${open ? "🙈" : "👁"}</button>
            </div>
          </div>
        `;
      }).join("");

      accGrid.querySelectorAll(".account-card").forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest(".mini-eye-btn")) return;
          openAccountModal(card.dataset.accId);
        });
      });
    }

    // Últimos 6 movimientos
    const sorted = [...profile.transactions].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0));
    renderTxList($("dashboard-recent-tx"), sorted.slice(0, 6), profile, "Aún no hay movimientos. Pulsa el botón + para anotar tu primer gasto.");
  }

  /* ==================== VISTA 2: PATRIMONIO ==================== */
  function renderWealth(profile) {
    const assets = profile.assets || [];
    const totalPositiveAccounts = profile.accounts.reduce((s, a) => s + Math.max(0, Number(a.balance) || 0), 0);
    const totalPositiveAssets = assets.reduce((s, a) => s + Math.max(0, Number(a.value) || 0), 0);
    const totalPositive = totalPositiveAccounts + totalPositiveAssets;

    const bar = $("wealth-distribution-bar");
    if (totalPositive > 0) {
      const segments = [
        ...assets.filter((a) => Number(a.value) > 0).map((a) => ({
          name: a.name,
          val: Number(a.value),
          color: getAssetTypeInfo(a.type).color
        })),
        ...profile.accounts.filter((a) => Number(a.balance) > 0).map((a) => ({
          name: a.name,
          val: Number(a.balance),
          color: getAccountTypeInfo(a.type).color
        }))
      ];
      bar.innerHTML = segments.map((seg) => {
        const pct = (seg.val / totalPositive) * 100;
        return `<div class="wealth-bar-segment" style="width:${pct.toFixed(2)}%;background:${seg.color}" title="${escapeHtml(seg.name)}: ${pct.toFixed(1)}%"></div>`;
      }).join("");
    } else {
      bar.innerHTML = "";
    }

    // 1. Bienes y Patrimonio (Propiedades, Inversiones, Cripto, Vehículos...)
    const assetsList = $("wealth-assets-list");
    if (!assets.length) {
      assetsList.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">Añade tus propiedades, inversiones, fondos, criptomonedas o vehículos con "+ Añadir patrimonio".</div>`;
    } else {
      assetsList.innerHTML = assets.map((asset) => {
        const info = getAssetTypeInfo(asset.type);
        const open = isRevealed(asset.id);
        const pct = totalPositive > 0 && asset.value > 0 ? ((asset.value / totalPositive) * 100).toFixed(1) : "0.0";
        return `
          <div class="account-card" data-asset-id="${asset.id}">
            <div class="account-card-top">
              <span class="account-icon">${info.icon}</span>
              <span class="account-type-badge">${info.label}</span>
            </div>
            <div class="account-name">${escapeHtml(asset.name)}</div>
            ${asset.note ? `<div class="asset-note">${escapeHtml(asset.note)}</div>` : ""}
            <div class="card-balance-row">
              <div class="account-balance">${formatBalance(asset.value, profile.currency, asset.id)}</div>
              <button type="button" class="mini-eye-btn card-eye ${open ? "active" : ""}" data-reveal-key="${asset.id}" title="Ver u ocultar valor">${open ? "🙈" : "👁"}</button>
            </div>
            <div class="wealth-card-footer">
              <span>${pct}% del patrimonio</span>
              <span>Editar ✎</span>
            </div>
          </div>
        `;
      }).join("");

      assetsList.querySelectorAll(".account-card").forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest(".mini-eye-btn")) return;
          openAssetModal(card.dataset.assetId);
        });
      });
    }

    // 2. Cuentas y Dinero
    const list = $("wealth-accounts-list");
    if (!profile.accounts.length) {
      list.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">Añade tu efectivo, tarjetas o cuentas bancarias para registrar tus gastos.</div>`;
    } else {
      list.innerHTML = profile.accounts.map((acc) => {
        const info = getAccountTypeInfo(acc.type);
        const open = isRevealed(acc.id);
        const pct = totalPositive > 0 && acc.balance > 0 ? ((acc.balance / totalPositive) * 100).toFixed(1) : "0.0";
        return `
          <div class="account-card" data-acc-id="${acc.id}">
            <div class="account-card-top">
              <span class="account-icon">${info.icon}</span>
              <span class="account-type-badge">${info.label}</span>
            </div>
            <div class="account-name">${escapeHtml(acc.name)}</div>
            <div class="card-balance-row">
              <div class="account-balance ${open && acc.balance < 0 ? "negative" : ""}">${formatBalance(acc.balance, profile.currency, acc.id)}</div>
              <button type="button" class="mini-eye-btn card-eye ${open ? "active" : ""}" data-reveal-key="${acc.id}" title="Ver u ocultar saldo">${open ? "🙈" : "👁"}</button>
            </div>
            <div class="wealth-card-footer">
              <span>${pct}% del patrimonio</span>
              <span>Editar ✎</span>
            </div>
          </div>
        `;
      }).join("");

      list.querySelectorAll(".account-card").forEach((card) => {
        card.addEventListener("click", (e) => {
          if (e.target.closest(".mini-eye-btn")) return;
          openAccountModal(card.dataset.accId);
        });
      });
    }

    // Resumen multi-perfil si hay más de 1 persona
    const multiCard = $("multi-profile-summary");
    if (state.profiles.length > 1) {
      multiCard.classList.remove("hidden");
      const sameCurrency = state.profiles.every((p) => p.currency === profile.currency);
      const globalSum = state.profiles.reduce((s, p) => s + getProfileWealth(p), 0);
      $("global-wealth-total").textContent = sameCurrency ? formatBalance(globalSum, profile.currency, "global_wealth") : "";

      $("multi-profile-list").innerHTML = state.profiles.map((p) => {
        const key = `prof_${p.id}`;
        const open = isRevealed(key);
        return `
          <div class="profile-summary-row">
            <div class="profile-summary-left">
              <span class="avatar" style="background:${p.color};width:28px;height:28px;font-size:0.8rem;">${(p.name[0] || "U").toUpperCase()}</span>
              <span>${escapeHtml(p.name)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <strong>${formatBalance(getProfileWealth(p), p.currency, key)}</strong>
              <button type="button" class="mini-eye-btn card-eye ${open ? "active" : ""}" data-reveal-key="${key}" title="Ver u ocultar">${open ? "🙈" : "👁"}</button>
            </div>
          </div>
        `;
      }).join("");
    } else {
      multiCard.classList.add("hidden");
    }
  }

  /* ==================== VISTA 3: MOVIMIENTOS ==================== */
  function getAvailableMonths(profile) {
    const set = new Set([currentMonthKey()]);
    profile.transactions.forEach((tx) => {
      if (tx.date && tx.date.length >= 7) set.add(tx.date.slice(0, 7));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }

  function populateFilterOptions(profile) {
    const months = getAvailableMonths(profile);

    // Filtro mes en Movimientos
    const fMonth = $("filter-month");
    const prevMonth = fMonth.value || "all";
    fMonth.innerHTML = `<option value="all">Todos los meses</option>` +
      months.map((m) => `<option value="${m}">${formatMonthLabel(m)}</option>`).join("");
    fMonth.value = months.includes(prevMonth) || prevMonth === "all" ? prevMonth : "all";

    // Filtro mes en Estadísticas
    const sMonth = $("stats-month-select");
    const prevSMonth = sMonth.value || currentMonthKey();
    sMonth.innerHTML = months.map((m) => `<option value="${m}">${formatMonthLabel(m)}</option>`).join("");
    sMonth.value = months.includes(prevSMonth) ? prevSMonth : months[0];

    // Filtro cuentas
    const fAcc = $("filter-account");
    const prevAcc = fAcc.value || "all";
    fAcc.innerHTML = `<option value="all">Todas las cuentas</option>` +
      profile.accounts.map((a) => `<option value="${a.id}">${getAccountTypeInfo(a.type).icon} ${escapeHtml(a.name)}</option>`).join("");
    fAcc.value = profile.accounts.some((a) => a.id === prevAcc) ? prevAcc : "all";

    // Filtro categorías
    const fCat = $("filter-category");
    const prevCat = fCat.value || "all";
    const allCats = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
    fCat.innerHTML = `<option value="all">Todas las categorías</option>` +
      allCats.map((c) => `<option value="${c.id}">${c.icon} ${c.label}</option>`).join("");
    fCat.value = allCats.some((c) => c.id === prevCat) ? prevCat : "all";
  }

  function renderTransactions(profile) {
    const q = ($("filter-search").value || "").trim().toLowerCase();
    const month = $("filter-month").value;
    const type = $("filter-type").value;
    const accId = $("filter-account").value;
    const catId = $("filter-category").value;

    const filtered = profile.transactions
      .filter((tx) => {
        if (month !== "all" && !(tx.date || "").startsWith(month)) return false;
        if (type !== "all" && tx.type !== type) return false;
        if (accId !== "all" && tx.accountId !== accId && tx.toAccountId !== accId) return false;
        if (catId !== "all" && tx.categoryId !== catId) return false;
        if (q) {
          const acc = profile.accounts.find((a) => a.id === tx.accountId);
          const cat = tx.type === "transfer" ? { label: "transferencia" } : getCategoryInfo(tx.type, tx.categoryId);
          const hay = `${tx.note || ""} ${cat.label} ${acc ? acc.name : ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0));

    let totalExp = 0;
    let totalInc = 0;
    filtered.forEach((tx) => {
      if (tx.type === "expense") totalExp += Number(tx.amount) || 0;
      if (tx.type === "income") totalInc += Number(tx.amount) || 0;
    });

    $("tx-filtered-summary").innerHTML = `
      <span>${filtered.length} movimiento${filtered.length === 1 ? "" : "s"}</span>
      <span>Gastos: <strong style="color:var(--expense)">${formatMoney(totalExp, profile.currency)}</strong> · Ingresos: <strong style="color:var(--income)">${formatMoney(totalInc, profile.currency)}</strong></span>
    `;

    renderTxList($("transactions-full-list"), filtered, profile, "No se encontraron movimientos con estos filtros.");
  }

  function renderTxList(container, list, profile, emptyMsg) {
    if (!list.length) {
      container.innerHTML = `<div class="empty-state"><div style="font-size:1.8rem;">🧾</div><p>${emptyMsg}</p></div>`;
      return;
    }

    container.innerHTML = list.map((tx) => {
      const acc = profile.accounts.find((a) => a.id === tx.accountId);
      const accName = acc ? `${getAccountTypeInfo(acc.type).icon} ${acc.name}` : "Cuenta eliminada";

      let icon = "📦";
      let title = tx.note || "";
      let meta = `${formatDateShort(tx.date)} · ${accName}`;
      let prefix = "";

      if (tx.type === "transfer") {
        const toAcc = profile.accounts.find((a) => a.id === tx.toAccountId);
        const toName = toAcc ? toAcc.name : "Cuenta";
        icon = "⇄";
        title = tx.note || `Transferencia a ${toName}`;
        meta = `${formatDateShort(tx.date)} · ${acc ? acc.name : "?"} → ${toName}`;
      } else {
        const cat = getCategoryInfo(tx.type, tx.categoryId);
        icon = cat.icon;
        title = tx.note || cat.label;
        meta = `${formatDateShort(tx.date)} · ${cat.label} · ${accName}`;
        prefix = tx.type === "expense" ? "−" : "+";
      }

      const apTag = tx.source === "applepay" ? `<span class="tx-tag"> Apple Pay</span>` : "";

      return `
        <div class="tx-item" data-tx-id="${tx.id}">
          <div class="tx-left">
            <div class="tx-icon ${tx.type}">${icon}</div>
            <div class="tx-info">
              <div class="tx-title">${escapeHtml(title)}${apTag}</div>
              <div class="tx-meta">${escapeHtml(meta)}</div>
            </div>
          </div>
          <div class="tx-amount ${tx.type}">${prefix}${formatMoney(tx.amount, profile.currency)}</div>
        </div>
      `;
    }).join("");

    container.querySelectorAll(".tx-item").forEach((row) => {
      row.addEventListener("click", () => openTxModal({ editId: row.dataset.txId }));
    });
  }

  /* ==================== VISTA 4: CALENDARIO DE GASTOS ==================== */
  function renderCalendar(profile) {
    const ym = `${calendarYear}-${String(calendarMonth + 1).padStart(2, "0")}`;
    $("cal-month-label").textContent = formatMonthLabel(ym);

    // Agrupar gastos e ingresos del mes por día
    const dayMap = {};
    let monthExpTotal = 0;
    profile.transactions.forEach((tx) => {
      if (!(tx.date || "").startsWith(ym)) return;
      if (!dayMap[tx.date]) dayMap[tx.date] = { exp: 0, inc: 0 };
      if (tx.type === "expense") {
        dayMap[tx.date].exp = round2(dayMap[tx.date].exp + (Number(tx.amount) || 0));
        monthExpTotal = round2(monthExpTotal + (Number(tx.amount) || 0));
      } else if (tx.type === "income") {
        dayMap[tx.date].inc = round2(dayMap[tx.date].inc + (Number(tx.amount) || 0));
      }
    });

    $("cal-month-total").textContent = monthExpTotal > 0
      ? `Gastos del mes: −${formatMoney(monthExpTotal, profile.currency)}`
      : "Sin gastos este mes";

    const firstDay = new Date(calendarYear, calendarMonth, 1);
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    // Lunes = 0 ... Domingo = 6
    const startOffset = (firstDay.getDay() + 6) % 7;
    const today = todayISO();

    let cellsHtml = "";
    for (let i = 0; i < startOffset; i++) {
      cellsHtml += `<div class="cal-day empty"></div>`;
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${ym}-${String(d).padStart(2, "0")}`;
      const info = dayMap[iso];
      const classes = ["cal-day"];
      if (iso === today) classes.push("today");
      if (iso === selectedCalendarDate) classes.push("selected");

      const expBadge = info && info.exp > 0
        ? `<span class="cal-day-exp">−${escapeHtml(formatCompactAmount(info.exp, profile.currency))}</span>`
        : "";
      const incDot = info && info.inc > 0 ? `<span class="cal-day-inc-dot" title="Ingreso este día"></span>` : "";

      cellsHtml += `
        <button type="button" class="${classes.join(" ")}" data-date="${iso}">
          <span class="cal-day-num">${d}</span>
          <div class="cal-day-badges">${expBadge}${incDot}</div>
        </button>
      `;
    }

    const grid = $("calendar-grid");
    grid.innerHTML = cellsHtml;
    grid.querySelectorAll(".cal-day[data-date]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedCalendarDate = btn.dataset.date;
        renderCalendar(profile);
      });
    });

    // Detalle del día seleccionado
    const [sy, sm, sd] = selectedCalendarDate.split("-").map(Number);
    const selDateObj = new Date(sy, sm - 1, sd);
    const dayTitle = selDateObj.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
    $("cal-selected-day-title").textContent = dayTitle.charAt(0).toUpperCase() + dayTitle.slice(1);

    const dayTxs = profile.transactions
      .filter((tx) => tx.date === selectedCalendarDate)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    renderTxList(
      $("cal-selected-day-list"),
      dayTxs,
      profile,
      "No hay gastos ni movimientos este día."
    );
  }

  /* ==================== VISTA 5: RESUMEN / ESTADÍSTICAS ==================== */
  function renderStats(profile) {
    const month = $("stats-month-select").value || currentMonthKey();
    const monthExpenses = profile.transactions.filter(
      (tx) => tx.type === "expense" && (tx.date || "").startsWith(month)
    );

    const totalExp = monthExpenses.reduce((s, t) => s + (Number(t.amount) || 0), 0);

    // 1. Gastos por categoría (Donut SVG)
    const byCat = {};
    monthExpenses.forEach((tx) => {
      const id = tx.categoryId || "other";
      byCat[id] = (byCat[id] || 0) + (Number(tx.amount) || 0);
    });

    const catEntries = Object.entries(byCat)
      .map(([id, value]) => ({ ...getCategoryInfo("expense", id), value }))
      .sort((a, b) => b.value - a.value);

    const donutWrap = $("stats-donut-wrap");
    const legend = $("stats-category-legend");

    if (!catEntries.length) {
      donutWrap.innerHTML = `<div class="empty-state">Sin gastos registrados en ${formatMonthLabel(month)}.</div>`;
      legend.innerHTML = "";
    } else {
      const size = 190;
      const stroke = 28;
      const r = (size - stroke) / 2;
      const circ = 2 * Math.PI * r;
      let offset = 0;

      const circles = catEntries.map((item) => {
        const frac = item.value / totalExp;
        const dash = frac * circ;
        const seg = `<circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${item.color}" stroke-width="${stroke}" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})" />`;
        offset += dash;
        return seg;
      }).join("");

      donutWrap.innerHTML = `
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          ${circles}
          <text x="50%" y="47%" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="600">TOTAL GASTOS</text>
          <text x="50%" y="59%" text-anchor="middle" fill="var(--text)" font-size="16" font-weight="800">${escapeHtml(formatMoney(totalExp, profile.currency))}</text>
        </svg>
      `;

      legend.innerHTML = catEntries.map((item) => {
        const pct = ((item.value / totalExp) * 100).toFixed(1);
        return `
          <div class="legend-row">
            <div class="legend-left">
              <span class="legend-dot" style="background:${item.color}"></span>
              <span>${item.icon} ${item.label}</span>
            </div>
            <div>
              <strong>${formatMoney(item.value, profile.currency)}</strong>
              <span style="color:var(--text-muted);font-size:0.8rem;"> (${pct}%)</span>
            </div>
          </div>
        `;
      }).join("");
    }

    // 2. Gastos por método de pago / cuenta
    const byAcc = {};
    monthExpenses.forEach((tx) => {
      const id = tx.accountId || "deleted";
      byAcc[id] = (byAcc[id] || 0) + (Number(tx.amount) || 0);
    });

    const accEntries = Object.entries(byAcc)
      .map(([id, value]) => {
        const acc = profile.accounts.find((a) => a.id === id);
        const info = acc ? getAccountTypeInfo(acc.type) : { icon: "💳", color: "#64748b" };
        return {
          name: acc ? `${info.icon} ${acc.name}` : "Cuenta eliminada",
          color: info.color,
          value
        };
      })
      .sort((a, b) => b.value - a.value);

    const pmContainer = $("stats-payment-methods");
    if (!accEntries.length) {
      pmContainer.innerHTML = `<div class="empty-state">Aún no hay gastos este mes.</div>`;
    } else {
      pmContainer.innerHTML = accEntries.map((item) => {
        const pct = ((item.value / totalExp) * 100).toFixed(1);
        return `
          <div>
            <div class="bar-item-head">
              <span>${escapeHtml(item.name)}</span>
              <strong>${formatMoney(item.value, profile.currency)} (${pct}%)</strong>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%;background:${item.color}"></div>
            </div>
          </div>
        `;
      }).join("");
    }
  }

  /* ==================== MODALES: MOVIMIENTOS ==================== */
  function openModal(id) {
    $(id).classList.remove("hidden");
  }
  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function openTxModal({ type = "expense", editId = null, date = null } = {}) {
    const profile = getActiveProfile();
    if (!profile) return;
    if (!profile.accounts.length) {
      showToast("Primero añade al menos una cuenta de patrimonio");
      openAccountModal();
      return;
    }

    const existing = editId ? profile.transactions.find((t) => t.id === editId) : null;

    if (existing) {
      $("tx-modal-title").textContent = "Editar movimiento";
      $("tx-id").value = existing.id;
      $("tx-amount").value = existing.amount;
      $("tx-note").value = existing.note || "";
      $("tx-date").value = existing.date || todayISO();
      $("tx-delete-btn").classList.remove("hidden");

      txModalState = {
        type: existing.type,
        accountId: existing.accountId,
        toAccountId: existing.toAccountId || null,
        categoryId: existing.categoryId || (existing.type === "income" ? "salary" : "food")
      };
    } else {
      $("tx-modal-title").textContent = "Nuevo movimiento";
      $("tx-id").value = "";
      $("tx-amount").value = "";
      $("tx-note").value = "";
      $("tx-date").value = date || todayISO();
      $("tx-delete-btn").classList.add("hidden");

      txModalState = {
        type,
        accountId: profile.accounts[0].id,
        toAccountId: profile.accounts[1] ? profile.accounts[1].id : profile.accounts[0].id,
        categoryId: type === "income" ? "salary" : "food"
      };
    }

    $("tx-currency-symbol").textContent = (CURRENCIES[profile.currency] || CURRENCIES.EUR).symbol;
    renderTxModalControls(profile);
    openModal("tx-modal");
    setTimeout(() => $("tx-amount").focus(), 60);
  }

  function renderTxModalControls(profile) {
    // Segmented buttons
    document.querySelectorAll("#tx-type-segmented .seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.type === txModalState.type);
    });

    const isTransfer = txModalState.type === "transfer";
    $("tx-to-account-wrap").classList.toggle("hidden", !isTransfer);
    $("tx-category-wrap").classList.toggle("hidden", isTransfer);

    $("tx-account-label").textContent =
      txModalState.type === "expense"
        ? "Pagado con (Efectivo, Tarjeta, Cuenta...)"
        : txModalState.type === "income"
        ? "Ingresar en la cuenta"
        : "Desde la cuenta";

    // Pills cuenta origen
    const accPills = $("tx-account-pills");
    accPills.innerHTML = profile.accounts.map((a) => `
      <button type="button" class="pill-option ${a.id === txModalState.accountId ? "selected" : ""}" data-id="${a.id}">
        ${getAccountTypeInfo(a.type).icon} ${escapeHtml(a.name)}
      </button>
    `).join("");
    accPills.querySelectorAll(".pill-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        txModalState.accountId = btn.dataset.id;
        renderTxModalControls(profile);
      });
    });

    // Pills cuenta destino (transferencias)
    if (isTransfer) {
      const toPills = $("tx-to-account-pills");
      toPills.innerHTML = profile.accounts.map((a) => `
        <button type="button" class="pill-option ${a.id === txModalState.toAccountId ? "selected" : ""}" data-id="${a.id}">
          ${getAccountTypeInfo(a.type).icon} ${escapeHtml(a.name)}
        </button>
      `).join("");
      toPills.querySelectorAll(".pill-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          txModalState.toAccountId = btn.dataset.id;
          renderTxModalControls(profile);
        });
      });
    } else {
      // Categorías
      const cats = txModalState.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
      if (!cats.some((c) => c.id === txModalState.categoryId)) {
        txModalState.categoryId = cats[0].id;
      }
      const catPills = $("tx-category-pills");
      catPills.innerHTML = cats.map((c) => `
        <button type="button" class="cat-option ${c.id === txModalState.categoryId ? "selected" : ""}" data-id="${c.id}">
          <span>${c.icon}</span> <span>${c.label}</span>
        </button>
      `).join("");
      catPills.querySelectorAll(".cat-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          txModalState.categoryId = btn.dataset.id;
          renderTxModalControls(profile);
        });
      });
    }
  }

  /* ==================== MODALES: BIENES DE PATRIMONIO ==================== */
  function openAssetModal(editId = null) {
    const profile = getActiveProfile();
    if (!profile) return;
    if (!Array.isArray(profile.assets)) profile.assets = [];
    const existing = editId ? profile.assets.find((a) => a.id === editId) : null;

    if (existing) {
      $("asset-modal-title").textContent = "Editar bien / patrimonio";
      $("asset-id").value = existing.id;
      $("asset-name").value = existing.name;
      $("asset-value").value = existing.value;
      $("asset-note").value = existing.note || "";
      assetSelectedType = existing.type;
      $("asset-delete-btn").classList.remove("hidden");
    } else {
      $("asset-modal-title").textContent = "Añadir patrimonio";
      $("asset-id").value = "";
      $("asset-name").value = "";
      $("asset-value").value = "";
      $("asset-note").value = "";
      assetSelectedType = "property";
      $("asset-delete-btn").classList.add("hidden");
    }

    renderAssetTypePills();
    openModal("asset-modal");
    setTimeout(() => $("asset-name").focus(), 60);
  }

  function renderAssetTypePills() {
    const el = $("asset-type-pills");
    el.innerHTML = ASSET_TYPES.map((t) => `
      <button type="button" class="pill-option ${t.id === assetSelectedType ? "selected" : ""}" data-type="${t.id}">
        ${t.icon} ${t.label}
      </button>
    `).join("");
    el.querySelectorAll(".pill-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        assetSelectedType = btn.dataset.type;
        renderAssetTypePills();
      });
    });
  }

  /* ==================== MODALES: CUENTAS ==================== */
  function openAccountModal(editId = null) {
    const profile = getActiveProfile();
    if (!profile) return;
    const existing = editId ? profile.accounts.find((a) => a.id === editId) : null;

    if (existing) {
      $("account-modal-title").textContent = "Editar cuenta";
      $("acc-id").value = existing.id;
      $("acc-name").value = existing.name;
      $("acc-balance").value = existing.balance;
      accSelectedType = existing.type;
      $("acc-delete-btn").classList.remove("hidden");
    } else {
      $("account-modal-title").textContent = "Añadir cuenta";
      $("acc-id").value = "";
      $("acc-name").value = "";
      $("acc-balance").value = "0";
      accSelectedType = "cash";
      $("acc-delete-btn").classList.add("hidden");
    }

    renderAccountTypePills();
    openModal("account-modal");
    setTimeout(() => $("acc-name").focus(), 60);
  }

  function renderAccountTypePills() {
    const el = $("acc-type-pills");
    el.innerHTML = ACCOUNT_TYPES.map((t) => `
      <button type="button" class="pill-option ${t.id === accSelectedType ? "selected" : ""}" data-type="${t.id}">
        ${t.icon} ${t.label}
      </button>
    `).join("");
    el.querySelectorAll(".pill-option").forEach((btn) => {
      btn.addEventListener("click", () => {
        accSelectedType = btn.dataset.type;
        renderAccountTypePills();
      });
    });
  }

  /* ==================== MODALES: PERFILES ==================== */
  function openProfilesModal() {
    renderProfilesModalList();
    renderColorPicker("np-colors", npSelectedColor, (c) => { npSelectedColor = c; });
    openModal("profiles-modal");
  }

  function renderProfilesModalList() {
    const container = $("profiles-list");
    container.innerHTML = state.profiles.map((p) => {
      const isActive = p.id === state.activeProfileId;
      return `
        <div class="profile-row ${isActive ? "active" : ""}" data-profile-id="${p.id}">
          <div class="profile-row-left">
            <span class="avatar" style="background:${p.color}">${(p.name[0] || "U").toUpperCase()}</span>
            <div>
              <strong>${escapeHtml(p.name)}</strong>
              <div class="profile-row-meta">Patrimonio: ${formatBalance(getProfileWealth(p), p.currency, `prof_${p.id}`)}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            ${isActive ? `<span class="account-type-badge" style="color:var(--primary)">Activo</span>` : ""}
            ${state.profiles.length > 1 ? `<button type="button" class="icon-btn delete-prof-btn" data-del-id="${p.id}" title="Eliminar perfil" style="width:32px;height:32px;font-size:0.85rem;">🗑</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    container.querySelectorAll(".profile-row").forEach((row) => {
      row.addEventListener("click", (e) => {
        if (e.target.closest(".delete-prof-btn")) return;
        state.activeProfileId = row.dataset.profileId;
        saveState();
        renderAll();
        closeModal("profiles-modal");
        showToast(`Perfil cambiado a ${getActiveProfile().name}`);
      });
    });

    container.querySelectorAll(".delete-prof-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const delId = btn.dataset.delId;
        const target = state.profiles.find((p) => p.id === delId);
        if (!target) return;
        if (!confirm(`¿Eliminar el perfil "${target.name}" y todos sus datos locales?`)) return;
        state.profiles = state.profiles.filter((p) => p.id !== delId);
        if (state.activeProfileId === delId) {
          state.activeProfileId = state.profiles[0] ? state.profiles[0].id : null;
        }
        saveState();
        renderAll();
        renderProfilesModalList();
        showToast("Perfil eliminado");
      });
    });
  }

  /* ==================== AJUSTES Y EXPORTACIÓN ==================== */
  function openSettingsModal() {
    const profile = getActiveProfile();
    if (!profile) return;
    $("set-profile-name").value = profile.name;
    $("set-profile-currency").value = profile.currency;

    // Contraseña
    const pwInput = $("set-password");
    pwInput.value = "";
    pwInput.placeholder = state.password
      ? "•••• (vacío para quitar bloqueo)"
      : "Nueva contraseña o PIN";
    $("lock-now-btn").classList.toggle("hidden", !state.password);

    // Apple Pay
    const apSelect = $("applepay-account-select");
    apSelect.innerHTML = profile.accounts.map((a) => `
      <option value="${a.id}">${getAccountTypeInfo(a.type).icon} ${escapeHtml(a.name)}</option>
    `).join("");
    if (profile.applePayAccountId && profile.accounts.some((a) => a.id === profile.applePayAccountId)) {
      apSelect.value = profile.applePayAccountId;
    }

    const baseUrl = window.location.protocol.startsWith("http")
      ? `${window.location.origin}${window.location.pathname}`
      : "https://TU-ENLACE.netlify.app/";
    $("shortcut-url-preview").textContent = `${baseUrl}?applepay=1&amount=&merchant=`;

    openModal("settings-modal");
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportJSON() {
    const stamp = todayISO();
    downloadFile(`gestor-gastos-backup-${stamp}.json`, JSON.stringify(state, null, 2), "application/json");
    showToast("Copia JSON descargada");
  }

  function exportCSV() {
    const profile = getActiveProfile();
    if (!profile) return;
    const header = ["Fecha", "Tipo", "Importe", "Moneda", "Cuenta", "Categoria", "Concepto"];
    const rows = profile.transactions.map((tx) => {
      const acc = profile.accounts.find((a) => a.id === tx.accountId);
      const cat = tx.type === "transfer" ? "Transferencia" : getCategoryInfo(tx.type, tx.categoryId).label;
      return [
        tx.date,
        tx.type === "expense" ? "Gasto" : tx.type === "income" ? "Ingreso" : "Transferencia",
        tx.type === "expense" ? -tx.amount : tx.amount,
        profile.currency,
        acc ? acc.name : "",
        cat,
        (tx.note || "").replace(/"/g, '""')
      ].map((v) => `"${v}"`).join(",");
    });
    const csv = "\uFEFF" + [header.join(","), ...rows].join("\n");
    downloadFile(`movimientos-${profile.name.toLowerCase().replace(/\s+/g, "-")}-${todayISO()}.csv`, csv, "text/csv;charset=utf-8;");
    showToast("CSV exportado para Excel");
  }

  /* ==================== NAVEGACIÓN ==================== */
  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    document.querySelectorAll(".view").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `view-${viewName}`);
    });
  }

  /* ==================== EVENTOS ==================== */
  function bindEvents() {
    // Pantalla de bloqueo / contraseña
    $("lock-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const val = $("lock-input").value;
      if (val === state.password) {
        isUnlocked = true;
        $("lock-input").value = "";
        $("lock-error").classList.add("hidden");
        renderAll();
      } else {
        $("lock-error").classList.remove("hidden");
        $("lock-input").select();
      }
    });

    // Onboarding
    $("onboarding-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("ob-name").value.trim();
      if (!name) return;
      state.password = ($("ob-password").value || "").trim();
      isUnlocked = true;
      createProfile({
        name,
        currency: $("ob-currency").value,
        color: obSelectedColor,
        initialCash: parseFloat($("ob-cash").value) || 0,
        initialCard: parseFloat($("ob-card").value) || 0,
        initialSavings: parseFloat($("ob-savings").value) || 0
      });
      renderAll();
      showToast(`¡Bienvenido, ${name}!`);
    });

    // Privacidad global (ver u ocultar todos) + individual (delegación de clic en .mini-eye-btn)
    const toggleAllPrivacy = () => {
      const profile = getActiveProfile();
      if (areAllRevealed(profile)) {
        revealedKeys.clear();
      } else {
        getAllRevealableKeys(profile).forEach((k) => revealedKeys.add(k));
      }
      renderAll();
    };
    $("privacy-toggle-btn").addEventListener("click", toggleAllPrivacy);
    $("hero-privacy-btn").addEventListener("click", toggleAllPrivacy);

    document.addEventListener("click", (e) => {
      const eyeBtn = e.target.closest(".mini-eye-btn[data-reveal-key]");
      if (!eyeBtn) return;
      e.stopPropagation();
      toggleReveal(eyeBtn.dataset.revealKey);
    });

    // Calendario navegación
    $("cal-prev-btn").addEventListener("click", () => {
      calendarMonth--;
      if (calendarMonth < 0) {
        calendarMonth = 11;
        calendarYear--;
      }
      renderCalendar(getActiveProfile());
    });
    $("cal-next-btn").addEventListener("click", () => {
      calendarMonth++;
      if (calendarMonth > 11) {
        calendarMonth = 0;
        calendarYear++;
      }
      renderCalendar(getActiveProfile());
    });
    $("cal-today-btn").addEventListener("click", () => {
      const now = new Date();
      calendarYear = now.getFullYear();
      calendarMonth = now.getMonth();
      selectedCalendarDate = todayISO();
      renderCalendar(getActiveProfile());
    });
    $("cal-add-day-tx-btn").addEventListener("click", () => {
      openTxModal({ type: "expense", date: selectedCalendarDate });
    });

    // Navegación
    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });

    // Tema
    $("theme-toggle-btn").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
    });

    // Botones rápidos
    $("fab-add-tx").addEventListener("click", () => openTxModal({ type: "expense" }));
    $("desktop-add-btn").addEventListener("click", () => openTxModal({ type: "expense" }));
    $("quick-add-expense-btn").addEventListener("click", () => openTxModal({ type: "expense" }));
    $("quick-add-income-btn").addEventListener("click", () => openTxModal({ type: "income" }));
    $("quick-add-wealth-btn").addEventListener("click", () => openAssetModal());
    $("tx-add-btn").addEventListener("click", () => openTxModal({ type: "expense" }));
    $("wealth-transfer-btn").addEventListener("click", () => openTxModal({ type: "transfer" }));

    $("dash-add-account-btn").addEventListener("click", () => openAccountModal());
    $("wealth-add-account-btn").addEventListener("click", () => openAccountModal());
    $("wealth-add-asset-btn").addEventListener("click", () => openAssetModal());
    $("dash-see-all-tx").addEventListener("click", () => switchView("transactions"));

    $("profile-switcher-btn").addEventListener("click", openProfilesModal);
    $("settings-btn").addEventListener("click", openSettingsModal);

    // Cerrar modales
    document.querySelectorAll(".close-modal").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.close));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.addEventListener("click", (e) => {
        if (e.target === bd) bd.classList.add("hidden");
      });
    });

    // Modal Movimiento: tipo
    document.querySelectorAll("#tx-type-segmented .seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        txModalState.type = btn.dataset.type;
        renderTxModalControls(getActiveProfile());
      });
    });

    // Guardar movimiento
    $("tx-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const amount = round2(parseFloat($("tx-amount").value));
      if (!amount || amount <= 0) {
        showToast("Introduce un importe válido");
        return;
      }
      if (txModalState.type === "transfer" && txModalState.accountId === txModalState.toAccountId) {
        showToast("Elige dos cuentas distintas para transferir");
        return;
      }

      upsertTransaction({
        id: $("tx-id").value || null,
        type: txModalState.type,
        amount,
        accountId: txModalState.accountId,
        toAccountId: txModalState.type === "transfer" ? txModalState.toAccountId : null,
        categoryId: txModalState.type === "transfer" ? null : txModalState.categoryId,
        note: $("tx-note").value.trim(),
        date: $("tx-date").value || todayISO()
      });
      closeModal("tx-modal");
    });

    // Eliminar movimiento
    $("tx-delete-btn").addEventListener("click", () => {
      const id = $("tx-id").value;
      if (!id) return;
      if (!confirm("¿Eliminar este movimiento? Se revertirá su efecto en el saldo.")) return;
      deleteTransaction(id);
      closeModal("tx-modal");
    });

    // Guardar bien de patrimonio (Propiedades, Inversiones, Cripto, Vehículos...)
    $("asset-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const profile = getActiveProfile();
      if (!profile) return;
      if (!Array.isArray(profile.assets)) profile.assets = [];
      const name = $("asset-name").value.trim();
      const value = round2(parseFloat($("asset-value").value) || 0);
      const note = $("asset-note").value.trim();
      const id = $("asset-id").value;

      if (!name) return;

      if (id) {
        const asset = profile.assets.find((a) => a.id === id);
        if (asset) {
          asset.name = name;
          asset.type = assetSelectedType;
          asset.value = value;
          asset.note = note;
        }
        showToast("Patrimonio actualizado");
      } else {
        profile.assets.push({ id: uid("asset"), name, type: assetSelectedType, value, note });
        showToast("Bien añadido a tu patrimonio");
      }

      saveState();
      renderAll();
      closeModal("asset-modal");
    });

    // Eliminar bien de patrimonio
    $("asset-delete-btn").addEventListener("click", () => {
      const profile = getActiveProfile();
      const id = $("asset-id").value;
      if (!profile || !id) return;
      if (!confirm("¿Eliminar este bien de tu patrimonio?")) return;
      profile.assets = (profile.assets || []).filter((a) => a.id !== id);
      saveState();
      renderAll();
      closeModal("asset-modal");
      showToast("Bien eliminado");
    });

    // Guardar cuenta / patrimonio
    $("account-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const profile = getActiveProfile();
      if (!profile) return;
      const name = $("acc-name").value.trim();
      const balance = round2(parseFloat($("acc-balance").value) || 0);
      const id = $("acc-id").value;

      if (!name) return;

      if (id) {
        const acc = profile.accounts.find((a) => a.id === id);
        if (acc) {
          acc.name = name;
          acc.type = accSelectedType;
          acc.balance = balance;
        }
        showToast("Cuenta actualizada");
      } else {
        profile.accounts.push({ id: uid("acc"), name, type: accSelectedType, balance });
        showToast("Patrimonio añadido");
      }

      saveState();
      renderAll();
      closeModal("account-modal");
    });

    // Eliminar cuenta
    $("acc-delete-btn").addEventListener("click", () => {
      const profile = getActiveProfile();
      const id = $("acc-id").value;
      if (!profile || !id) return;
      if (!confirm("¿Eliminar esta cuenta de patrimonio? Los movimientos antiguos permanecerán en el historial.")) return;
      profile.accounts = profile.accounts.filter((a) => a.id !== id);
      saveState();
      renderAll();
      closeModal("account-modal");
      showToast("Cuenta eliminada");
    });

    // Nuevo perfil
    $("new-profile-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = $("np-name").value.trim();
      if (!name) return;
      createProfile({
        name,
        currency: $("np-currency").value,
        color: npSelectedColor,
        initialCash: 0,
        initialCard: 0
      });
      $("np-name").value = "";
      renderAll();
      closeModal("profiles-modal");
      showToast(`Perfil "${name}" creado`);
    });

    // Filtros movimientos
    ["filter-search", "filter-month", "filter-type", "filter-account", "filter-category"].forEach((id) => {
      $(id).addEventListener("input", () => renderTransactions(getActiveProfile()));
      $(id).addEventListener("change", () => renderTransactions(getActiveProfile()));
    });

    // Mes en estadísticas
    $("stats-month-select").addEventListener("change", () => renderStats(getActiveProfile()));

    // Ajustes
    $("save-profile-settings-btn").addEventListener("click", () => {
      const profile = getActiveProfile();
      if (!profile) return;
      const newName = $("set-profile-name").value.trim();
      if (newName) profile.name = newName;
      profile.currency = $("set-profile-currency").value;
      saveState();
      renderAll();
      closeModal("settings-modal");
      showToast("Ajustes guardados");
    });

    // Contraseña en ajustes
    $("save-password-btn").addEventListener("click", () => {
      const newPw = ($("set-password").value || "").trim();
      state.password = newPw;
      isUnlocked = true;
      saveState();
      $("lock-now-btn").classList.toggle("hidden", !state.password);
      $("set-password").value = "";
      $("set-password").placeholder = state.password
        ? "•••• (vacío para quitar bloqueo)"
        : "Nueva contraseña o PIN";
      showToast(state.password ? "Contraseña de acceso activada" : "Bloqueo por contraseña desactivado");
    });

    $("lock-now-btn").addEventListener("click", () => {
      if (!state.password) return;
      isUnlocked = false;
      revealedKeys.clear();
      closeModal("settings-modal");
      renderAll();
    });

    // Apple Pay en ajustes
    $("applepay-account-select").addEventListener("change", () => {
      const profile = getActiveProfile();
      if (!profile) return;
      profile.applePayAccountId = $("applepay-account-select").value;
      saveState();
      showToast("Cuenta de Apple Pay actualizada");
    });

    $("copy-shortcut-url-btn").addEventListener("click", async () => {
      const urlText = $("shortcut-url-preview").textContent;
      try {
        await navigator.clipboard.writeText(urlText);
        showToast("URL copiada al portapapeles");
      } catch {
        const ta = document.createElement("textarea");
        ta.value = urlText;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        showToast("URL copiada");
      }
    });

    $("test-applepay-btn").addEventListener("click", () => {
      if (registerApplePayExpense("4.50", "Cafetería (Prueba)")) {
        closeModal("settings-modal");
        renderAll();
      }
    });

    $("export-json-btn").addEventListener("click", exportJSON);
    $("export-csv-btn").addEventListener("click", exportCSV);

    $("import-json-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || !Array.isArray(parsed.profiles)) {
            throw new Error("Formato inválido");
          }
          state = parsed;
          saveState();
          renderAll();
          closeModal("settings-modal");
          showToast("Copia restaurada correctamente");
        } catch {
          showToast("El archivo no es una copia válida");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("reset-all-btn").addEventListener("click", () => {
      if (!confirm("¿Seguro que quieres borrar TODOS los perfiles, cuentas y gastos guardados en este dispositivo?")) return;
      localStorage.removeItem(STORAGE_KEY);
      state = { theme: state.theme, activeProfileId: null, profiles: [] };
      closeModal("settings-modal");
      renderAll();
      showToast("Datos locales borrados");
    });

    // Atajos de teclado rápidos (PC)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => m.classList.add("hidden"));
        return;
      }
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if ((e.key === "n" || e.key === "N") && state.profiles.length) {
        const anyOpen = document.querySelector(".modal-backdrop:not(.hidden)");
        if (!anyOpen) {
          e.preventDefault();
          openTxModal({ type: "expense" });
        }
      }
    });
  }

  /* ==================== INIT ==================== */
  (async () => {
    bindEvents();
    await loadState();
    handleApplePayUrlParams();
    renderAll();
  })();
})();
