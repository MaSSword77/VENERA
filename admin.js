/* ==========================================================================
   ВЕНЕРА (Муром) — Панель менеджера (admin.js)
   PIN по умолчанию: 1234 (берётся из VENERA_CONFIG.owner.pin)
   Собственный префикс localStorage: venera_murom_...
   ========================================================================== */

(function () {
  "use strict";

  const config = typeof VENERA_CONFIG !== "undefined" ? VENERA_CONFIG : window.VENERA_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => (Number(n) > 0 ? `${Math.round(n).toLocaleString("ru-RU")} ₽` : "По запросу");

  const ordersKey = "venera_murom_orders_v1";
  const menuKey = "venera_murom_menu_v1";
  const botKey = "venera_murom_bot_v1";
  const sessionKey = "venera_murom_admin_auth_v1";
  const validPin = String((config.owner && config.owner.pin) || "1234");

  let statusFilter = "all";
  let serverAvailable = false;
  let currentOrders = [];
  let editableMenu = [];
  let pollTimer = null;

  if ($("adminLogoMark")) $("adminLogoMark").textContent = (config.brand && config.brand.logoMark) || "ВН";
  if ($("adminBrandName")) $("adminBrandName").textContent = `${(config.brand && config.brand.shortName) || "ВЕНЕРА"} · МЕНЕДЖЕР`;

  let toastTimer = null;
  function showToast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2600);
  }

  async function apiFetch(action, options = {}) {
    const headers = { ...(options.headers || {}), "X-Manager-Pin": validPin };
    const res = await fetch(`./api.php?action=${encodeURIComponent(action)}`, {
      cache: "no-store",
      ...options,
      headers
    });
    const ct = res.headers.get("content-type") || "";
    if (!ct.includes("application/json")) {
      throw new Error("NOT_PHP");
    }
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "API_ERROR");
    }
    return data;
  }

  async function detectServer() {
    try {
      const data = await apiFetch("ping");
      serverAvailable = Boolean(data && data.server);
    } catch (_) {
      serverAvailable = false;
    }
    updateSyncBadge();
  }

  function updateSyncBadge() {
    if ($("kpiSyncMode")) {
      $("kpiSyncMode").textContent = serverAvailable ? "Сервер (все устройства)" : "Локально (браузер)";
      $("kpiSyncMode").style.color = serverAvailable ? "var(--success)" : "var(--warning)";
    }
    if ($("serverModeSub")) {
      $("serverModeSub").textContent = serverAvailable
        ? "Сервер подключён · заявки со всех устройств"
        : "Локальный режим · для общей базы загрузите на PHP-хостинг";
    }
  }

  async function loadOrders() {
    if (serverAvailable) {
      try {
        const data = await apiFetch("orders");
        currentOrders = Array.isArray(data.orders) ? data.orders : [];
        renderOrders();
        return;
      } catch (_) {}
    }
    try {
      currentOrders = JSON.parse(localStorage.getItem(ordersKey) || "[]");
    } catch (_) {
      currentOrders = [];
    }
    renderOrders();
  }

  async function updateOrderStatus(id, status, isDelete = false) {
    if (serverAvailable) {
      try {
        const data = await apiFetch("update_order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(isDelete ? { id, delete: true } : { id, status })
        });
        currentOrders = data.orders || [];
        renderOrders();
        return;
      } catch (err) {
        showToast(`Ошибка сервера: ${err.message}`);
        return;
      }
    }

    const idx = currentOrders.findIndex((o) => String(o.id) === String(id));
    if (idx === -1) return;
    if (isDelete) currentOrders.splice(idx, 1);
    else currentOrders[idx].status = status;
    localStorage.setItem(ordersKey, JSON.stringify(currentOrders));
    renderOrders();
  }

  function statusLabel(st) {
    if (st === "cooking") return "Подтверждена";
    if (st === "done") return "Завершена";
    return "Новая";
  }

  function renderOrders() {
    const newCount = currentOrders.filter((o) => o.status === "new").length;
    const revenue = currentOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);

    $("kpiNew").textContent = newCount;
    $("kpiTotal").textContent = currentOrders.length;
    $("kpiRevenue").textContent = `${Math.round(revenue).toLocaleString("ru-RU")} ₽`;

    const filtered =
      statusFilter === "all" ? currentOrders : currentOrders.filter((o) => o.status === statusFilter);
    if (filtered.length === 0) {
      $("ordersList").innerHTML = `<div class="cart-empty">Заявок в этой категории пока нет. Оставьте заявку на сайте или нажмите «+ Тестовая заявка».</div>`;
      return;
    }

    $("ordersList").innerHTML = filtered
      .map((o) => {
        const dt = new Date(o.createdAt);
        const timeStr = isNaN(dt.getTime())
          ? ""
          : dt.toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
        const custName = (o.customer && o.customer.name) || o.name || "—";
        const custPhone = (o.customer && o.customer.phone) || o.phone || "—";
        const custTime = (o.customer && o.customer.time) || o.time || "";
        const custComment = (o.customer && o.customer.comment) || o.comment || "";
        const cleanPhone = String(custPhone).replace(/[^\d+]/g, "");
        const itemsHtml = (o.items || [])
          .map(
            (i) => `
            <div class="order-item-row ads-tabular">
              <span>${i.name}</span>
              <strong>${fmt((Number(i.price) || 0) * (Number(i.qty) || 1))}</strong>
            </div>`
          )
          .join("");

        return `
          <article class="order-card status-${o.status}" data-order-id="${o.id}">
            <div class="order-head">
              <div class="order-id-wrap">
                <strong class="order-id ads-tabular">Заявка #${o.id}</strong>
                <span class="status-pill is-${o.status}">${statusLabel(o.status)}</span>
              </div>
              <span style="font-size:13px; color:var(--muted);" class="ads-tabular">${timeStr}</span>
            </div>

            <div class="order-meta-grid">
              <div>Клиент: <strong>${custName}</strong></div>
              <div>Телефон: <a href="tel:${cleanPhone}" style="color:var(--amber); font-weight:600;" class="ads-tabular">${custPhone}</a></div>
              ${custTime ? `<div>Желаемое время: <strong>${custTime}</strong></div>` : ""}
              ${custComment ? `<div>Комментарий: <strong>${custComment}</strong></div>` : ""}
            </div>

            <div class="order-items-box">${itemsHtml}</div>

            <div class="order-foot">
              <strong style="font-size:20px; font-weight:400;" class="ads-tabular">Сумма: ${fmt(o.total)}</strong>
              <div class="order-actions">
                ${cleanPhone ? `<a href="tel:${cleanPhone}" class="ads-btn ads-btn-secondary">Позвонить</a>` : ""}
                ${o.status === "new" ? `<button type="button" class="ads-btn ads-btn-primary" data-set-status="cooking">Подтвердить</button>` : ""}
                ${o.status === "cooking" ? `<button type="button" class="ads-btn ads-btn-primary" data-set-status="done">Завершить</button>` : ""}
                <button type="button" class="ads-btn btn-danger-ghost" data-delete-order="1">Удалить</button>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function getRealCategories() {
    return (config.categories || []).filter((c) => c.id !== "all");
  }

  async function loadEditableMenu() {
    let loaded = null;
    if (serverAvailable) {
      try {
        const data = await apiFetch("menu");
        if (Array.isArray(data.menu)) loaded = data.menu;
      } catch (_) {}
    }
    if (!loaded) {
      try {
        const raw = localStorage.getItem(menuKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) loaded = parsed;
        }
      } catch (_) {}
    }
    const base = loaded || config.menu || [];
    editableMenu = base.map((item) => ({
      id: item.id || `svc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: item.category || (getRealCategories()[0] && getRealCategories()[0].id) || "haircuts",
      name: item.name || "",
      weight: item.weight || "",
      price: item.price && Number(item.price) > 0 ? Number(item.price) : "",
      priceFrom: item.priceFrom !== false,
      image: item.image || "",
      available: item.available !== false
    }));
    renderMenuEditor();
  }

  function escapeAttr(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;");
  }

  function renderMenuEditor() {
    const cats = getRealCategories();
    if (editableMenu.length === 0) {
      $("menuEditorList").innerHTML = `<div class="cart-empty">Услуг пока нет. Нажмите «+ Добавить услугу».</div>`;
      return;
    }

    $("menuEditorList").innerHTML = editableMenu
      .map((item, idx) => {
        const catOptions = cats
          .map((c) => `<option value="${c.id}" ${c.id === item.category ? "selected" : ""}>${c.label}</option>`)
          .join("");

        return `
          <article class="dish-edit-card ${item.available ? "" : "is-out"}" data-idx="${idx}">
            <div class="dish-photo-col">
              <div class="dish-thumb">
                ${item.image ? `<img src="${escapeAttr(item.image)}" alt="${escapeAttr(item.name)}" />` : `<span>Нет фото</span>`}
              </div>
              <label class="upload-btn-label">
                Загрузить фото
                <input type="file" accept="image/*" data-upload-idx="${idx}" hidden />
              </label>
              <input type="text" class="ads-input" style="font-size:12px; padding:6px 8px;" data-field="image" value="${escapeAttr(item.image)}" placeholder="или URL фото" />
            </div>

            <div>
              <div class="dish-fields-grid">
                <div class="form-field dish-field-full">
                  <label>Название услуги</label>
                  <input type="text" class="ads-input" data-field="name" value="${escapeAttr(item.name)}" placeholder="Например: Женская стрижка" />
                </div>

                <div class="form-field">
                  <label>Цена (₽, пусто = по запросу)</label>
                  <input type="number" min="0" step="50" class="ads-input ads-tabular" data-field="price" value="${item.price === "" ? "" : item.price}" placeholder="По запросу" />
                </div>

                <div class="form-field">
                  <label>Категория</label>
                  <select class="ads-input" data-field="category">${catOptions}</select>
                </div>
              </div>

              <div class="dish-controls-row">
                <button type="button" class="avail-btn ${item.available ? "is-in" : "is-out"}" data-toggle-avail="${idx}">
                  ${item.available ? "Активна на сайте" : "Скрыта с сайта"}
                </button>
                <button type="button" class="ads-btn btn-danger-ghost" data-remove-dish="${idx}">Удалить услугу</button>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function fileToCompressedDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 800;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function handleImageUpload(idx, file) {
    if (!file) return;
    if (serverAvailable) {
      try {
        const fd = new FormData();
        fd.append("image", file);
        const res = await fetch("./api.php?action=upload_image", {
          method: "POST",
          headers: { "X-Manager-Pin": validPin },
          body: fd
        });
        const data = await res.json();
        if (res.ok && data.ok && data.url) {
          editableMenu[idx].image = data.url;
          renderMenuEditor();
          showToast("Фото загружено на сервер");
          return;
        }
        showToast(data.error || "Ошибка загрузки фото");
        return;
      } catch (_) {}
    }

    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      editableMenu[idx].image = dataUrl;
      renderMenuEditor();
      showToast("Фото обновлено (нажмите «Сохранить прайс»)");
    } catch (_) {
      showToast("Не удалось обработать фото");
    }
  }

  async function saveMenuChanges() {
    const cleaned = editableMenu
      .filter((item) => String(item.name || "").trim().length > 0)
      .map((item) => {
        const numPrice = Number(item.price);
        const hasPrice = item.price !== "" && !isNaN(numPrice) && numPrice > 0;
        return {
          id: item.id,
          category: item.category,
          name: String(item.name).trim(),
          weight: String(item.weight || "").trim(),
          price: hasPrice ? numPrice : null,
          priceFrom: hasPrice ? item.priceFrom !== false : false,
          image: String(item.image || "").trim() || "./assets/images/interior.jpg",
          available: item.available !== false
        };
      });

    try {
      localStorage.setItem(menuKey, JSON.stringify(cleaned));
    } catch (_) {}

    if (serverAvailable) {
      try {
        await apiFetch("save_menu", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ menu: cleaned })
        });
        showToast("Прайс сохранён на сервере");
        return;
      } catch (err) {
        showToast(`Ошибка сохранения на сервер: ${err.message}`);
        return;
      }
    }

    showToast("Прайс сохранён локально");
  }

  function getBotSettings() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(botKey) || "{}");
    } catch (_) {}
    const cfgBot = (config.owner && config.owner.telegramBot) || {};
    return {
      token: String(saved.token || cfgBot.token || "").trim(),
      chatId: String(saved.chatId || cfgBot.chatId || "").trim()
    };
  }

  async function unlock() {
    sessionStorage.setItem(sessionKey, "1");
    $("pinScreen").hidden = true;
    $("adminMain").hidden = false;
    $("logoutBtn").hidden = false;

    const bot = getBotSettings();
    $("botTokenInput").value = bot.token;
    $("botChatIdInput").value = bot.chatId;

    await detectServer();
    await Promise.all([loadOrders(), loadEditableMenu()]);

    clearInterval(pollTimer);
    if (serverAvailable) {
      pollTimer = setInterval(loadOrders, 15000);
    }
  }

  $("pinForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if ($("pinInput").value.trim() === validPin) {
      $("pinError").textContent = "";
      unlock();
    } else {
      $("pinError").textContent = "Неверный PIN-код";
    }
  });

  $("logoutBtn").addEventListener("click", () => {
    clearInterval(pollTimer);
    sessionStorage.removeItem(sessionKey);
    $("adminMain").hidden = true;
    $("logoutBtn").hidden = true;
    $("pinScreen").hidden = false;
    $("pinInput").value = "";
  });

  document.querySelectorAll("[data-admin-view]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const view = btn.dataset.adminView;
      document.querySelectorAll("[data-admin-view]").forEach((b) => b.classList.toggle("is-active", b === btn));
      $("ordersView").hidden = view !== "orders";
      $("menuView").hidden = view !== "menu";
      $("telegramView").hidden = view !== "telegram";
      $("ordersToolbarActions").hidden = view !== "orders";
    });
  });

  $("statusFilterBar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-status-filter]");
    if (!btn) return;
    statusFilter = btn.dataset.statusFilter;
    document.querySelectorAll("[data-status-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderOrders();
  });

  $("ordersList").addEventListener("click", (e) => {
    const card = e.target.closest(".order-card");
    if (!card) return;
    const id = card.dataset.orderId;
    const stBtn = e.target.closest("[data-set-status]");
    if (stBtn) {
      updateOrderStatus(id, stBtn.dataset.setStatus, false);
      showToast(`Заявка #${id}: ${statusLabel(stBtn.dataset.setStatus)}`);
      return;
    }
    if (e.target.closest("[data-delete-order]")) {
      updateOrderStatus(id, "", true);
      showToast(`Заявка #${id} удалена`);
    }
  });

  $("refreshOrdersBtn").addEventListener("click", async () => {
    await loadOrders();
    showToast("Список заявок обновлён");
  });

  $("demoOrderBtn").addEventListener("click", async () => {
    const firstSvc = editableMenu[0] || { id: "demo", name: "Женская стрижка", price: 800 };
    const price = Number(firstSvc.price) || 0;
    const demo = {
      id: String(Math.floor(1000 + Math.random() * 9000)),
      createdAt: new Date().toISOString(),
      status: "new",
      mode: "booking",
      name: "Тестовый клиент",
      phone: "+7 (920) 000-00-00",
      time: "Завтра в 14:00",
      comment: "Тестовая заявка из панели менеджера",
      customer: {
        name: "Тестовый клиент",
        phone: "+7 (920) 000-00-00",
        time: "Завтра в 14:00",
        comment: "Тестовая заявка из панели менеджера"
      },
      items: [{ id: firstSvc.id, name: firstSvc.name, price, qty: 1 }],
      total: price
    };
    if (serverAvailable) {
      try {
        await fetch("./api.php?action=create_order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(demo)
        });
        await loadOrders();
        showToast(`Создана тестовая заявка #${demo.id}`);
        return;
      } catch (_) {}
    }
    currentOrders.unshift(demo);
    localStorage.setItem(ordersKey, JSON.stringify(currentOrders));
    renderOrders();
    showToast(`Добавлена тестовая заявка #${demo.id}`);
  });

  $("addDishBtn").addEventListener("click", () => {
    editableMenu.unshift({
      id: `svc-${Date.now()}`,
      category: (getRealCategories()[0] && getRealCategories()[0].id) || "haircuts",
      name: "Новая услуга",
      weight: "",
      price: "",
      priceFrom: true,
      image: "./assets/images/interior.jpg",
      available: true
    });
    renderMenuEditor();
    showToast("Новая услуга добавлена вверху списка");
  });

  $("saveMenuBtn").addEventListener("click", saveMenuChanges);

  $("resetMenuBtn").addEventListener("click", async () => {
    if (!confirm("Вернуть исходный список услуг из настроек сайта?")) return;
    localStorage.removeItem(menuKey);
    editableMenu = (config.menu || []).map((item) => ({
      ...item,
      price: item.price && Number(item.price) > 0 ? Number(item.price) : "",
      available: true
    }));
    renderMenuEditor();
    await saveMenuChanges();
  });

  $("menuEditorList").addEventListener("input", (e) => {
    const card = e.target.closest(".dish-edit-card");
    if (!card) return;
    const idx = Number(card.dataset.idx);
    const field = e.target.dataset.field;
    if (!field || !editableMenu[idx]) return;
    editableMenu[idx][field] = e.target.value;
    if (field === "image") {
      const thumb = card.querySelector(".dish-thumb");
      if (thumb) {
        const val = e.target.value.trim();
        thumb.innerHTML = val ? `<img src="${escapeAttr(val)}" alt="" />` : `<span>Нет фото</span>`;
      }
    }
  });

  $("menuEditorList").addEventListener("change", (e) => {
    const uploadIdx = e.target.dataset.uploadIdx;
    if (uploadIdx !== undefined && e.target.files && e.target.files[0]) {
      handleImageUpload(Number(uploadIdx), e.target.files[0]);
      return;
    }
    const card = e.target.closest(".dish-edit-card");
    if (!card) return;
    const idx = Number(card.dataset.idx);
    const field = e.target.dataset.field;
    if (field === "category" && editableMenu[idx]) {
      editableMenu[idx].category = e.target.value;
    }
  });

  $("menuEditorList").addEventListener("click", (e) => {
    const toggleBtn = e.target.closest("[data-toggle-avail]");
    if (toggleBtn) {
      const idx = Number(toggleBtn.dataset.toggleAvail);
      editableMenu[idx].available = !editableMenu[idx].available;
      renderMenuEditor();
      return;
    }
    const removeBtn = e.target.closest("[data-remove-dish]");
    if (removeBtn) {
      const idx = Number(removeBtn.dataset.removeDish);
      const name = (editableMenu[idx] && editableMenu[idx].name) || "услугу";
      if (!confirm(`Удалить «${name}» из прайса?`)) return;
      editableMenu.splice(idx, 1);
      renderMenuEditor();
      showToast("Услуга удалена (нажмите «Сохранить прайс»)");
    }
  });

  $("tgBotForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const token = $("botTokenInput").value.trim();
    const chatId = $("botChatIdInput").value.trim();
    const status = $("botSaveStatus");
    if (!token || !chatId) {
      status.textContent = "Укажите и Bot Token, и Chat ID.";
      status.className = "promo-status is-err";
      return;
    }
    localStorage.setItem(botKey, JSON.stringify({ token, chatId }));
    status.textContent = "Отправляем тестовое сообщение в Telegram...";
    status.className = "promo-status";
    try {
      const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: `Тест подключения — ${(config.brand && config.brand.name) || "ВЕНЕРА"}\nУведомления о новых заявках подключены.`
        })
      });
      if (res.ok) {
        status.textContent = "Готово! Тестовое сообщение отправлено в Telegram.";
        status.className = "promo-status is-ok";
      } else {
        status.textContent = "Ошибка Telegram API: проверьте токен и нажмите /start в боте.";
        status.className = "promo-status is-err";
      }
    } catch (_) {
      status.textContent = "Не удалось соединиться с Telegram API.";
      status.className = "promo-status is-err";
    }
  });

  $("clearBotBtn").addEventListener("click", () => {
    localStorage.removeItem(botKey);
    $("botTokenInput").value = "";
    $("botChatIdInput").value = "";
    $("botSaveStatus").textContent = "Бот отключён.";
    $("botSaveStatus").className = "promo-status";
  });

  window.addEventListener("storage", (e) => {
    if (e.key === ordersKey && !serverAvailable) loadOrders();
  });

  if (sessionStorage.getItem(sessionKey) === "1") {
    unlock();
  }
})();
