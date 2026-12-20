(() => {
  "use strict";

  const CENTER_ADDRESS = "北陽路 367 號, 豐原區, 臺中市, 臺灣";
  const PHOTON_API = "https://photon.komoot.io/api/";
  const FALLBACK_CENTER = { lat: 24.2520428, lng: 120.738943 };
  const SEARCH_RADIUS_METERS = 5000;
  const NIDIN_STORES = [
    { id: "nidin-22065", name: "TEATOP第一味 豐原水源店", url: "https://order.nidin.shop/menu/22065", lat: 24.2555509, lng: 120.7413865, nidinDistance: 0.6 },
    { id: "nidin-1449", name: "TEATOP第一味 豐原豐東店", url: "https://order.nidin.shop/menu/1449", lat: 24.248463, lng: 120.7301249, nidinDistance: 1.3 },
    { id: "nidin-23698", name: "台茶1号 豐原豐東店", url: "https://order.nidin.shop/menu/23698", lat: 24.2461348, lng: 120.7287516, nidinDistance: 1.6 },
    { id: "nidin-27409", name: "CoCo都可 豐原南陽店", url: "https://order.nidin.shop/menu/27409", lat: 24.2454063, lng: 120.7273467, nidinDistance: 1.9 },
    { id: "nidin-29575", name: "十二韻 豐原南陽店", url: "https://order.nidin.shop/menu/29575", lat: 24.2449871, lng: 120.7271576, nidinDistance: 1.9 },
    { id: "nidin-23764", name: "得正 豐原南陽計劃", url: "https://order.nidin.shop/menu/23764", lat: 24.245431, lng: 120.726656, nidinDistance: 1.9 },
    { id: "nidin-28387", name: "迷客夏 臺中豐原南陽店", url: "https://order.nidin.shop/menu/28387", lat: 24.2459755, lng: 120.7262232, nidinDistance: 1.9 },
    { id: "nidin-23680", name: "大苑子 豐原南陽店", url: "https://order.nidin.shop/menu/23680", lat: 24.2459179, lng: 120.7261688, nidinDistance: 1.9 },
    { id: "nidin-15319", name: "一手私藏世界紅茶 豐原南陽店", url: "https://order.nidin.shop/menu/15319", lat: 24.2456811, lng: 120.7260049, nidinDistance: 2, delivery: "" },
    { id: "nidin-29065", name: "TEATOP第一味 豐原豐勢店", url: "https://order.nidin.shop/menu/29065", lat: 24.2648783, lng: 120.7451672, nidinDistance: 2 },
    { id: "nidin-30344", name: "序呈 豐原店", url: "https://order.nidin.shop/menu/30344", lat: 24.2468648, lng: 120.7247649, nidinDistance: 2.1 },
    { id: "nidin-31289", name: "古早亭仙草甘茶專賣店 豐原南陽店", url: "https://order.nidin.shop/menu/31289", lat: 24.247276, lng: 120.724294, nidinDistance: 2.1 },
    { id: "nidin-20301", name: "Mr.WISH 希望好茶 豐原中正店", url: "https://order.nidin.shop/menu/20301", lat: 24.2533692, lng: 120.7222656, nidinDistance: 2.3 },
    { id: "nidin-27037", name: "CoCo都可 豐原太平洋店", url: "https://order.nidin.shop/menu/27037", lat: 24.2510143, lng: 120.7205353, nidinDistance: 2.5, delivery: "" },
    { id: "nidin-21540", name: "天仁釀茶所 豐原店", url: "https://order.nidin.shop/menu/21540", lat: 24.2518268, lng: 120.7204509, nidinDistance: 2.5 },
    { id: "nidin-27640", name: "T4 清茶達人 豐原廟東店", url: "https://order.nidin.shop/menu/27640", lat: 24.250697, lng: 120.7194689, nidinDistance: 2.6 },
    { id: "nidin-23575", name: "得正 豐原廟東計劃", url: "https://order.nidin.shop/menu/23575", lat: 24.251771, lng: 120.719414, nidinDistance: 2.6 }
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
  let manualCoordinates = false;
  let geocodedAddress = "";
  let geocodedExact = false;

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
      manualCoordinates = true;
      geocodedAddress = "";
      geocodedExact = false;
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
    showLocation(`${centerNote} · 店家資料更新至2027/01/01`);
  }

  function renderStores() {
    $("store-count").textContent = `${stores.length} 家`;
    $("list-count").textContent = `${stores.length} 家`;
    if (!stores.length) {
      $("store-list").innerHTML = '<div class="empty-state">這個範圍目前沒有找到飲料店資料。<br>可重新搜尋，或由管理者手動新增。</div>';
      return;
    }
    const sortMode = $("store-sort").value;
    const displayedStores = [...stores];
    if (sortMode === "minimum-asc" || sortMode === "minimum-desc") {
      const direction = sortMode === "minimum-asc" ? 1 : -1;
      const minimumAmount = (store) => {
        if (store.minimum === "" || store.minimum == null) return null;
        const amount = Number(store.minimum);
        return Number.isFinite(amount) && amount >= 0 ? amount : null;
      };
      displayedStores.sort((a, b) => {
        const amountA = minimumAmount(a);
        const amountB = minimumAmount(b);
        if (amountA == null || amountB == null) {
          if (amountA == null && amountB == null) return a.distance - b.distance;
          return amountA == null ? 1 : -1;
        }
        return direction * (amountA - amountB) || a.distance - b.distance;
      });
    }
    $("store-list").innerHTML = displayedStores.map((store) => {
      const url = store.url ? safeUrl(store.url) : "";
      const hasMinimum = store.minimum !== "" && store.minimum != null &&
        Number.isFinite(Number(store.minimum)) && Number(store.minimum) >= 0;
      const delivery = hasMinimum
        ? `外送門檻 $${escapeHtml(store.minimum)}${store.delivery ? ` · ${escapeHtml(store.delivery)}` : ""}`
        : `未標示外送門檻${store.delivery ? ` · ${escapeHtml(store.delivery)}` : ""}`;
      const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${store.name} 豐原`)}`;
      const menuLabel = store.source === "nidin" ? "你訂菜單 ↗" : "官網／菜單 ↗";
      return `<article class="store-card">
        <div class="store-card-top"><h3>${escapeHtml(store.name)}</h3><span class="distance">${store.distance.toFixed(1)} km</span></div>
        ${delivery ? `<p class="store-meta">${delivery}</p>` : ""}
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
    wheel.replaceChildren();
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
    const allStores = [...listed.values()].sort((a, b) =>
      Number(Boolean(b.locationIssue)) - Number(Boolean(a.locationIssue))
    );
    $("admin-store-list").innerHTML = allStores.length
      ? allStores.map((store) => `<div class="admin-store-row">
          <div><strong>${escapeHtml(store.name)}</strong><span class="${store.locationIssue ? "admin-store-issue" : ""}">${escapeHtml(store.locationIssue || (store.source === "nidin" ? "你訂附近店家資料" : store.source === "osm" ? "OpenStreetMap 店家資料" : "手動新增店家"))}</span></div>
          <button class="button button-quiet edit-store" type="button" data-store-id="${escapeHtml(store.id)}">編輯</button>
        </div>`).join("")
      : '<div class="empty-state">目前沒有可管理的店家。</div>';
    positionStoreForm();
  }

  function positionStoreForm() {
    const form = $("store-form");
    if (form.hidden) return;
    const list = $("admin-store-list");
    const storeId = $("edit-store-id").value;
    const editButton = [...list.querySelectorAll(".edit-store")]
      .find((button) => button.dataset.storeId === storeId);
    const row = editButton?.closest(".admin-store-row");
    if (row) row.insertAdjacentElement("afterend", form);
    else list.append(form);
  }

  function openForm(store) {
    $("store-form").hidden = false;
    $("form-message").textContent = store?.locationIssue ? `待修正：${store.locationIssue}` : "";
    manualCoordinates = false;
    geocodedAddress = "";
    geocodedExact = false;
    $("form-title").textContent = store ? "編輯店家" : "新增店家";
    $("edit-store-id").value = store?.id || "";
    $("field-name").value = store?.name || "";
    $("field-url").value = store?.url || "";
    $("field-address").value = store?.address || "";
    $("field-minimum").value = store?.minimum ?? "";
    $("field-delivery").value = store?.delivery || "";
    $("field-lat").value = store?.lat ?? "";
    $("field-lng").value = store?.lng ?? "";
    $("delete-store").hidden = !store;
    positionStoreForm();
  }

  function normalizedHouseNumber(value) {
    const match = String(value ?? "").match(/(\d+)(?:\s*(?:之|-)\s*(\d+))?/);
    if (!match) return "";
    return `${Number(match[1])}${match[2] ? `-${Number(match[2])}` : ""}`;
  }

  function normalizedLocationText(value) {
    return String(value ?? "").replace(/\s/g, "").replace(/[臺台]/g, "台");
  }

  async function geocodeStoreAddress(address) {
    const normalizedAddress = String(address ?? "")
      .normalize("NFKC")
      .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
      .replace(/\u00A0/g, " ")
      .replace(/[，,、]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const adminFreeAddress = normalizedAddress
      .replace(/[\u4e00-\u9fff]{2,3}[市縣區鄉鎮]/g, " ")
      .replace(/(?:臺灣|台灣|Taiwan)/gi, " ")
      .replace(/(?:^|\s)\d{3,6}(?=\s|$)/g, " ");
    const addressWithoutVillage = adminFreeAddress.replace(
      /[\u4e00-\u9fff]{2,4}[里村](?=[\u4e00-\u9fff]{2,8}(?:大道|路|街))/g,
      " "
    );
    const streetMatch = addressWithoutVillage.match(/[\u4e00-\u9fffA-Za-z0-9]+?(?:大道|路|街)(?:[0-9一二三四五六七八九十]+段)?(?:\d+巷)?(?:\d+弄)?/);
    const street = streetMatch?.[0] || "";
    const remainder = streetMatch
      ? addressWithoutVillage.slice(streetMatch.index + streetMatch[0].length)
      : addressWithoutVillage;
    const houseNumber = normalizedHouseNumber(remainder);
    if (houseNumber && !street) {
      throw new Error("地址需要包含路名，才能確認門牌位置。");
    }

    const district = normalizedAddress.match(/(?:市|縣)([\u4e00-\u9fff]{2,3}[區鄉鎮])/)?.[1] ||
      normalizedAddress.match(/(?:^|[\s,，])([\u4e00-\u9fff]{2,3}[區鄉鎮])/)?.[1] || "";
    const city = normalizedAddress.match(/(?:臺中市|台中市|[\u4e00-\u9fff]{2,3}[市縣])/i)?.[0] || "";
    const query = street
      ? [street, houseNumber, district.replace(/[區鄉鎮]$/, ""), city.replace(/[市縣]$/, ""), "臺灣"].filter(Boolean).join(" ")
      : `${normalizedAddress} 臺灣`;
    const attemptedQueries = [];
    const searchPhoton = async (searchQuery) => {
      attemptedQueries.push(searchQuery);
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      let response;
      try {
        response = await fetch(`${PHOTON_API}?q=${encodeURIComponent(searchQuery)}&limit=10`, {
          signal: controller.signal,
          headers: { Accept: "application/json" }
        });
      } catch (error) {
        if (error.name === "AbortError") throw new Error("地址查詢逾時，請稍後重試或在地圖手動選點。");
        throw new Error("無法連線至 Photon 地址查詢服務，請檢查網路後重試。");
      } finally {
        window.clearTimeout(timeout);
      }
      if (!response.ok) throw new Error(`Photon 地址查詢失敗（HTTP ${response.status}）。`);
      return (await response.json()).features || [];
    };
    const matchesExactAddress = (candidate) => {
      const properties = candidate.properties || {};
      if (properties.countrycode !== "TW") return false;
      if (district && normalizedLocationText(properties.district) !== normalizedLocationText(district)) return false;
      if (city && normalizedLocationText(properties.city) !== normalizedLocationText(city)) return false;
      if (street && normalizedLocationText(properties.street) !== normalizedLocationText(street)) return false;
      if (houseNumber && normalizedHouseNumber(properties.housenumber) !== houseNumber) return false;
      if (street && !houseNumber && properties.type !== "street") return false;
      return true;
    };
    const matchesFuzzyAddress = (candidate) => {
      const properties = candidate.properties || {};
      if (properties.countrycode !== "TW") return false;
      const matchesPart = (expected, actual) => {
        if (!expected || !actual) return true;
        const normalizedExpected = normalizedLocationText(expected);
        const normalizedActual = normalizedLocationText(actual);
        return normalizedExpected.includes(normalizedActual) || normalizedActual.includes(normalizedExpected);
      };
      if (district && properties.district && !matchesPart(district, properties.district)) return false;
      if (city && properties.city && properties.county &&
          !matchesPart(city, properties.city) && !matchesPart(city, properties.county)) return false;
      if (city && properties.city && !properties.county && !matchesPart(city, properties.city) &&
          !(district && matchesPart(district, properties.city))) return false;
      if (district && !properties.district && properties.city &&
          !matchesPart(district, properties.city) && !matchesPart(city, properties.city)) return false;
      const featureStreet = properties.street || (properties.type === "street" ? properties.name : "");
      if (street && !featureStreet) return false;
      if (street && !matchesPart(street, featureStreet)) return false;
      if (houseNumber && normalizedHouseNumber(properties.housenumber) !== houseNumber &&
          !(properties.type === "street" && !properties.housenumber)) return false;
      if (street && !houseNumber && properties.type !== "street") return false;
      return true;
    };
    let features = await searchPhoton(query);
    let feature = features.find(matchesExactAddress);
    const exactFeature = Boolean(feature);
    if (!feature) {
      feature = features.find(matchesFuzzyAddress);
    }
    if (!feature && street && houseNumber) {
      const streetQuery = [street, district.replace(/[區鄉鎮]$/, ""), city.replace(/[市縣]$/, ""), "臺灣"]
        .filter(Boolean)
        .join(" ");
      features = await searchPhoton(streetQuery);
      feature = features.find(matchesFuzzyAddress);
    }
    if (!feature) {
      throw new Error(`Photon 找不到相符的台灣地址或門牌（查詢：${attemptedQueries.join("；")}）；請確認地址，或在地圖手動選點。`);
    }
    const [lng, lat] = feature.geometry.coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      throw new Error("Photon 回傳的座標無效，請改在地圖手動選點。");
    }
    return {
      lat,
      lng,
      exact: Boolean(houseNumber && exactFeature),
      approximate: !exactFeature
    };
  }

  async function locateAddress() {
    const address = $("field-address").value.trim();
    if (!address) {
      $("form-message").textContent = "請先輸入店家地址。";
      return;
    }
    const button = $("geocode-address");
    button.disabled = true;
    $("form-message").textContent = "正在查詢台灣地址…";
    try {
      const location = await geocodeStoreAddress(address);
      $("field-lat").value = location.lat.toFixed(6);
      $("field-lng").value = location.lng.toFixed(6);
      manualCoordinates = false;
      geocodedAddress = address;
      geocodedExact = location.exact;
      $("form-message").textContent = location.exact
        ? "已找到相符門牌並填入座標。"
        : location.approximate
          ? "已使用相近地址定位（非精確門牌），請確認地圖標記。"
          : "已找到道路位置（非精確門牌），請確認地圖標記。";
    } catch (error) {
      $("form-message").textContent = error.message || "地址定位失敗，請檢查地址或在地圖手動選點。";
    } finally {
      button.disabled = false;
    }
  }

  async function saveStore(event) {
    event.preventDefault();
    const id = $("edit-store-id").value || `custom-${crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
    const name = $("field-name").value.trim();
    const url = $("field-url").value.trim();
    const address = $("field-address").value.trim();
    const latValue = $("field-lat").value.trim();
    const lngValue = $("field-lng").value.trim();
    if (!name) {
      $("form-message").textContent = "請填寫店家名稱。";
      return;
    }
    if (!address && ((latValue && !lngValue) || (!latValue && lngValue))) {
      $("form-message").textContent = "緯度與經度請一起填寫，或留空。";
      return;
    }
    if (url && !safeUrl(url)) {
      $("form-message").textContent = "網址請使用 http 或 https 開頭的有效網址。";
      return;
    }
    const oldStore = stores.find((store) => store.id === id);
    const submitButton = $("store-form").querySelector('[type="submit"]');
    submitButton.disabled = true;
    let location;
    try {
      if (address && manualCoordinates && latValue && lngValue) {
        location = {
          lat: Number(latValue),
          lng: Number(lngValue),
          exact: true,
          manualFallbackMessage: "已使用手動座標定位；地址文字仍會保存在店家資料中。"
        };
      } else if (address && geocodedAddress === address && latValue && lngValue) {
        location = {
          lat: Number(latValue),
          lng: Number(lngValue),
          exact: geocodedExact,
          approximate: !geocodedExact
        };
      } else if (address) {
        try {
          location = await geocodeStoreAddress(address);
        } catch (error) {
          if (!manualCoordinates || !latValue || !lngValue) throw error;
          location = {
            lat: Number(latValue),
            lng: Number(lngValue),
            manualFallbackMessage: `地址未能定位，已使用地圖手動選取的座標。${error.message}`
          };
        }
      } else if (latValue && lngValue) {
        location = { lat: Number(latValue), lng: Number(lngValue), exact: true };
      } else if (oldStore) {
        location = {
          lat: Number(oldStore.lat),
          lng: Number(oldStore.lng),
          exact: !oldStore.locationIssue,
          approximate: Boolean(oldStore.locationIssue)
        };
      } else {
        throw new Error("請輸入店家地址，或在地圖選點／填寫經緯度。");
      }
    } catch (error) {
      $("form-message").textContent = error.message || "地址定位失敗，請確認地址或在地圖手動選點。";
      submitButton.disabled = false;
      return;
    }
    const store = {
      id,
      name,
      url,
      address,
      minimum: $("field-minimum").value,
      delivery: $("field-delivery").value.trim(),
      lat: location.lat,
      lng: location.lng,
      locationIssue: manualCoordinates || location.exact
        ? ""
        : location.approximate
          ? "以相近地址定位，請管理者確認地圖標記或手動選點。"
          : oldStore?.locationIssue || "僅定位到道路位置，請管理者確認地圖標記或手動選點。",
      source: oldStore?.source || (id.startsWith("nidin-") ? "nidin" : id.startsWith("osm-") ? "osm" : "custom")
    };
    if (!Number.isFinite(store.lat) || !Number.isFinite(store.lng) || Math.abs(store.lat) > 90 || Math.abs(store.lng) > 180) {
      $("form-message").textContent = "請輸入有效的經緯度。";
      submitButton.disabled = false;
      return;
    }

    let success;
    if (store.source === "osm" || store.source === "nidin") {
      const overrides = readStorage(STORAGE_KEYS.storeOverrides, {});
      overrides[id] = {
        name,
        url,
        address,
        minimum: store.minimum,
        delivery: store.delivery,
        lat: store.lat,
        lng: store.lng,
        locationIssue: store.locationIssue
      };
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
      submitButton.disabled = false;
      return;
    }
    $("store-form").hidden = true;
    searchStores();
    if (location.manualFallbackMessage) showLocation(location.manualFallbackMessage, true);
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

  function csvCell(value) {
    return `"${String(value ?? "").replace(/"/g, '""')}"`;
  }

  function downloadCsv(filename, rows) {
    const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 0);
  }

  function getStoreDatabase() {
    const overrides = readStorage(STORAGE_KEYS.storeOverrides, {});
    const hiddenIds = new Set(readStorage(STORAGE_KEYS.hiddenStores, []));
    const customStores = readStorage(STORAGE_KEYS.customStores, []);
    const seededStores = NIDIN_STORES
      .filter((store) => !hiddenIds.has(store.id))
      .map((store) => ({ ...store, source: "nidin", ...(overrides[store.id] || {}) }));
    return [...seededStores, ...customStores];
  }

  function exportStores() {
    const headers = ["store_id", "name", "address", "url", "latitude", "longitude", "distance_km", "minimum_order", "delivery_notes", "location_issue"];
    const rows = [headers, ...getStoreDatabase().map((store) => [
      store.id,
      store.name,
      store.address || "",
      store.url || "",
      store.lat,
      store.lng,
      store.nidinDistance ?? (store.lat != null && store.lng != null && Number.isFinite(Number(store.lat)) && Number.isFinite(Number(store.lng))
        ? distanceKm(center, { lat: Number(store.lat), lng: Number(store.lng) }).toFixed(1)
        : ""),
      store.minimum ?? "",
      store.delivery || "",
      store.locationIssue || ""
    ])];
    downloadCsv(`fengyuan-tea-stores-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    setCsvMessage(`已匯出 ${rows.length - 1} 家店。請保留 store_id 欄位，以便更新原有店家。`);
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;
    const input = text.replace(/^\uFEFF/, "");

    for (let index = 0; index < input.length; index += 1) {
      const character = input[index];
      if (quoted) {
        if (character === '"' && input[index + 1] === '"') {
          field += '"';
          index += 1;
        } else if (character === '"') {
          quoted = false;
        } else {
          field += character;
        }
      } else if (character === '"' && field === "") {
        quoted = true;
      } else if (character === ",") {
        row.push(field);
        field = "";
      } else if (character === "\n" || character === "\r") {
        row.push(field);
        if (row.some((cell) => cell.trim() !== "")) rows.push(row);
        row = [];
        field = "";
        if (character === "\r" && input[index + 1] === "\n") index += 1;
      } else {
        field += character;
      }
    }

    if (quoted) throw new Error("CSV 有未結束的雙引號，請確認檔案格式。");
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) rows.push(row);
    if (rows.length < 2) throw new Error("CSV 沒有店家資料列。");

    const headers = rows[0].map((header) => header.trim().toLowerCase());
    const required = ["name"];
    const missing = required.filter((header) => !headers.includes(header));
    if (missing.length) throw new Error(`CSV 缺少必要欄位：${missing.join(", ")}。`);

    return rows.slice(1).map((cells, rowIndex) => {
      const record = {};
      headers.forEach((header, index) => {
        record[header] = (cells[index] ?? "").trim();
      });
      const line = rowIndex + 2;
      if (!record.name) throw new Error(`第 ${line} 列缺少店家名稱。`);
      const hasLatitude = Boolean(record.latitude);
      const hasLongitude = Boolean(record.longitude);
      if (hasLatitude !== hasLongitude) {
        throw new Error(`第 ${line} 列的 latitude 與 longitude 必須同時填寫。`);
      }
      const lat = hasLatitude ? Number(record.latitude) : null;
      const lng = hasLongitude ? Number(record.longitude) : null;
      if (hasLatitude && (!Number.isFinite(lat) || Math.abs(lat) > 90)) {
        throw new Error(`第 ${line} 列的 latitude 無效。`);
      }
      if (hasLongitude && (!Number.isFinite(lng) || Math.abs(lng) > 180)) {
        throw new Error(`第 ${line} 列的 longitude 無效。`);
      }
      if (!record.address && !hasLatitude) {
        throw new Error(`第 ${line} 列請提供 address，或同時填寫 latitude 與 longitude。`);
      }
      const distanceValue = record.distance_km ?? "";
      const distance = distanceValue === "" ? null : Number(distanceValue);
      if (distance !== null && (!Number.isFinite(distance) || distance < 0)) {
        throw new Error(`第 ${line} 列的 distance_km 必須是零或正數。`);
      }
      const minimumValue = record.minimum_order ?? "";
      const minimum = minimumValue === "" ? "" : Number(minimumValue);
      if (minimum !== "" && (!Number.isFinite(minimum) || minimum < 0)) {
        throw new Error(`第 ${line} 列的 minimum_order 必須是零或正數。`);
      }
      if (record.url && !safeUrl(record.url)) {
        throw new Error(`第 ${line} 列的 url 必須是 http 或 https 網址。`);
      }
      return {
        id: record.store_id || "",
        name: record.name,
        address: record.address || "",
        url: record.url || "",
        lat,
        lng,
        line,
        nidinDistance: distance,
        minimum,
        delivery: record.delivery_notes || "",
        locationIssue: record.location_issue || ""
      };
    });
  }

  function saveImportedStoreDatabase(records) {
    const seededIds = new Set(NIDIN_STORES.map((store) => store.id));
    const seenIds = new Set();
    const overrides = {};
    const customStores = [];
    const importedSeededIds = new Set();

    records.forEach((record, index) => {
      let id = record.id;
      if (!id) id = `custom-${crypto.randomUUID?.() || `${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`}`;
      if (seenIds.has(id)) throw new Error(`店家 ID「${id}」重複，請檢查 CSV。`);
      seenIds.add(id);

      const data = {
        name: record.name,
        url: record.url,
        address: record.address,
        lat: record.lat,
        lng: record.lng,
        minimum: record.minimum,
        delivery: record.delivery,
        locationIssue: record.locationIssue || ""
      };
      if (seededIds.has(id)) {
        if (record.nidinDistance !== null) data.nidinDistance = record.nidinDistance;
        importedSeededIds.add(id);
        overrides[id] = data;
      } else {
        customStores.push({ id, ...data, source: "custom" });
      }
    });

    const hiddenStores = [...seededIds].filter((id) => !importedSeededIds.has(id));
    const updates = [
      [STORAGE_KEYS.storeOverrides, overrides],
      [STORAGE_KEYS.customStores, customStores],
      [STORAGE_KEYS.hiddenStores, hiddenStores]
    ];
    const previous = updates.map(([key]) => [key, localStorage.getItem(key)]);
    try {
      updates.forEach(([key, value]) => localStorage.setItem(key, JSON.stringify(value)));
    } catch (error) {
      updates.forEach(([key]) => localStorage.removeItem(key));
      previous.forEach(([key, value]) => {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      });
      throw new Error("瀏覽器儲存空間不足，名單未匯入。");
    }
  }

  function setCsvMessage(message, isError = false) {
    const element = $("csv-message");
    element.textContent = message;
    element.classList.toggle("status-error", isError);
  }

  async function importStores(file) {
    if (!file) return;
    setCsvMessage("正在讀取 CSV…");
    try {
      const records = parseCsv(await file.text());
      let geocodedCount = 0;
      let failedGeocodeCount = 0;
      let reviewGeocodeCount = 0;
      for (let index = 0; index < records.length; index += 1) {
        const record = records[index];
        if (!record.address) continue;
        if (geocodedCount + failedGeocodeCount > 0) await new Promise((resolve) => window.setTimeout(resolve, 1100));
        setCsvMessage(`正在定位第 ${index + 1} / ${records.length} 家地址…`);
        try {
          const location = await geocodeStoreAddress(record.address);
          record.lat = location.lat;
          record.lng = location.lng;
          record.locationIssue = location.exact
            ? ""
            : `第 ${record.line} 列地址僅定位到${location.approximate ? "相近位置" : "道路位置"}，請確認地圖標記或手動選點。`;
          geocodedCount += 1;
          if (!location.exact) reviewGeocodeCount += 1;
        } catch (error) {
          record.locationIssue = `第 ${record.line} 列地址定位失敗：${error.message}`;
          failedGeocodeCount += 1;
        }
      }
      saveImportedStoreDatabase(records);
      searchStores();
      const geocodeNote = geocodedCount ? `，已定位 ${geocodedCount} 個地址` : "";
      const reviewNote = reviewGeocodeCount ? `；${reviewGeocodeCount} 家位置待確認，請查看管理清單中的提示` : "";
      const failureNote = failedGeocodeCount
        ? `；${failedGeocodeCount} 家地址未定位，但資料已保存並置頂於管理清單；補上座標後才會出現在附近店家與轉盤`
        : "";
      setCsvMessage(`匯入完成：已更新 ${records.length} 家店${geocodeNote}${reviewNote}${failureNote}。未列在 CSV 的店家已從目前名單移除。`);
    } catch (error) {
      console.error("Could not import store CSV", error);
      setCsvMessage(error.message || "CSV 匯入失敗，請檢查檔案格式。", true);
    } finally {
      $("store-csv-file").value = "";
    }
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
    $("store-sort").addEventListener("change", renderStores);
    $("admin-toggle").addEventListener("click", () => {
      $("admin-panel").hidden = !$("admin-panel").hidden;
      if (!$("admin-panel").hidden) $("admin-panel").scrollIntoView({ behavior: "smooth" });
    });
    $("close-admin").addEventListener("click", () => { $("admin-panel").hidden = true; });
    $("add-store").addEventListener("click", () => openForm(null));
    $("export-stores").addEventListener("click", exportStores);
    $("import-stores").addEventListener("click", () => $("store-csv-file").click());
    $("store-csv-file").addEventListener("change", (event) => importStores(event.target.files[0]));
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
    $("geocode-address").addEventListener("click", locateAddress);
    $("field-address").addEventListener("input", () => {
      manualCoordinates = false;
      geocodedAddress = "";
      geocodedExact = false;
    });
    ["field-lat", "field-lng"].forEach((fieldId) => {
      $(fieldId).addEventListener("focus", enableMapPicker);
      $(fieldId).addEventListener("input", () => {
        manualCoordinates = true;
        geocodedAddress = "";
        geocodedExact = false;
      });
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && editorMapPick) {
        editorMapPick = false;
        map.getContainer().classList.remove("map-picking");
      }
    });

    const savedCenter = readStorage(STORAGE_KEYS.center, null);
    center = savedCenter && Number.isFinite(savedCenter.lat) && Number.isFinite(savedCenter.lng)
      ? { ...savedCenter, exact: false, useNidinDistances: false }
      : { ...FALLBACK_CENTER, exact: true, useNidinDistances: true };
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
