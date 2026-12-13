(() => {
  "use strict";

  const CENTER_ADDRESS = "北陽路 367 號, 豐原區, 臺中市, 臺灣";
  const FALLBACK_CENTER = { lat: 24.2510485, lng: 120.7373299 };
  const SEARCH_RADIUS_METERS = 5000;
  const NIDIN_STORES = [
    { id: "nidin-22065", name: "TEATOP第一味 豐原水源店", url: "https://order.nidin.shop/menu/22065", lat: 24.2555509, lng: 120.7413865, nidinDistance: 0.6, delivery: "你訂頁面標示免運" },
    { id: "nidin-1449", name: "TEATOP第一味 豐原豐東店", url: "https://order.nidin.shop/menu/1449", lat: 24.248463, lng: 120.7301249, nidinDistance: 1.3, delivery: "你訂頁面標示免運" },
    { id: "nidin-23698", name: "台茶1号 豐原豐東店", url: "https://order.nidin.shop/menu/23698", lat: 24.2461348, lng: 120.7287516, nidinDistance: 1.6, delivery: "你訂頁面標示免運" },
    { id: "nidin-27409", name: "CoCo都可 豐原南陽店", url: "https://order.nidin.shop/menu/27409", lat: 24.2454063, lng: 120.7273467, nidinDistance: 1.9, delivery: "你訂頁面標示免運" },
    { id: "nidin-29575", name: "十二韻 豐原南陽店", url: "https://order.nidin.shop/menu/29575", lat: 24.2449871, lng: 120.7271576, nidinDistance: 1.9, delivery: "你訂頁面標示免運" },
    { id: "nidin-23764", name: "得正 豐原南陽計劃", url: "https://order.nidin.shop/menu/23764", lat: 24.245431, lng: 120.726656, nidinDistance: 1.9, delivery: "你訂頁面標示免運" },
    { id: "nidin-28387", name: "迷客夏 臺中豐原南陽店", url: "https://order.nidin.shop/menu/28387", lat: 24.2459755, lng: 120.7262232, nidinDistance: 1.9, delivery: "你訂頁面標示免運" },
    { id: "nidin-23680", name: "大苑子 豐原南陽店", url: "https://order.nidin.shop/menu/23680", lat: 24.2459179, lng: 120.7261688, nidinDistance: 1.9, delivery: "你訂頁面標示免運" },
    { id: "nidin-15319", name: "一手私藏世界紅茶 豐原南陽店", url: "https://order.nidin.shop/menu/15319", lat: 24.2456811, lng: 120.7260049, nidinDistance: 2, delivery: "" },
    { id: "nidin-29065", name: "TEATOP第一味 豐原豐勢店", url: "https://order.nidin.shop/menu/29065", lat: 24.2648783, lng: 120.7451672, nidinDistance: 2, delivery: "你訂頁面標示免運" },
    { id: "nidin-30344", name: "序呈 豐原店", url: "https://order.nidin.shop/menu/30344", lat: 24.2468648, lng: 120.7247649, nidinDistance: 2.1, delivery: "你訂頁面標示免運" },
    { id: "nidin-31289", name: "古早亭仙草甘茶專賣店 豐原南陽店", url: "https://order.nidin.shop/menu/31289", lat: 24.247276, lng: 120.724294, nidinDistance: 2.1, delivery: "你訂頁面標示免運" },
    { id: "nidin-20301", name: "Mr.WISH 希望好茶 豐原中正店", url: "https://order.nidin.shop/menu/20301", lat: 24.2533692, lng: 120.7222656, nidinDistance: 2.3, delivery: "你訂頁面標示免運" },
    { id: "nidin-27037", name: "CoCo都可 豐原太平洋店", url: "https://order.nidin.shop/menu/27037", lat: 24.2510143, lng: 120.7205353, nidinDistance: 2.5, delivery: "" },
    { id: "nidin-21540", name: "天仁釀茶所 豐原店", url: "https://order.nidin.shop/menu/21540", lat: 24.2518268, lng: 120.7204509, nidinDistance: 2.5, delivery: "你訂頁面標示免運" },
    { id: "nidin-27640", name: "T4 清茶達人 豐原廟東店", url: "https://order.nidin.shop/menu/27640", lat: 24.250697, lng: 120.7194689, nidinDistance: 2.6, delivery: "你訂頁面標示免運" },
    { id: "nidin-23575", name: "得正 豐原廟東計劃", url: "https://order.nidin.shop/menu/23575", lat: 24.251771, lng: 120.719414, nidinDistance: 2.6, delivery: "你訂頁面標示免運" }
  ];
  const STORAGE_KEYS = {
    customStores: "fengyuan-tea-custom-stores-v1",
    storeOverrides: "fengyuan-tea-store-overrides-v1",
    hiddenStores: "fengyuan-tea-hidden-stores-v1",
    history: "fengyuan-tea-spin-history-v1",
    center: "fengyuan-tea-map-center-v1"
  };
  const COLORS = ["#2f704b", "#e8ab70", "#dce8d9", "#b8cfbd", "#f1d6b7", "#72957a"];
  const $ = (id) => document.getElementById(id);

  let map;
  let centerMarker;
  let radiusCircle;
  let storeLayer;
  let center = null;
  let stores = [];
  let wheelRotation = 0;
  let spinning = false;
  let editorMapPick = false;

  const readStorage = (key, fallback) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.error(`Could not read ${key} from localStorage`, error);
      return fallback;
    }
  };

  const writeStorage = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Could not save ${key} to localStorage`, error);
      showLocation(`儲存失敗：瀏覽器儲存空間無法使用。`);
      return false;
    }
  };

  function showLocation(message, isError = false) {
    const status = $("location-status");
    status.textContent = message;
    status.classList.toggle("status-error", isError);
  }

  function distanceKm(a, b) {
    const radians = (degrees) => degrees * Math.PI / 180;
    const dLat = radians(b.lat - a.lat);
    const dLon = radians(b.lng - a.lng);
    const lat1 = radians(a.lat);
    const lat2 = radians(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function setupMap() {
    map = L.map("map", { scrollWheelZoom: false }).setView([center.lat, center.lng], 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    storeLayer = L.layerGroup().addTo(map);
    centerMarker = L.marker([center.lat, center.lng], {
      draggable: true,
      title: "搜尋中心：北陽路 367 號"
    }).addTo(map);
    centerMarker.bindPopup("搜尋中心<br>拖曳標記可微調位置");
    radiusCircle = L.circle([center.lat, center.lng], {
      radius: SEARCH_RADIUS_METERS,
      color: "#e49a5e",
      weight: 1,
      fillColor: "#e49a5e",
      fillOpacity: 0.045,
      dashArray: "5 7"
    }).addTo(map);

    centerMarker.on("dragend", async () => {
      const point = centerMarker.getLatLng();
      center = { lat: point.lat, lng: point.lng, exact: false, useNidinDistances: false };
      writeStorage(STORAGE_KEYS.center, center);
      showLocation("已調整搜尋中心，重新搜尋 5 公里內店家。");
      await searchStores();
    });
    map.on("click", (event) => {
      if (!editorMapPick) return;
      $("field-lat").value = event.latlng.lat.toFixed(6);
      $("field-lng").value = event.latlng.lng.toFixed(6);
      editorMapPick = false;
      map.getContainer().classList.remove("map-picking");
      $("form-message").textContent = "已填入地圖座標。";
    });
  }

  function updateCenterOnMap() {
    if (!map || !centerMarker) return;
    const point = [center.lat, center.lng];
    centerMarker.setLatLng(point);
    radiusCircle.setLatLng(point);
    map.setView(point, map.getZoom());
  }

  function effectiveStores() {
    const overrides = readStorage(STORAGE_KEYS.storeOverrides, {});
    const hiddenIds = new Set(readStorage(STORAGE_KEYS.hiddenStores, []));
    const custom = readStorage(STORAGE_KEYS.customStores, []);
    const combined = [
      ...NIDIN_STORES.filter((store) => !hiddenIds.has(store.id)).map((store) => ({
        ...store,
        source: "nidin",
        ...(overrides[store.id] || {})
      })),
      ...custom
    ];
    const unique = new Map();
    for (const store of combined) {
      if (!Number.isFinite(Number(store.lat)) || !Number.isFinite(Number(store.lng))) continue;
      const straightLineDistance = distanceKm(center, { lat: Number(store.lat), lng: Number(store.lng) });
      const distance = center.useNidinDistances && store.nidinDistance != null
        ? Number(store.nidinDistance)
        : straightLineDistance;
      if (distance <= SEARCH_RADIUS_METERS / 1000) unique.set(store.id, { ...store, distance });
    }
    return [...unique.values()].sort((a, b) => a.distance - b.distance);
  }

  function searchStores() {
    stores = effectiveStores();
    renderStores();
    renderMapMarkers();
    renderWheel();
    renderAdminStores();
    const centerNote = center.exact
      ? `中心：${CENTER_ADDRESS}`
      : "未取得精確門牌座標，使用北陽路 367 號附近位置（可拖曳橘色標記微調）";
    showLocation(`${centerNote} · 店家資料來自你訂附近搜尋（2026/12/13）`);
  }

  function renderStores() {
    $("store-count").textContent = `${stores.length} 家`;
    $("list-count").textContent = `${stores.length} 家`;
    if (!stores.length) {
      $("store-list").innerHTML = '<div class="empty-state">這個範圍目前沒有找到飲料店資料。<br>可重新搜尋，或由管理者手動新增。</div>';
      return;
    }
    $("store-list").innerHTML = stores.map((store) => {
      const url = store.url ? safeUrl(store.url) : "";
      const delivery = store.minimum !== "" && store.minimum != null
        ? `外送門檻 $${escapeHtml(store.minimum)}${store.delivery ? ` · ${escapeHtml(store.delivery)}` : ""}`
        : store.delivery ? escapeHtml(store.delivery) : "外送門檻尚未提供";
      const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name} 豐原`)}`;
      const menuLabel = store.source === "nidin" ? "你訂菜單 ↗" : "官網／菜單 ↗";
      return `<article class="store-card">
        <div class="store-card-top"><h3>${escapeHtml(store.name)}</h3><span class="distance">${store.distance.toFixed(1)} km</span></div>
        <p class="store-meta">${delivery}</p>
        <div class="store-links">${url ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${menuLabel}</a>` : ""}<a href="${searchUrl}" target="_blank" rel="noopener noreferrer">地圖導航 ↗</a></div>
      </article>`;
    }).join("");
  }

  function renderMapMarkers() {
    if (!storeLayer) return;
    storeLayer.clearLayers();
    stores.forEach((store, index) => {
      const icon = L.divIcon({
        className: "",
        html: `<div class="map-pin" style="background:${COLORS[index % COLORS.length]}"><span>${index + 1}</span></div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 28]
      });
      const links = store.url ? `<br><a href="${escapeHtml(safeUrl(store.url))}" target="_blank" rel="noopener noreferrer">${store.source === "nidin" ? "你訂菜單" : "官網／菜單"}</a>` : "";
      L.marker([Number(store.lat), Number(store.lng)], { icon }).bindPopup(
        `<strong>${escapeHtml(store.name)}</strong><br>${store.distance.toFixed(1)} km${links}`
      ).addTo(storeLayer);
    });
  }

  function renderWheel() {
    const wheel = $("wheel");
    if (!stores.length) {
      wheel.style.background = "#e8eee8";
      wheel.innerHTML = "";
      $("spin-button").disabled = true;
      $("wheel-hint").textContent = "沒有可抽選的店家，請重新搜尋或新增店家";
      return;
    }
    const step = 360 / stores.length;
    const stops = stores.map((_, index) =>
      `${COLORS[index % COLORS.length]} ${index * step}deg ${(index + 1) * step}deg`
    );
    wheel.style.background = `conic-gradient(${stops.join(",")})`;
    wheel.innerHTML = stores.map((store, index) => {
      const angle = index * step + step / 2;
      const light = index % COLORS.length === 2 || index % COLORS.length === 3 || index % COLORS.length === 4;
      return `<span class="wheel-label${light ? " is-light" : ""}" title="${escapeHtml(store.name)}" style="transform:translate(-50%,-50%) rotate(${angle}deg) translateY(-${Math.min(83, 15 + stores.length * 2)}px) rotate(${-angle}deg)">${escapeHtml(store.name)}</span>`;
    }).join("");
    $("spin-button").disabled = spinning;
    $("wheel-hint").textContent = `目前有 ${stores.length} 家店，轉盤機會均等`;
  }

  function renderHistory() {
    const history = readStorage(STORAGE_KEYS.history, []);
    const counts = new Map();
    history.forEach((entry) => counts.set(entry.storeId, (counts.get(entry.storeId) || 0) + 1));
    const winner = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    if (winner) {
      const foundStore = stores.find((store) => store.id === winner[0]);
      $("popular-name").textContent = foundStore?.name || history.find((entry) => entry.storeId === winner[0])?.storeName || "已移除的店家";
      $("popular-count").textContent = `被轉出 ${winner[1]} 次`;
    } else {
      $("popular-name").textContent = "尚無紀錄";
      $("popular-count").textContent = "轉動轉盤，累積人氣";
    }
    $("history-list").innerHTML = history.length
      ? history.slice(0, 12).map((entry, index) => `<li class="history-item">
          <span class="history-index">${String(index + 1).padStart(2, "0")}</span>
          <span class="history-detail"><strong>${escapeHtml(entry.storeName)}</strong><time>${formatDate(entry.timestamp)}</time></span>
        </li>`).join("")
      : '<li class="empty-history">還沒有轉盤紀錄</li>';
  }

  function spinWheel() {
    if (spinning || !stores.length) return;
    spinning = true;
    $("winner").hidden = true;
    $("spin-button").disabled = true;
    const selectedIndex = Math.floor(Math.random() * stores.length);
    const step = 360 / stores.length;
    const segmentCenter = selectedIndex * step + step / 2;
    const currentModulo = ((wheelRotation % 360) + 360) % 360;
    const alignment = (360 - segmentCenter - currentModulo + 360) % 360;
    wheelRotation += 360 * 6 + alignment;
    $("wheel").style.transform = `rotate(${wheelRotation}deg)`;
    const finish = () => {
      $("wheel").removeEventListener("transitionend", finish);
      spinning = false;
      renderWheel();
      const store = stores[selectedIndex];
      const history = readStorage(STORAGE_KEYS.history, []);
      history.unshift({ storeId: store.id, storeName: store.name, timestamp: new Date().toISOString() });
      if (writeStorage(STORAGE_KEYS.history, history)) renderHistory();
      const winner = $("winner");
      winner.innerHTML = `<span>今天就喝</span><strong>${escapeHtml(store.name)}</strong>${store.url ? `<a href="${escapeHtml(safeUrl(store.url))}" target="_blank" rel="noopener noreferrer">前往${store.source === "nidin" ? "你訂菜單" : "官網／菜單"} ↗</a>` : ""}`;
      winner.hidden = false;
    };
    $("wheel").addEventListener("transitionend", finish, { once: true });
    window.setTimeout(() => {
      if (spinning) finish();
    }, 5200);
  }

  function renderAdminStores() {
    const customStores = readStorage(STORAGE_KEYS.customStores, []);
    const overrides = readStorage(STORAGE_KEYS.storeOverrides, {});
    const hiddenIds = new Set(readStorage(STORAGE_KEYS.hiddenStores, []));
    const listed = new Map();
    NIDIN_STORES.filter((store) => !hiddenIds.has(store.id)).forEach((store) => {
      listed.set(store.id, { ...store, source: "nidin", ...(overrides[store.id] || {}) });
    });
    customStores.forEach((store) => listed.set(store.id, store));
    Object.keys(overrides).forEach((id) => {
      if (!listed.has(id) && !hiddenIds.has(id)) {
        const source = id.startsWith("nidin-") ? "nidin" : id.startsWith("osm-") ? "osm" : "custom";
        listed.set(id, { id, ...overrides[id], source });
      }
    });
    const allStores = [...listed.values()];
    $("admin-store-list").innerHTML = allStores.length
      ? allStores.map((store) => `<div class="admin-store-row">
          <div><strong>${escapeHtml(store.name)}</strong><span>${store.source === "nidin" ? "你訂附近店家資料" : store.source === "osm" ? "OpenStreetMap 店家資料" : "手動新增店家"}</span></div>
          <button class="button button-quiet edit-store" type="button" data-store-id="${escapeHtml(store.id)}">編輯</button>
        </div>`).join("")
      : '<div class="empty-state">目前沒有可管理的店家。</div>';
  }

  function openForm(store) {
    $("store-form").hidden = false;
    $("form-message").textContent = "";
    $("form-title").textContent = store ? "編輯店家" : "新增店家";
    $("edit-store-id").value = store?.id || "";
    $("field-name").value = store?.name || "";
    $("field-url").value = store?.url || "";
    $("field-minimum").value = store?.minimum ?? "";
    $("field-delivery").value = store?.delivery || "";
    $("field-lat").value = store?.lat ?? "";
    $("field-lng").value = store?.lng ?? "";
    $("delete-store").hidden = !store;
    $("store-form").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function saveStore(event) {
    event.preventDefault();
    const id = $("edit-store-id").value || `custom-${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
    const name = $("field-name").value.trim();
    const url = $("field-url").value.trim();
    const latValue = $("field-lat").value.trim();
    const lngValue = $("field-lng").value.trim();
    if (!name) {
      $("form-message").textContent = "請填寫店家名稱。";
      return;
    }
    if ((latValue && !lngValue) || (!latValue && lngValue)) {
      $("form-message").textContent = "緯度與經度請一起填寫，或留空。";
      return;
    }
    if (url && !safeUrl(url)) {
      $("form-message").textContent = "網址請使用 http 或 https 開頭的有效網址。";
      return;
    }
    const oldStore = stores.find((store) => store.id === id);
    const store = {
      id,
      name,
      url,
      minimum: $("field-minimum").value,
      delivery: $("field-delivery").value.trim(),
      lat: latValue ? Number(latValue) : (oldStore?.lat ?? center.lat),
      lng: lngValue ? Number(lngValue) : (oldStore?.lng ?? center.lng),
      source: oldStore?.source || (id.startsWith("nidin-") ? "nidin" : id.startsWith("osm-") ? "osm" : "custom")
    };
    if (!Number.isFinite(store.lat) || !Number.isFinite(store.lng) || Math.abs(store.lat) > 90 || Math.abs(store.lng) > 180) {
      $("form-message").textContent = "請輸入有效的經緯度。";
      return;
    }

    let success;
    if (store.source === "osm" || store.source === "nidin") {
      const overrides = readStorage(STORAGE_KEYS.storeOverrides, {});
      overrides[id] = { name, url, minimum: store.minimum, delivery: store.delivery, lat: store.lat, lng: store.lng };
      success = writeStorage(STORAGE_KEYS.storeOverrides, overrides);
    } else {
      const customStores = readStorage(STORAGE_KEYS.customStores, []);
      const position = customStores.findIndex((entry) => entry.id === id);
      if (position >= 0) customStores[position] = store;
      else customStores.push(store);
      success = writeStorage(STORAGE_KEYS.customStores, customStores);
    }
    if (!success) {
      $("form-message").textContent = "儲存失敗，請檢查瀏覽器儲存空間。";
      return;
    }
    $("store-form").hidden = true;
    searchStores();
  }

  function deleteStore() {
    const id = $("edit-store-id").value;
    if (!id) return;
    const store = stores.find((entry) => entry.id === id);
    if (store?.source === "osm" || store?.source === "nidin" || id.startsWith("osm-") || id.startsWith("nidin-")) {
      const hidden = new Set(readStorage(STORAGE_KEYS.hiddenStores, []));
      hidden.add(id);
      writeStorage(STORAGE_KEYS.hiddenStores, [...hidden]);
      const overrides = readStorage(STORAGE_KEYS.storeOverrides, {});
      delete overrides[id];
      writeStorage(STORAGE_KEYS.storeOverrides, overrides);
    } else {
      const customStores = readStorage(STORAGE_KEYS.customStores, []).filter((entry) => entry.id !== id);
      writeStorage(STORAGE_KEYS.customStores, customStores);
    }
    $("store-form").hidden = true;
    searchStores();
  }

  function exportHistory() {
    const history = readStorage(STORAGE_KEYS.history, []);
    if (!history.length) {
      showLocation("目前沒有轉盤紀錄可匯出。");
      return;
    }
    const rows = [["店家", "轉出時間"], ...history.map((entry) => [entry.storeName, formatDate(entry.timestamp)])];
    const csv = "\uFEFF" + rows.map((row) => row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `fengyuan-tea-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  function safeUrl(value) {
    try {
      const parsed = new URL(value, window.location.href);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
      return "";
    }
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "時間未知";
    return new Intl.DateTimeFormat("zh-TW", {
      month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false
    }).format(date);
  }

  async function initialize() {
    renderHistory();
    $("spin-button").addEventListener("click", spinWheel);
    $("admin-toggle").addEventListener("click", () => {
      $("admin-panel").hidden = !$("admin-panel").hidden;
      if (!$("admin-panel").hidden) $("admin-panel").scrollIntoView({ behavior: "smooth" });
    });
    $("close-admin").addEventListener("click", () => { $("admin-panel").hidden = true; });
    $("add-store").addEventListener("click", () => openForm(null));
    $("cancel-form").addEventListener("click", () => { $("store-form").hidden = true; });
    $("store-form").addEventListener("submit", saveStore);
    $("delete-store").addEventListener("click", deleteStore);
    $("export-history").addEventListener("click", exportHistory);
    $("admin-store-list").addEventListener("click", (event) => {
      const button = event.target.closest(".edit-store");
      if (!button) return;
      const storeId = button.dataset.storeId;
      const storeOverrides = readStorage(STORAGE_KEYS.storeOverrides, {});
      const nidinStore = NIDIN_STORES.find((entry) => entry.id === storeId);
      const store = stores.find((entry) => entry.id === storeId) ||
        (nidinStore ? { ...nidinStore, ...storeOverrides[storeId] } : null) ||
        readStorage(STORAGE_KEYS.customStores, []).find((entry) => entry.id === button.dataset.storeId) ||
        (storeId.startsWith("nidin-") || storeId.startsWith("osm-")
          ? {
            id: storeId,
            source: storeId.startsWith("nidin-") ? "nidin" : "osm",
            ...storeOverrides[storeId]
          }
          : null);
      if (store) openForm(store);
    });
    $("field-lat").addEventListener("focus", enableMapPicker);
    $("field-lng").addEventListener("focus", enableMapPicker);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && editorMapPick) {
        editorMapPick = false;
        map.getContainer().classList.remove("map-picking");
      }
    });

    const savedCenter = readStorage(STORAGE_KEYS.center, null);
    center = savedCenter && Number.isFinite(savedCenter.lat) && Number.isFinite(savedCenter.lng)
      ? { ...savedCenter, exact: false, useNidinDistances: false }
      : { ...FALLBACK_CENTER, exact: false, useNidinDistances: true };
    setupMap();
    renderHistory();
    searchStores();
  }

  function enableMapPicker() {
    if (!map || $("store-form").hidden) return;
    editorMapPick = true;
    map.getContainer().classList.add("map-picking");
    $("form-message").textContent = "請在地圖上點選店家位置；按 Esc 可取消。";
  }

  initialize();
})();
