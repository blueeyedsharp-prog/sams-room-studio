// Main entry point for Sam's Room Studio: 1:1 LiDAR shell, interactive 3D
// LED strip drawing & handle dragging, furniture drag/drop, walk mode & UI.
import * as T from "./three.js";
import { surfaces, daylight } from "./surfaces.js";
import { optics } from "./optics.js";
import {
  CATALOG,
  buildScannedRoomShell,
  buildRoomShell,
  buildItemMesh,
  getItemVerticalBounds,
  getSpawnTransform,
} from "./catalog.js?v=20261216g";
import {
  createLightingEngine,
  MAX_SEGMENTS,
  pathLength,
  stripLedCount,
} from "./lighting.js";
import {
  createEffectsEngine,
  KELVIN_PRESETS,
  PALETTES,
} from "./effects.js";

const { OrbitControls } = T;
const FT_PER_M = 3.280839895;
const STORAGE_KEY = "sams-room-studio-config-v1";
const CUSTOM_CATALOG_KEY = "sams-room-studio-custom-catalog-v1";

const DISCOVER_AESTHETICS = [
  ["all", "All Vibes"],
  ["cyberpunk", "Cyberpunk"],
  ["cozy", "Cozy Wood"],
  ["gaming", "Dark Gaming"],
  ["lofi", "Plant Lo-Fi"],
  ["minimal", "Minimal Tech"],
  ["industrial", "Industrial"],
];

const DISCOVER_CATEGORIES = [
  "All",
  "Shelves",
  "Curtains",
  "Lighting",
  "Wall Art",
  "Rugs",
  "Furniture",
  "Plants",
];

const PRESET_TO_AESTHETIC = {
  cyberpunk: "cyberpunk",
  "cozy-wood": "cozy",
  "dark-gaming": "gaming",
  "lofi-plants": "lofi",
};

const POLYHAVEN_CATEGORIES = [
  ["all", "All Room 3D"],
  ["furniture", "Furniture"],
  ["seating", "Seating"],
  ["table", "Tables"],
  ["lighting", "Lighting"],
  ["decorative", "Decor"],
  ["plants", "Plants"],
  ["electronics", "Tech"],
  ["props", "Props"],
];

const POLYHAVEN_ALLOWED = new Set([
  "furniture",
  "seating",
  "table",
  "lighting",
  "decorative",
  "decor",
  "plants",
  "electronics",
  "props",
  "appliances",
  "containers",
  "office",
]);

const SCULPTED_3D_TYPES = new Set([
  "bed",
  "desk",
  "chair",
  "nightstand",
  "dresser",
  "turntable_stand",
  "display_shelf",
  "desk_lamp",
  "portable_ac",
  "air_purifier",
  "backpack",
  "collector_cabinet",
  "tcg_frame",
  "f1_shelf",
  "round_coffee_table",
  "layered_curtains",
  "lounge_sofa",
  "synth_rack",
  "arcade_cab",
  "katana_rack",
  "bonsai_stand",
  "custom_glb",
]);

function catalogIcon(type, category) {
  const byType = {
    bed: "🛏️",
    desk: "🖥️",
    chair: "🪑",
    lounge_sofa: "🛋️",
    accent_chair: "🪑",
    beanbag: "🛋️",
    round_coffee_table: "☕",
    side_table: "🪵",
    nightstand: "🗄️",
    dresser: "🗄️",
    collector_cabinet: "🏆",
    display_shelf: "✨",
    bookshelf: "📚",
    cube_shelf: "📦",
    wall_shelf_unit: "📚",
    floating_shelf: "📏",
    f1_shelf: "🏎️",
    tcg_frame: "🃏",
    katana_rack: "⚔️",
    synth_rack: "🎹",
    turntable_stand: "💿",
    arcade_cab: "🕹️",
    mini_fridge: "🧊",
    curtains: "🪟",
    layered_curtains: "🪟",
    displate: "🎨",
    poster: "🖼️",
    album_grid: "🎵",
    neon_sign: "⚡",
    hex_panels: "🔷",
    wood_slats: "🪵",
    pegboard: "🔧",
    mirror: "🪞",
    standing_mirror: "🪞",
    soundbar_tv: "📺",
    floor_lamp: "💡",
    desk_lamp: "💡",
    sunset_lamp: "🌅",
    lava_lamp: "🧪",
    desk_led_clock: "⏰",
    rug: "🧶",
    bonsai_stand: "🪴",
    tall_plant: "🪴",
    small_plant: "🌱",
    plant_stand: "🌿",
    hanging_vines: "🌿",
    wall_planter: "🌿",
    guitar_stand: "🎸",
    custom_glb: "🧊",
  };
  if (byType[type]) return byType[type];
  if (category === "Wall Decor") return "🖼️";
  if (category === "Lighting & Tech") return "💡";
  if (category === "Floor & Plants") return "🪴";
  return "🪑";
}

function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function loadCustomCatalog() {
  try {
    const raw = localStorage.getItem(CUSTOM_CATALOG_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomCatalog(list) {
  try {
    localStorage.setItem(CUSTOM_CATALOG_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

const $ = (sel) => document.querySelector(sel);

const state = {
  config: null,
  scan: null,
  presets: {},
  discoverItems: [],
  customCatalog: loadCustomCatalog(),
  discoverMode: "curated",
  discoverQuery: "",
  discoverAesthetic: "all",
  discoverCategory: "All",
  polyhavenModels: null,
  polyhavenLoading: false,
  polyhavenError: "",
  polyhavenQuery: "",
  polyhavenCategory: "all",
  polyhavenLimit: 24,
  decorQuery: "",
  decorCategory: "All",
  activePreset: "current",
  isLocalServer: false,
  selectedItemId: null,
  selectedStripId: null,
  deletedStack: [],
  dirty: false,
  walkMode: false,
  showHandles: true,
  drawMode: false,
  drawPoints: [],
  placeDef: null,
  placeRot: 0,
  uploadTarget: "poster",
  cinema: true,
  activeView: "doorway",
};

const WALL_SNAP_TYPES = new Set(
  CATALOG.filter((c) => c.wallMounted).map((c) => c.type),
);

function toUnit(meters) {
  return state.config?.room?.units === "ft"
    ? Number((meters * FT_PER_M).toFixed(2))
    : Number(meters.toFixed(2));
}

function fromUnit(val) {
  const num = Number(val) || 0;
  return state.config?.room?.units === "ft" ? num / FT_PER_M : num;
}

function unitSuffix() {
  return state.config?.room?.units === "ft" ? "ft" : "m";
}

function setSaveStatus(dirty, text) {
  state.dirty = dirty;
  const pill = $("#save-status");
  if (!pill) return;
  pill.classList.toggle("dirty", dirty);
  pill.textContent = text || (dirty ? "Unsaved changes" : "Saved");
}

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

function buildClientWledExport(config) {
  const stripPaths = [];
  const wledStrips = [];
  let totalLeds = 0;
  let totalPeak = 0;
  let totalTypical = 0;

  for (const strip of config.strips || []) {
    const points = strip.path || [];
    const lenM = pathLength(points);
    const density = Number(strip.density) || 60;
    const leds = stripLedCount(strip);
    const enabled = strip.enabled !== false;
    const peak = Number((leds * 0.055).toFixed(2));
    const typ = Number((leds * 0.025).toFixed(2));

    stripPaths.push({
      id: strip.id || "strip",
      name: strip.name || "Strip",
      n: leds,
      path: points,
    });
    wledStrips.push({
      id: strip.id,
      name: strip.name,
      enabled,
      lengthMeters: Number(lenM.toFixed(3)),
      lengthFeet: Number((lenM * FT_PER_M).toFixed(2)),
      densityPerMeter: density,
      ledCount: leds,
      voltage: 5,
      estimatedPeakAmps5V: peak,
      estimatedTypicalAmps5V: typ,
      color: strip.color || "#ffffff",
      diffuser: strip.diffuser !== false,
    });
    if (enabled) {
      totalLeds += leds;
      totalPeak += peak;
      totalTypical += typ;
    }
  }

  return {
    room: config.room || {},
    stripPaths,
    wledSummary: {
      activeLeds: totalLeds,
      recommendedPsuVoltage: 5,
      estimatedPeakAmps: Number(totalPeak.toFixed(2)),
      estimatedTypicalAmps: Number(totalTypical.toFixed(2)),
      recommendedMaxBrightnessCurrentLimitMa: Math.round(totalTypical * 1000),
      strips: wledStrips,
    },
  };
}

function bytesToBase64Url(bytes) {
  let bin = "";
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(str) {
  const b64 = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function encodeConfigForUrl(config) {
  const clean = structuredClone(config);
  let strippedLocalAssets = false;
  for (const item of clean.items || []) {
    if (item.modelUrl && item.modelUrl.startsWith("blob:")) {
      delete item.modelUrl;
      strippedLocalAssets = true;
    }
    if (item.imageUrl && item.imageUrl.startsWith("data:") && item.imageUrl.length > 4096) {
      delete item.imageUrl;
      strippedLocalAssets = true;
    }
  }
  const rawBytes = new TextEncoder().encode(JSON.stringify(clean));
  if (typeof CompressionStream !== "undefined") {
    try {
      const cs = new CompressionStream("deflate-raw");
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
      return { hash: "layout=z." + bytesToBase64Url(compressed), strippedLocalAssets };
    } catch {
      // Fallback to raw base64url
    }
  }
  return { hash: "layout=j." + bytesToBase64Url(rawBytes), strippedLocalAssets };
}

async function decodeConfigFromHash(hashStr) {
  if (!hashStr || !hashStr.startsWith("#layout=")) return null;
  const payload = hashStr.slice("#layout=".length);
  try {
    let jsonStr;
    if (payload.startsWith("z.") && typeof DecompressionStream !== "undefined") {
      const bytes = base64UrlToBytes(payload.slice(2));
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      writer.write(bytes);
      writer.close();
      const decompressed = new Uint8Array(await new Response(ds.readable).arrayBuffer());
      jsonStr = new TextDecoder().decode(decompressed);
    } else if (payload.startsWith("j.")) {
      jsonStr = new TextDecoder().decode(base64UrlToBytes(payload.slice(2)));
    } else {
      return null;
    }
    const parsed = JSON.parse(jsonStr);
    if (parsed && parsed.room && Array.isArray(parsed.items) && Array.isArray(parsed.strips)) {
      return parsed;
    }
  } catch (err) {
    console.warn("Invalid shared layout hash:", err);
  }
  return null;
}

async function loadInitialConfig(presets) {
  const shared = await decodeConfigFromHash(window.location.hash);
  if (shared) {
    try {
      const probe = await fetch("./api/config", { method: "HEAD" });
      state.isLocalServer = probe.ok;
    } catch {
      state.isLocalServer = false;
    }
    return { config: shared, modeLabel: "Shared layout", presetKey: "current" };
  }

  const queryPreset = new URLSearchParams(window.location.search).get("preset");
  if (queryPreset && presets && presets[queryPreset]?.config) {
    try {
      const probe = await fetch("./api/config", { method: "HEAD" });
      state.isLocalServer = probe.ok;
    } catch {
      state.isLocalServer = false;
    }
    return {
      config: structuredClone(presets[queryPreset].config),
      modeLabel: `Preset: ${presets[queryPreset].name}`,
      presetKey: queryPreset,
    };
  }
  if (queryPreset === "current") {
    const staticResp = await fetch("./room-config.json");
    return { config: await staticResp.json(), modeLabel: "Current Room", presetKey: "current" };
  }

  try {
    const apiResp = await fetch("./api/config");
    const ctype = apiResp.headers.get("Content-Type") || "";
    if (apiResp.ok && ctype.includes("application/json")) {
      state.isLocalServer = true;
      return { config: await apiResp.json(), modeLabel: "Saved", presetKey: "current" };
    }
  } catch {
    // Static host without /api/config
  }

  state.isLocalServer = false;
  try {
    const cached = localStorage.getItem(STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.room && Array.isArray(parsed.items)) {
        return { config: parsed, modeLabel: "Sandbox (browser saved)", presetKey: "current" };
      }
    }
  } catch {
    // Ignore malformed localStorage
  }

  const staticResp = await fetch("./room-config.json");
  return { config: await staticResp.json(), modeLabel: "Sandbox mode", presetKey: "current" };
}

async function init() {
  const viewport = $("#viewport");
  const [scanResp, presetsResp, discoverResp] = await Promise.all([
    fetch("./room-scan.json"),
    fetch("./presets.json?v=20261216g"),
    fetch("./discover-catalog.json?v=20261216g").catch(() => ({ ok: false })),
  ]);
  state.scan = scanResp.ok ? await scanResp.json() : null;
  state.presets = presetsResp.ok ? await presetsResp.json() : {};
  const rawDiscover = discoverResp.ok ? await discoverResp.json().catch(() => []) : [];
  state.discoverItems = Array.isArray(rawDiscover) ? rawDiscover : [];

  const { config, modeLabel, presetKey } = await loadInitialConfig(state.presets);
  state.config = config;
  state.activePreset = presetKey;
  state.selectedItemId = state.config.items[0]?.id ?? null;
  state.selectedStripId = state.config.strips[0]?.id ?? null;

  const presetSel = $("#preset-select");
  if (presetSel) presetSel.value = state.activePreset;

  setSaveStatus(false, modeLabel);
  if (!state.isLocalServer) {
    $("#reset-btn").textContent = "Reset";
    $("#reset-btn").title = "Reset sandbox to Sam's default room";
  }

  const surface = await surfaces();

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(62, 1, 0.03, 60);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: false,
  });
  renderer.setClearColor(0x0c0e15);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  viewport.append(renderer.domElement);

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;
  orbit.maxDistance = 16;
  orbit.minDistance = 0.4;

  const lightingEngine = createLightingEngine();
  const effectsEngine = createEffectsEngine();

  const day = daylight(scene);
  const hemiLight = new T.HemisphereLight(0xf6f3ff, 0x7c7065, 0.35);
  scene.add(hemiLight);

  const overheadLight = new T.PointLight(0xfff1dc, 0, 12, 1.4);
  overheadLight.castShadow = true;
  overheadLight.shadow.mapSize.set(1024, 1024);
  overheadLight.shadow.bias = -0.002;
  overheadLight.shadow.normalBias = 0.02;
  scene.add(overheadLight);

  const roomGroup = new T.Group();
  const itemsGroup = new T.Group();
  const stripsGroup = new T.Group();
  const handlesGroup = new T.Group();
  const drawGroup = new T.Group();
  scene.add(roomGroup, itemsGroup, stripsGroup, handlesGroup, drawGroup);

  const selMesh = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      color: 0x6aa4ff,
      wireframe: true,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    }),
  );
  selMesh.visible = false;
  selMesh.renderOrder = 999;
  scene.add(selMesh);

  const placeGhost = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshBasicMaterial({
      color: 0x5ce1ff,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    }),
  );
  placeGhost.visible = false;
  placeGhost.renderOrder = 998;
  scene.add(placeGhost);

  // Preview marker + tube for + Draw Strip mode
  const previewDot = new T.Mesh(
    new T.SphereGeometry(0.036, 16, 12),
    new T.MeshBasicMaterial({ color: 0x5ce1ff, depthTest: false }),
  );
  previewDot.visible = false;
  previewDot.renderOrder = 1000;
  drawGroup.add(previewDot);

  let previewTube = null;
  let ceilingMesh = null;
  let bulbMat = null;
  let snapTriangles = [];
  let snapLines = [];
  let itemEntries = new Map();
  let handleEntries = []; // { stripId, kind: "wp"|"mid", wpIdx, mesh, pos }
  let lampLights = [];
  let frameBytes = new Uint8Array(0);
  let walkObstacles = [];

  const renderOptics = optics(renderer, scene, camera);

  function resize() {
    const w = viewport.clientWidth;
    const h = viewport.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, state.cinema ? 2 : 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(viewport);
  resize();

  function updateOverheadAndLamps() {
    const { room, lighting } = state.config;
    const tod = Number(lighting.timeOfDay) ?? 0.08;
    day.update(tod);
    hemiLight.intensity = 0.14 + tod * 0.65;

    const ceilH = state.scan?.meta?.ceilingHeight || room.height || 2.43;
    overheadLight.position.set(-0.05, ceilH - 0.16, 0.25);
    overheadLight.intensity = lighting.overheadOn
      ? (Number(lighting.overheadIntensity) || 0.55) * 4.2
      : 0;
    if (bulbMat) {
      bulbMat.emissiveIntensity = lighting.overheadOn ? 1.8 : 0.12;
    }

    const lampPower = lighting.lampOn
      ? (Number(lighting.lampIntensity) || 0.9) * 1.4
      : 0;
    for (const pt of lampLights) {
      pt.intensity = lampPower * (pt.userData?.lampScale ?? 1);
    }
    renderer.shadowMap.needsUpdate = true;
  }

  let undoBarTimer = null;

  function showUndoBar(label) {
    const bar = $("#undo-bar");
    const lbl = $("#undo-bar-label");
    if (!bar || !lbl) return;
    lbl.textContent = `Removed "${label}"`;
    bar.classList.remove("hidden");
    if (undoBarTimer) clearTimeout(undoBarTimer);
    undoBarTimer = setTimeout(() => bar.classList.add("hidden"), 6500);
  }

  function deleteItemById(id) {
    if (!id) return;
    const target = state.config.items.find((i) => i.id === id);
    if (!target) return;
    state.deletedStack.push(structuredClone(target));
    if (state.deletedStack.length > 20) state.deletedStack.shift();
    state.config.items = state.config.items.filter((i) => i.id !== id);
    if (state.selectedItemId === id) {
      state.selectedItemId = null;
    }
    setSaveStatus(true);
    rebuildItems();
    renderDecorPanel();
    showUndoBar(target.label || target.type);
  }

  function undoLastDelete() {
    if (!state.deletedStack.length) return;
    const restored = state.deletedStack.pop();
    state.config.items.push(restored);
    state.selectedItemId = restored.id;
    $("#undo-bar")?.classList.add("hidden");
    setSaveStatus(true);
    rebuildItems();
    renderDecorPanel();
  }

  function rotateSelected90() {
    const sel = state.config.items.find((i) => i.id === state.selectedItemId);
    if (!sel) return;
    let next = ((sel.rot || 0) + 90) % 360;
    if (next > 180) next -= 360;
    sel.rot = next;
    setSaveStatus(true);
    rebuildItems();
    renderDecorPanel();
  }

  function duplicateSelectedItem() {
    const sel = state.config.items.find((i) => i.id === state.selectedItemId);
    if (!sel) return;
    const copy = {
      ...structuredClone(sel),
      id: makeId(sel.type),
      label: `${sel.label} Copy`,
      x: Number((sel.x + 0.3).toFixed(2)),
      z: Number((sel.z + 0.3).toFixed(2)),
    };
    state.config.items.push(copy);
    state.selectedItemId = copy.id;
    setSaveStatus(true);
    rebuildItems();
    renderDecorPanel();
  }

  function updateSelectionBox() {
    const entry = itemEntries.get(state.selectedItemId);
    const selBar = $("#sel-bar");
    const selLabel = $("#sel-bar-label");
    if (!entry || state.drawMode || state.placeDef) {
      selMesh.visible = false;
      selBar?.classList.add("hidden");
      return;
    }
    const { item } = entry;
    const [yMin, yMax] = getItemVerticalBounds(item.type, item.h);
    const cy = (yMin + yMax) / 2;
    selMesh.visible = true;
    selMesh.scale.set(item.w + 0.03, item.h + 0.03, item.d + 0.03);
    selMesh.position.set(item.x, item.y + cy, item.z);
    selMesh.rotation.y = ((Number(item.rot) || 0) * Math.PI) / 180;
    if (selBar && selLabel) {
      selLabel.textContent = item.label || item.type;
      selBar.classList.remove("hidden");
      $("#undo-bar")?.classList.add("hidden");
    }
  }

  function rebuildRoom() {
    while (roomGroup.children.length) {
      const c = roomGroup.children[0];
      roomGroup.remove(c);
      c.traverse((obj) => obj.geometry?.dispose());
    }
    const useScan = state.scan && state.config.room.mode !== "box";
    if (useScan) {
      lightingEngine.setRoomBounds(
        state.scan.meta.bounds.min,
        state.scan.meta.bounds.max,
      );
      const built = buildScannedRoomShell(
        state.scan,
        state.config,
        surface,
        day,
        lightingEngine.patchMaterial,
      );
      ceilingMesh = built.ceiling;
      bulbMat = built.bulbMat;
      snapTriangles = built.snapTriangles;
      snapLines = built.snapLines;
      roomGroup.add(built.group);
    } else {
      const { room } = state.config;
      const w = Number(room.width) || 3.41,
        h = Number(room.height) || 2.43,
        d = Number(room.depth) || 3.26;
      lightingEngine.setRoomBounds([-w / 2, 0, -d / 2], [w / 2, h, d / 2]);
      const built = buildRoomShell(
        state.config,
        surface,
        day,
        lightingEngine.patchMaterial,
      );
      ceilingMesh = built.ceiling;
      bulbMat = built.bulbMat;
      snapTriangles = built.snapTriangles;
      snapLines = built.snapLines;
      roomGroup.add(built.group);
    }
    updateCeilingVisibility();
    updateOverheadAndLamps();
  }

  function rebuildWalkObstacles() {
    walkObstacles = [];
    if (state.scan && state.config.room.mode !== "box") {
      walkObstacles.push({ kind: "scanBounds" });
    } else {
      const { room } = state.config;
      walkObstacles.push({
        kind: "bounds",
        hw: (room.width || 3.41) / 2 - 0.22,
        hd: (room.depth || 3.26) / 2 - 0.22,
      });
    }
    for (const item of state.config.items) {
      if (item.type === "rug" || item.y > 1.2) continue;
      const rad = ((Number(item.rot) || 0) * Math.PI) / 180;
      const c = Math.abs(Math.cos(rad));
      const s = Math.abs(Math.sin(rad));
      const ex = (item.w * c + item.d * s) / 2;
      const ez = (item.w * s + item.d * c) / 2;
      walkObstacles.push({
        kind: "box",
        minX: item.x - ex,
        maxX: item.x + ex,
        minZ: item.z - ez,
        maxZ: item.z + ez,
      });
    }
  }

  function rebuildItems() {
    while (itemsGroup.children.length) {
      const c = itemsGroup.children[0];
      itemsGroup.remove(c);
      c.traverse((obj) => obj.geometry?.dispose());
    }
    itemEntries.clear();
    lampLights = [];

    for (const item of state.config.items) {
      const { group, lamps } = buildItemMesh(
        item,
        surface,
        lightingEngine.patchMaterial,
        (loadedGroup) => {
          const b = loadedGroup.userData.loadedBounds;
          if (b && item.type === "custom_glb") {
            item.w = b.w;
            item.d = b.d;
            if (state.selectedItemId === item.id) updateSelectionBox();
            rebuildWalkObstacles();
          }
          renderer.shadowMap.needsUpdate = true;
        },
      );
      itemsGroup.add(group);
      itemEntries.set(item.id, { item, group });
      lampLights.push(...lamps);
    }
    rebuildWalkObstacles();
    updateSelectionBox();
    updateOverheadAndLamps();
  }

  function rebuildStripHandles() {
    while (handlesGroup.children.length) {
      const c = handlesGroup.children[0];
      handlesGroup.remove(c);
      c.geometry?.dispose();
      c.material?.dispose();
    }
    handleEntries = [];
    if (!state.showHandles || state.walkMode) return;

    const wpGeom = new T.SphereGeometry(0.04, 16, 12);
    const midGeom = new T.SphereGeometry(0.032, 14, 10);

    for (const strip of state.config.strips) {
      if (!Array.isArray(strip.path) || strip.path.length < 2) continue;
      const isSelected = strip.id === state.selectedStripId;
      const wpColor = isSelected ? 0x5ce1ff : 0xffb26b;
      const midColor = isSelected ? 0xffd166 : 0xc68b59;

      strip.path.forEach((pt, idx) => {
        const mat = new T.MeshBasicMaterial({
          color: wpColor,
          transparent: true,
          opacity: isSelected ? 0.96 : 0.72,
          depthTest: false,
        });
        const mesh = new T.Mesh(wpGeom, mat);
        mesh.position.set(pt[0], pt[1], pt[2]);
        mesh.renderOrder = 995;
        handlesGroup.add(mesh);
        handleEntries.push({
          stripId: strip.id,
          kind: "wp",
          wpIdx: idx,
          mesh,
        });
      });

      // Midpoint "Move Whole Strip" handle
      const avg = strip.path
        .reduce(
          (acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]],
          [0, 0, 0],
        )
        .map((v) => v / strip.path.length);
      const midMat = new T.MeshBasicMaterial({
        color: midColor,
        transparent: true,
        opacity: isSelected ? 0.92 : 0.6,
        depthTest: false,
      });
      const midMesh = new T.Mesh(midGeom, midMat);
      midMesh.position.set(avg[0], avg[1], avg[2]);
      midMesh.renderOrder = 994;
      handlesGroup.add(midMesh);
      handleEntries.push({
        stripId: strip.id,
        kind: "mid",
        wpIdx: -1,
        mesh: midMesh,
      });
    }
  }

  function syncHandlePositionsForStrip(strip) {
    const myHandles = handleEntries.filter((h) => h.stripId === strip.id);
    for (const h of myHandles) {
      if (h.kind === "wp" && strip.path[h.wpIdx]) {
        const p = strip.path[h.wpIdx];
        h.mesh.position.set(p[0], p[1], p[2]);
      } else if (h.kind === "mid") {
        const avg = strip.path
          .reduce(
            (acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]],
            [0, 0, 0],
          )
          .map((v) => v / strip.path.length);
        h.mesh.position.set(avg[0], avg[1], avg[2]);
      }
    }
  }

  function rebuildStrips() {
    const info = lightingEngine.rebuildStrips(stripsGroup, state.config.strips);
    frameBytes = new Uint8Array(info.totalLeds * 3);
    updateHudStats(info);
    rebuildStripHandles();
  }

  function updateHudStats(info) {
    const strips = state.config.strips;
    const activeStrips = strips.filter((s) => s.enabled !== false);
    const totalLeds = info ? info.totalLeds : lightingEngine.getTotalLeds();
    const activeLeds = activeStrips.reduce((sum, s) => sum + stripLedCount(s), 0);
    const typAmps = (activeLeds * 0.025).toFixed(1);
    const peakAmps = (activeLeds * 0.055).toFixed(1);
    const segs = info ? info.segmentCount : lightingEngine.getSegmentCount();
    const hud = $("#hud-strip-stats");
    if (hud) {
      hud.textContent = `${activeStrips.length}/${strips.length} active strips • ${activeLeds} LEDs (${totalLeds} total) • ~${typAmps}A typ / ${peakAmps}A peak @5V • ${segs}/${MAX_SEGMENTS} segments`;
    }
  }

  function updateCeilingVisibility() {
    if (!ceilingMesh) return;
    const h = state.scan?.meta?.ceilingHeight || state.config.room.height || 2.43;
    ceilingMesh.visible = !state.walkMode ? camera.position.y < h - 0.05 : true;
  }

  function setView(viewName) {
    state.activeView = viewName;
    if (state.walkMode) toggleWalk(false);
    const presets = {
      doorway: {
        pos: [-1.42, 1.56, -1.08],
        target: [0.35, 0.92, 0.72],
      },
      desk: {
        pos: [0.45, 1.32, 0.28],
        target: [-1.35, 0.88, 0.45],
      },
      bed: {
        pos: [-1.15, 1.36, -0.35],
        target: [1.05, 0.56, 0.95],
      },
      closet: {
        pos: [0.22, 1.32, 0.72],
        target: [0.25, 1.05, -1.75],
      },
      plan: {
        pos: [-0.05, 6.2, 0.15],
        target: [-0.05, 0, 0.1],
      },
    };
    const p = presets[viewName] || presets.doorway;
    camera.position.set(...p.pos);
    orbit.target.set(...p.target);
    orbit.update();
    updateCeilingVisibility();
    for (const btn of document.querySelectorAll("#camera-presets button")) {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    }
  }

  // ---------------- 3D Ray Helpers (Room Snap, Strip Handles, Item OBB) ----------------
  const _origin = new T.Vector3();
  const _dir = new T.Vector3();
  const _e1 = new T.Vector3();
  const _e2 = new T.Vector3();
  const _h = new T.Vector3();
  const _s = new T.Vector3();
  const _q = new T.Vector3();
  const _invOrigin = new T.Vector3();
  const _invDir = new T.Vector3();

  function getPointerRay(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    _origin.copy(camera.position);
    _dir.set(nx, ny, 0.5).unproject(camera).sub(_origin).normalize();
    return { origin: _origin, dir: _dir };
  }

  function intersectTriangle(origin, dir, a, b, c) {
    _e1.subVectors(b, a);
    _e2.subVectors(c, a);
    _h.crossVectors(dir, _e2);
    const det = _e1.dot(_h);
    if (Math.abs(det) < 1e-6) return null;
    const invDet = 1 / det;
    _s.subVectors(origin, a);
    const u = invDet * _s.dot(_h);
    if (u < 0 || u > 1) return null;
    _q.crossVectors(_s, _e1);
    const v = invDet * dir.dot(_q);
    if (v < 0 || u + v > 1) return null;
    const t = invDet * _e2.dot(_q);
    return t > 0.05 ? t : null;
  }

  function snapRayToRoom(origin, dir, anchorPoint = null) {
    let bestT = Infinity;
    let bestTri = null;

    for (const tri of snapTriangles) {
      if (tri.kind === "ceiling" && ceilingMesh && !ceilingMesh.visible) continue;
      // Only snap to interior faces facing toward the camera ray
      if (dir.dot(tri.normal) >= -0.04) continue;
      const t = intersectTriangle(origin, dir, tri.a, tri.b, tri.c);
      if (t !== null && t < bestT) {
        bestT = t;
        bestTri = tri;
      }
    }
    if (!bestTri) return null;

    const pt = origin.clone().addScaledVector(dir, bestT);
    // Offset slightly inward from wall/ceiling/floor surface
    pt.addScaledVector(bestTri.normal, 0.025);

    const H = state.scan?.meta?.ceilingHeight || state.config.room.height || 2.43;

    // Magnetic corner snap in XZ
    for (const [cx, cz] of snapLines) {
      if (Math.hypot(pt.x - cx, pt.z - cz) < 0.11) {
        pt.x = cx;
        pt.z = cz;
        break;
      }
    }

    // Ceiling & floor edge snap
    if (Math.abs(pt.y - (H - 0.04)) < 0.1) pt.y = H - 0.04;
    else if (Math.abs(pt.y - 0.06) < 0.09) pt.y = 0.06;

    // Level / plumb alignment with reference anchor point
    if (anchorPoint) {
      if (Math.abs(pt.y - anchorPoint[1]) < 0.075) pt.y = anchorPoint[1];
      if (Math.abs(pt.x - anchorPoint[0]) < 0.06) pt.x = anchorPoint[0];
      if (Math.abs(pt.z - anchorPoint[2]) < 0.06) pt.z = anchorPoint[2];
    }

    return [
      Number(pt.x.toFixed(3)),
      Number(Math.max(0.02, Math.min(H - 0.02, pt.y)).toFixed(3)),
      Number(pt.z.toFixed(3)),
    ];
  }

  function pickHandleAt(clientX, clientY) {
    if (!state.showHandles || state.walkMode || !handleEntries.length) return null;
    const { origin, dir } = getPointerRay(clientX, clientY);
    let best = null;
    let bestT = Infinity;
    for (const h of handleEntries) {
      const center = h.mesh.position;
      const oc = _s.subVectors(origin, center);
      const b = oc.dot(dir);
      const r = h.kind === "wp" ? 0.075 : 0.065;
      const c = oc.dot(oc) - r * r;
      const disc = b * b - c;
      if (disc < 0) continue;
      const t = -b - Math.sqrt(disc);
      if (t > 0.05 && t < bestT) {
        bestT = t;
        best = h;
      }
    }
    return best;
  }

  function intersectRayBox(ox, oy, oz, dx, dy, dz, minX, minY, minZ, maxX, maxY, maxZ) {
    let tmin = 0.05;
    let tmax = 100;
    const axes = [
      [ox, dx, minX, maxX],
      [oy, dy, minY, maxY],
      [oz, dz, minZ, maxZ],
    ];
    for (const [o, d, mn, mx] of axes) {
      if (Math.abs(d) < 1e-7) {
        if (o < mn || o > mx) return null;
      } else {
        let t1 = (mn - o) / d;
        let t2 = (mx - o) / d;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }

  function pickItemAt(clientX, clientY) {
    const { origin, dir } = getPointerRay(clientX, clientY);
    let bestId = null;
    let bestT = Infinity;

    for (const item of state.config.items) {
      const rad = -((Number(item.rot) || 0) * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const rx = origin.x - item.x;
      const ry = origin.y - item.y;
      const rz = origin.z - item.z;
      _invOrigin.set(rx * cos - rz * sin, ry, rx * sin + rz * cos);
      _invDir.set(
        dir.x * cos - dir.z * sin,
        dir.y,
        dir.x * sin + dir.z * cos,
      );
      const [yMin, yMax] = getItemVerticalBounds(item.type, item.h);
      const t = intersectRayBox(
        _invOrigin.x,
        _invOrigin.y,
        _invOrigin.z,
        _invDir.x,
        _invDir.y,
        _invDir.z,
        -item.w / 2,
        yMin,
        -item.d / 2,
        item.w / 2,
        yMax,
        item.d / 2,
      );
      if (t !== null && t < bestT) {
        bestT = t;
        bestId = item.id;
      }
    }
    return bestId;
  }

  function rayPlaneHit(clientX, clientY, planeNormal, planePoint) {
    const { origin, dir } = getPointerRay(clientX, clientY);
    const denom = dir.dot(planeNormal);
    if (Math.abs(denom) < 1e-5) return null;
    const t = planePoint.clone().sub(origin).dot(planeNormal) / denom;
    if (t < 0 || t > 40) return null;
    return origin.clone().addScaledVector(dir, t);
  }

  // ---------------- Interactive + Draw Strip Mode ----------------
  function updateDrawPreview(hoverPoint = null) {
    if (previewTube) {
      drawGroup.remove(previewTube);
      previewTube.geometry.dispose();
      previewTube.material.dispose();
      previewTube = null;
    }
    const pts = [...state.drawPoints];
    if (hoverPoint) pts.push(hoverPoint);

    if (pts.length >= 2) {
      const path = new T.CurvePath();
      for (let i = 1; i < pts.length; i++) {
        const a = new T.Vector3(...pts[i - 1]);
        const b = new T.Vector3(...pts[i]);
        if (a.distanceToSquared(b) > 1e-6) path.add(new T.LineCurve3(a, b));
      }
      if (path.curves.length > 0) {
        previewTube = new T.Mesh(
          new T.TubeGeometry(path, path.curves.length * 16, 0.012, 10, false),
          new T.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.9 }),
        );
        drawGroup.add(previewTube);
      }
    }
    const count = state.drawPoints.length;
    $("#draw-status").textContent =
      count === 0
        ? "Click any wall, ceiling, or floor to place start point"
        : count === 1
          ? "1 point placed — click again to place end point (double-click or Finish to create)"
          : `${count} points placed — click to wrap around corners, or Finish Strip`;
    $("#draw-finish-btn").disabled = count < 2;
  }

  function snapDecorToRoom(origin, dir, def, rotOverride = 0) {
    const H = state.scan?.meta?.ceilingHeight || state.config.room.height || 2.43;
    const isWall = !!def.wallMounted;
    let bestT = Infinity;
    let bestTri = null;

    for (const tri of snapTriangles) {
      if (isWall && tri.kind !== "wall") continue;
      if (!isWall && tri.kind !== "floor") continue;
      if (dir.dot(tri.normal) >= -0.04) continue;
      const t = intersectTriangle(origin, dir, tri.a, tri.b, tri.c);
      if (t !== null && t < bestT) {
        bestT = t;
        bestTri = tri;
      }
    }
    if (!bestTri) return null;

    const pt = origin.clone().addScaledVector(dir, bestT);
    const [yMin, yMax] = getItemVerticalBounds(def.type, def.h);
    const yMid = (yMin + yMax) / 2;

    if (isWall) {
      pt.addScaledVector(bestTri.normal, (def.d || 0.03) / 2 + 0.008);
      const rot = Math.round(
        (Math.atan2(bestTri.normal.x, bestTri.normal.z) * 180) / Math.PI,
      );
      const minCenterY = 0.08 + (def.h / 2 - yMid);
      const maxCenterY = H - 0.08 - (def.h / 2 + yMid);
      const y = Number(
        Math.max(0, Math.min(maxCenterY, Math.max(minCenterY, pt.y - yMid))).toFixed(3),
      );
      return {
        x: Number(pt.x.toFixed(3)),
        y,
        z: Number(pt.z.toFixed(3)),
        rot,
      };
    }

    return {
      x: Number(Math.max(-2.1, Math.min(1.75, pt.x)).toFixed(3)),
      y: Number((def.y ?? 0).toFixed(3)),
      z: Number(Math.max(-2.1, Math.min(1.9, pt.z)).toFixed(3)),
      rot: rotOverride,
    };
  }

  function startPlaceMode(def) {
    if (state.drawMode) setDrawMode(false);
    if (state.walkMode) toggleWalk(false);
    state.placeDef = def;
    state.placeRot = def.wallMounted ? 180 : 0;
    placeGhost.visible = false;
    $("#viewport").classList.add("drawing-mode");
    $("#place-bar").classList.remove("hidden");
    $("#place-status").textContent = def.wallMounted
      ? `Click any wall to place ${def.label}`
      : `Click floor to place ${def.label} • Press R to rotate (${state.placeRot}°)`;
    updateSelectionBox();
  }

  function stopPlaceMode() {
    state.placeDef = null;
    placeGhost.visible = false;
    if (!state.drawMode) $("#viewport").classList.remove("drawing-mode");
    $("#place-bar").classList.add("hidden");
    updateSelectionBox();
  }

  function spawnItemAt(def, pos) {
    const created = {
      id: makeId(def.type),
      type: def.type,
      label: def.label,
      x: Number(pos.x.toFixed(3)),
      y: Number(pos.y.toFixed(3)),
      z: Number(pos.z.toFixed(3)),
      rot: pos.rot ?? 0,
      w: def.w,
      h: def.h,
      d: def.d,
      color: def.color,
      accent: def.accent,
      ...(def.artStyle ? { artStyle: def.artStyle } : {}),
      ...(def.throwColor ? { throwColor: def.throwColor } : {}),
      ...(def.imageUrl ? { imageUrl: def.imageUrl } : {}),
      ...(def.modelUrl ? { modelUrl: def.modelUrl } : {}),
      ...(def.polyhavenId ? { polyhavenId: def.polyhavenId } : {}),
      ...(def.thumbUrl ? { thumbUrl: def.thumbUrl } : {}),
    };
    state.config.items.push(created);
    state.selectedItemId = created.id;
    setSaveStatus(true);
    rebuildItems();
    renderDecorPanel();
  }

  function updatePlacePreview(pos) {
    if (!pos || !state.placeDef) {
      placeGhost.visible = false;
      return;
    }
    const def = state.placeDef;
    const [yMin, yMax] = getItemVerticalBounds(def.type, def.h);
    const cy = (yMin + yMax) / 2;
    placeGhost.visible = true;
    placeGhost.scale.set(def.w + 0.02, def.h + 0.02, def.d + 0.02);
    placeGhost.position.set(pos.x, pos.y + cy, pos.z);
    placeGhost.rotation.y = ((pos.rot || 0) * Math.PI) / 180;
  }

  function setDrawMode(enabled) {
    if (enabled && state.placeDef) stopPlaceMode();
    state.drawMode = enabled;
    state.drawPoints = [];
    if (enabled && state.walkMode) toggleWalk(false);
    $("#draw-strip-btn").classList.toggle("active", enabled);
    $("#viewport").classList.toggle("drawing-mode", enabled);
    $("#draw-bar").classList.toggle("hidden", !enabled);
    previewDot.visible = enabled;
    updateSelectionBox();
    updateDrawPreview();
  }

  function finishDrawStrip() {
    if (state.drawPoints.length < 2) return;
    const pts = state.drawPoints.map((p) => [...p]);
    const idx = state.config.strips.length + 1;
    const created = {
      id: makeId("strip"),
      name: `Custom Strip ${idx}`,
      enabled: true,
      density: 60,
      color: "#5ce1ff",
      power: 1.0,
      diffuser: true,
      path: pts,
    };
    state.config.strips.push(created);
    state.selectedStripId = created.id;
    state.showHandles = true;
    $("#handles-btn").classList.add("active");
    setDrawMode(false);
    setSaveStatus(true);
    rebuildStrips();
    switchTab("strips");
    renderStripsPanel();
  }

  // ---------------- Pointer Events: Handle Drag, Furniture Drag, Draw/Place Click ----------------
  let dragStripState = null;
  let dragItemState = null;
  let drawClickDown = null;
  let placeClickDown = null;
  let lastStripWeightRebuild = 0;

  renderer.domElement.addEventListener(
    "pointerdown",
    (e) => {
      if (state.walkMode || e.button !== 0) return;

      if (state.placeDef) {
        placeClickDown = { x: e.clientX, y: e.clientY };
        return;
      }

      if (state.drawMode) {
        drawClickDown = { x: e.clientX, y: e.clientY };
        return;
      }

      // 1. Check 3D LED strip handles first
      const hitHandle = pickHandleAt(e.clientX, e.clientY);
      if (hitHandle) {
        const strip = state.config.strips.find((s) => s.id === hitHandle.stripId);
        if (!strip) return;
        if (state.selectedStripId !== strip.id) {
          state.selectedStripId = strip.id;
          rebuildStripHandles();
          if (getActiveTab() === "strips") renderStripsPanel();
        }
        orbit.enabled = false;
        const { origin, dir } = getPointerRay(e.clientX, e.clientY);
        const startSnap =
          snapRayToRoom(origin, dir) || [...hitHandle.mesh.position.toArray()];
        const camDir = new T.Vector3();
        camera.getWorldDirection(camDir);
        const vNormal = new T.Vector3(camDir.x, 0, camDir.z).normalize();
        if (vNormal.lengthSq() < 0.01) vNormal.set(0, 0, 1);
        const anchor = hitHandle.mesh.position.clone();
        const vertHit = rayPlaneHit(e.clientX, e.clientY, vNormal, anchor);

        dragStripState = {
          strip,
          kind: hitHandle.kind,
          wpIdx: hitHandle.wpIdx,
          startPath: strip.path.map((p) => [...p]),
          startSnap,
          vNormal,
          anchor,
          vertStartHit: vertHit,
        };
        return;
      }

      // 2. Check furniture/decor OBB hit
      const hitId = pickItemAt(e.clientX, e.clientY);
      if (!hitId) return;

      if (state.selectedItemId !== hitId) {
        state.selectedItemId = hitId;
        updateSelectionBox();
        if (getActiveTab() === "decor") renderDecorPanel();
      }

      const entry = itemEntries.get(hitId);
      if (!entry) return;
      const item = entry.item;
      const vertical = e.shiftKey;
      const camDir = new T.Vector3();
      camera.getWorldDirection(camDir);
      const normal = vertical
        ? new T.Vector3(camDir.x, 0, camDir.z).normalize()
        : new T.Vector3(0, 1, 0);
      if (normal.lengthSq() < 0.01) normal.set(0, 0, 1);
      const anchor = new T.Vector3(item.x, item.y, item.z);
      const hitPoint = rayPlaneHit(e.clientX, e.clientY, normal, anchor);
      if (!hitPoint) return;

      orbit.enabled = false;
      dragItemState = {
        item,
        group: entry.group,
        vertical,
        normal,
        anchor,
        startHit: hitPoint,
        startPos: anchor.clone(),
        moved: false,
      };
    },
    { capture: true },
  );

  window.addEventListener("pointermove", (e) => {
    if (state.placeDef) {
      const { origin, dir } = getPointerRay(e.clientX, e.clientY);
      const snapped = snapDecorToRoom(origin, dir, state.placeDef, state.placeRot);
      updatePlacePreview(snapped);
      return;
    }

    if (state.drawMode) {
      const { origin, dir } = getPointerRay(e.clientX, e.clientY);
      const anchor =
        state.drawPoints.length > 0
          ? state.drawPoints[state.drawPoints.length - 1]
          : null;
      const snapped = snapRayToRoom(origin, dir, anchor);
      if (snapped) {
        previewDot.visible = true;
        previewDot.position.set(...snapped);
        updateDrawPreview(snapped);
      } else {
        previewDot.visible = false;
      }
      return;
    }

    if (dragStripState) {
      const { strip, kind, wpIdx, startPath, startSnap, vNormal, anchor, vertStartHit } =
        dragStripState;
      const { origin, dir } = getPointerRay(e.clientX, e.clientY);
      const H = state.scan?.meta?.ceilingHeight || state.config.room.height || 2.43;

      if (kind === "wp") {
        if (e.shiftKey && vertStartHit) {
          const hit = rayPlaneHit(e.clientX, e.clientY, vNormal, anchor);
          if (hit) {
            strip.path[wpIdx] = [
              Number((startPath[wpIdx][0] + (hit.x - vertStartHit.x)).toFixed(3)),
              Number(
                Math.max(
                  0.02,
                  Math.min(H - 0.02, startPath[wpIdx][1] + (hit.y - vertStartHit.y)),
                ).toFixed(3),
              ),
              Number((startPath[wpIdx][2] + (hit.z - vertStartHit.z)).toFixed(3)),
            ];
          }
        } else {
          const other = strip.path[wpIdx === 0 ? 1 : wpIdx - 1] || null;
          const snapped = snapRayToRoom(origin, dir, other);
          if (snapped) strip.path[wpIdx] = snapped;
        }
      } else if (kind === "mid") {
        if (e.shiftKey && vertStartHit) {
          const hit = rayPlaneHit(e.clientX, e.clientY, vNormal, anchor);
          if (hit) {
            const dy = hit.y - vertStartHit.y;
            strip.path = startPath.map((p) => [
              p[0],
              Number(Math.max(0.02, Math.min(H - 0.02, p[1] + dy)).toFixed(3)),
              p[2],
            ]);
          }
        } else {
          const snapped = snapRayToRoom(origin, dir);
          if (snapped) {
            const dx = snapped[0] - startSnap[0];
            const dy = snapped[1] - startSnap[1];
            const dz = snapped[2] - startSnap[2];
            strip.path = startPath.map((p) => [
              Number((p[0] + dx).toFixed(3)),
              Number(Math.max(0.02, Math.min(H - 0.02, p[1] + dy)).toFixed(3)),
              Number((p[2] + dz).toFixed(3)),
            ]);
          }
        }
      }

      syncHandlePositionsForStrip(strip);
      lightingEngine.updateStripGeometryFast(strip);
      const now = performance.now();
      if (now - lastStripWeightRebuild > 90) {
        lastStripWeightRebuild = now;
        const info = lightingEngine.rebuildStrips(stripsGroup, state.config.strips);
        frameBytes = new Uint8Array(info.totalLeds * 3);
        updateHudStats(info);
      }
      setSaveStatus(true);
      if (getActiveTab() === "strips") syncStripWaypointsInputs(strip);
      return;
    }

    if (dragItemState) {
      dragItemState.moved = true;
      const item = dragItemState.item;
      if (!dragItemState.vertical && WALL_SNAP_TYPES.has(item.type)) {
        const { origin, dir } = getPointerRay(e.clientX, e.clientY);
        const snapped = snapDecorToRoom(
          origin,
          dir,
          { ...item, wallMounted: true },
          item.rot,
        );
        if (snapped) {
          item.x = snapped.x;
          item.y = snapped.y;
          item.z = snapped.z;
          item.rot = snapped.rot;
          dragItemState.group.position.set(item.x, item.y, item.z);
          dragItemState.group.rotation.y = (item.rot * Math.PI) / 180;
          updateSelectionBox();
          setSaveStatus(true);
          if (getActiveTab() === "decor") syncSelectedCoordsInputs();
          return;
        }
      }

      const hit = rayPlaneHit(
        e.clientX,
        e.clientY,
        dragItemState.normal,
        dragItemState.anchor,
      );
      if (!hit) return;

      const H = state.scan?.meta?.ceilingHeight || state.config.room.height || 2.43;
      if (dragItemState.vertical) {
        const dy = hit.y - dragItemState.startHit.y;
        item.y = Number(
          Math.max(0, Math.min(H - 0.05, dragItemState.startPos.y + dy)).toFixed(3),
        );
      } else {
        const dx = hit.x - dragItemState.startHit.x;
        const dz = hit.z - dragItemState.startHit.z;
        item.x = Number(
          Math.max(-2.1, Math.min(1.75, dragItemState.startPos.x + dx)).toFixed(3),
        );
        item.z = Number(
          Math.max(-2.1, Math.min(1.9, dragItemState.startPos.z + dz)).toFixed(3),
        );
      }

      dragItemState.group.position.set(item.x, item.y, item.z);
      updateSelectionBox();
      setSaveStatus(true);
      if (getActiveTab() === "decor") syncSelectedCoordsInputs();
    }
  });

  window.addEventListener("pointerup", (e) => {
    if (state.placeDef && placeClickDown && e.button === 0) {
      const dist = Math.hypot(e.clientX - placeClickDown.x, e.clientY - placeClickDown.y);
      placeClickDown = null;
      if (dist < 5) {
        const { origin, dir } = getPointerRay(e.clientX, e.clientY);
        const snapped = snapDecorToRoom(origin, dir, state.placeDef, state.placeRot);
        if (snapped) {
          const def = state.placeDef;
          stopPlaceMode();
          spawnItemAt(def, snapped);
        }
      }
      return;
    }

    if (state.drawMode && drawClickDown && e.button === 0) {
      const dist = Math.hypot(e.clientX - drawClickDown.x, e.clientY - drawClickDown.y);
      drawClickDown = null;
      if (dist < 5) {
        const { origin, dir } = getPointerRay(e.clientX, e.clientY);
        const anchor =
          state.drawPoints.length > 0
            ? state.drawPoints[state.drawPoints.length - 1]
            : null;
        const snapped = snapRayToRoom(origin, dir, anchor);
        if (snapped) {
          state.drawPoints.push(snapped);
          updateDrawPreview();
        }
      }
      return;
    }

    if (dragStripState) {
      dragStripState = null;
      orbit.enabled = true;
      rebuildStrips();
      if (getActiveTab() === "strips") renderStripsPanel();
      return;
    }

    if (dragItemState) {
      const moved = dragItemState.moved;
      dragItemState = null;
      orbit.enabled = true;
      if (moved) {
        rebuildWalkObstacles();
        renderer.shadowMap.needsUpdate = true;
      }
    }
  });

  renderer.domElement.addEventListener("dblclick", () => {
    if (state.drawMode && state.drawPoints.length >= 2) {
      finishDrawStrip();
    }
  });

  // ---------------- Walk Mode ----------------
  const walkState = {
    keys: new Set(),
    yaw: 0,
    pitch: 0,
    looking: false,
    lastX: 0,
    lastY: 0,
  };

  function toggleWalk(force) {
    const next = typeof force === "boolean" ? force : !state.walkMode;
    state.walkMode = next;
    orbit.enabled = !next;
    $("#walk-btn").classList.toggle("active", next);
    if (next) {
      if (state.drawMode) setDrawMode(false);
      const look = new T.Vector3();
      camera.getWorldDirection(look);
      walkState.yaw = Math.atan2(-look.x, -look.z);
      walkState.pitch = Math.asin(Math.max(-0.9, Math.min(0.9, look.y)));
      camera.position.y = 1.62;
      $("#hint").textContent = "Walk mode: WASD / Arrows to move • Drag to look • Click Walk to exit";
    } else {
      const look = new T.Vector3(
        -Math.sin(walkState.yaw) * Math.cos(walkState.pitch),
        Math.sin(walkState.pitch),
        -Math.cos(walkState.yaw) * Math.cos(walkState.pitch),
      );
      orbit.target.copy(camera.position).addScaledVector(look, 1.5);
      orbit.update();
      $("#hint").textContent =
        "Drag empty space to orbit • Drag strip spheres to move LEDs • Click furniture to select & drag (Shift+Drag height)";
    }
    rebuildStripHandles();
    updateCeilingVisibility();
  }

  window.addEventListener("keydown", (e) => {
    if (e.target.closest("input, select, textarea")) return;
    if (state.placeDef) {
      if (e.key === "Escape") stopPlaceMode();
      else if (e.key === "r" || e.key === "R") {
        state.placeRot = (state.placeRot + 45) % 360;
        if (state.placeRot > 180) state.placeRot -= 360;
        if (!state.placeDef.wallMounted) {
          $("#place-status").textContent =
            `Click floor to place ${state.placeDef.label} • Press R to rotate (${state.placeRot}°)`;
        }
      }
      return;
    }
    if (state.drawMode) {
      if (e.key === "Escape") setDrawMode(false);
      else if (e.key === "Enter" && state.drawPoints.length >= 2) finishDrawStrip();
      else if (e.key === "Backspace" && state.drawPoints.length > 0) {
        state.drawPoints.pop();
        updateDrawPreview();
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      if (state.deletedStack.length > 0) {
        e.preventDefault();
        undoLastDelete();
      }
      return;
    }
    if (!state.walkMode && state.selectedItemId) {
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteItemById(state.selectedItemId);
        return;
      }
      if (e.key === "Escape") {
        state.selectedItemId = null;
        updateSelectionBox();
        renderDecorPanel();
        return;
      }
    }
    walkState.keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => walkState.keys.delete(e.code));
  renderer.domElement.addEventListener("pointerdown", (e) => {
    if (!state.walkMode) return;
    walkState.looking = true;
    walkState.lastX = e.clientX;
    walkState.lastY = e.clientY;
  });
  window.addEventListener("pointermove", (e) => {
    if (!state.walkMode || !walkState.looking) return;
    walkState.yaw -= (e.clientX - walkState.lastX) * 0.004;
    walkState.pitch = Math.max(
      -1.2,
      Math.min(1.2, walkState.pitch - (e.clientY - walkState.lastY) * 0.004),
    );
    walkState.lastX = e.clientX;
    walkState.lastY = e.clientY;
  });
  window.addEventListener("pointerup", () => {
    walkState.looking = false;
  });

  function stepWalk(dt) {
    if (!state.walkMode) return;
    const forward =
      (walkState.keys.has("KeyW") || walkState.keys.has("ArrowUp") ? 1 : 0) -
      (walkState.keys.has("KeyS") || walkState.keys.has("ArrowDown") ? 1 : 0);
    const strafe =
      (walkState.keys.has("KeyD") || walkState.keys.has("ArrowRight") ? 1 : 0) -
      (walkState.keys.has("KeyA") || walkState.keys.has("ArrowLeft") ? 1 : 0);

    if (forward || strafe) {
      const speed = 2.0 * dt;
      const fx = -Math.sin(walkState.yaw);
      const fz = -Math.cos(walkState.yaw);
      const sx = Math.cos(walkState.yaw);
      const sz = -Math.sin(walkState.yaw);
      const dx = (fx * forward + sx * strafe) * speed;
      const dz = (fz * forward + sz * strafe) * speed;
      const canStand = (x, z) => {
        for (const ob of walkObstacles) {
          if (ob.kind === "scanBounds") {
            if (x < -1.52 || x > 1.48 || z > 1.66) return false;
            if (z < -1.2 && (x < -0.95 || z < -1.86)) return false;
            // Angled door alcove corner check
            if (x + z * 0.57 < -1.72) return false;
          } else if (ob.kind === "bounds") {
            if (Math.abs(x) > ob.hw || Math.abs(z) > ob.hd) return false;
          } else {
            const pad = 0.16;
            if (
              x > ob.minX - pad &&
              x < ob.maxX + pad &&
              z > ob.minZ - pad &&
              z < ob.maxZ + pad
            ) {
              return false;
            }
          }
        }
        return true;
      };
      if (canStand(camera.position.x + dx, camera.position.z)) {
        camera.position.x += dx;
      }
      if (canStand(camera.position.x, camera.position.z + dz)) {
        camera.position.z += dz;
      }
    }
    const target = new T.Vector3(
      camera.position.x - Math.sin(walkState.yaw) * Math.cos(walkState.pitch),
      camera.position.y + Math.sin(walkState.pitch),
      camera.position.z - Math.cos(walkState.yaw) * Math.cos(walkState.pitch),
    );
    camera.lookAt(target);
  }

  orbit.addEventListener("change", updateCeilingVisibility);

  // ---------------- UI Panels ----------------
  function getActiveTab() {
    return document.querySelector(".tab.active")?.dataset.tab || "room";
  }

  function switchTab(tabName) {
    for (const b of document.querySelectorAll(".tab")) {
      b.classList.toggle("active", b.dataset.tab === tabName);
    }
    for (const p of document.querySelectorAll(".panel")) {
      p.classList.toggle("active", p.id === `panel-${tabName}`);
    }
    if (tabName === "discover") {
      if (state.discoverItems.length === 0) {
        fetch("./discover-catalog.json?v=20261216g")
          .then((r) => (r.ok ? r.json() : []))
          .then((arr) => {
            if (Array.isArray(arr) && arr.length > 0) {
              state.discoverItems = arr;
              renderDiscoverPanel();
            }
          })
          .catch(() => {});
      }
      renderDiscoverPanel();
    }
  }

  function syncSelectedCoordsInputs() {
    const item = state.config.items.find((i) => i.id === state.selectedItemId);
    if (!item) return;
    const xEl = $("#sel-x"),
      yEl = $("#sel-y"),
      zEl = $("#sel-z");
    if (xEl) xEl.value = toUnit(item.x);
    if (yEl) yEl.value = toUnit(item.y);
    if (zEl) zEl.value = toUnit(item.z);
  }

  async function processUploadedImage(file, targetKind = "poster", replaceItem = null) {
    const urlObj = URL.createObjectURL(file);
    try {
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = reject;
        im.src = urlObj;
      });
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 512, img.naturalHeight || 512));
      const cw = Math.max(32, Math.round((img.naturalWidth || 512) * scale));
      const ch = Math.max(32, Math.round((img.naturalHeight || 512) * scale));
      const canvas = document.createElement("canvas");
      canvas.width = cw;
      canvas.height = ch;
      canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);

      const isPng = file.type === "image/png";
      const mime = isPng ? "image/png" : "image/jpeg";
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.86));

      let imageUrl;
      if (state.isLocalServer && blob) {
        const res = await fetch("./api/upload", {
          method: "POST",
          headers: {
            "Content-Type": mime,
            "X-Filename": encodeURIComponent(file.name || (isPng ? "art.png" : "art.jpg")),
          },
          body: blob,
        });
        if (!res.ok) throw new Error(await res.text());
        imageUrl = (await res.json()).url;
      } else {
        imageUrl = canvas.toDataURL(mime, 0.84);
      }

      const aspect = cw / ch;
      if (replaceItem) {
        replaceItem.imageUrl = imageUrl;
        setSaveStatus(true);
        rebuildItems();
        renderDecorPanel();
        return;
      }

      const stem = (file.name || "Custom Art").replace(/\.[^.]+$/, "").slice(0, 28);
      if (targetKind === "rug") {
        const w = 2.0;
        const d = Number((w / Math.max(0.4, Math.min(2.5, aspect))).toFixed(2));
        startPlaceMode({
          type: "rug",
          label: `${stem} Rug`,
          w,
          h: 0.015,
          d,
          y: 0,
          color: "#ffffff",
          accent: "#ffffff",
          wallMounted: false,
          imageUrl,
        });
      } else if (targetKind === "tapestry") {
        const w = 1.4;
        const h = Number((w / Math.max(0.4, Math.min(2.5, aspect))).toFixed(2));
        startPlaceMode({
          type: "tapestry",
          label: `${stem} Tapestry`,
          w,
          h,
          d: 0.015,
          y: 1.35,
          color: "#ffffff",
          accent: "#ffffff",
          wallMounted: true,
          imageUrl,
        });
      } else if (targetKind === "displate") {
        const h = 0.675;
        const w = Number((h * Math.max(0.4, Math.min(2.4, aspect))).toFixed(2));
        startPlaceMode({
          type: "displate",
          label: `${stem} Displate`,
          w,
          h,
          d: 0.012,
          y: 1.54,
          color: "#22252e",
          accent: "#e12d2d",
          wallMounted: true,
          imageUrl,
        });
      } else {
        const frameless = targetKind === "print";
        const h = 0.66;
        const w = Number((h * Math.max(0.4, Math.min(2.4, aspect))).toFixed(2));
        startPlaceMode({
          type: "poster",
          label: stem,
          w,
          h,
          d: frameless ? 0.008 : 0.028,
          y: 1.48,
          color: "#1e2027",
          accent: "#4d7894",
          wallMounted: true,
          imageUrl,
        });
      }
    } finally {
      URL.revokeObjectURL(urlObj);
    }
  }

  async function processUploadedGlb(file) {
    let modelUrl;
    if (state.isLocalServer) {
      const res = await fetch("./api/upload", {
        method: "POST",
        headers: {
          "Content-Type": "model/gltf-binary",
          "X-Filename": encodeURIComponent(file.name || "model.glb"),
        },
        body: file,
      });
      if (!res.ok) throw new Error(await res.text());
      modelUrl = (await res.json()).url;
    } else {
      modelUrl = URL.createObjectURL(file);
    }
    const stem = (file.name || "3D Model").replace(/\.[^.]+$/, "").slice(0, 28);
    startPlaceMode({
      type: "custom_glb",
      label: stem,
      w: 0.75,
      h: 0.85,
      d: 0.75,
      y: 0,
      color: "#cccccc",
      accent: "#6aa4ff",
      wallMounted: false,
      modelUrl,
    });
  }

  function syncStripWaypointsInputs(strip) {
    const panel = $("#panel-strips");
    if (!panel) return;
    strip.path.forEach((pt, idx) => {
      for (let axis = 0; axis < 3; axis++) {
        const inp = panel.querySelector(`[data-wp="${idx}"][data-axis="${axis}"]`);
        if (inp) inp.value = toUnit(pt[axis]);
      }
    });
  }

  function renderRoomPanel() {
    const panel = $("#panel-room");
    const { room } = state.config;
    const accentOptions = [
      ["none", "None"],
      ["bed_wall", "Bed & Road Sign Wall"],
      ["desk_wall", "PC Desk Wall"],
      ["window_wall", "Window Wall"],
      ["closet_wall", "Closet Wall"],
    ];

    panel.innerHTML = `
      <div class="card">
        <div class="card-title"><span>Personalized Room Makeovers</span></div>
        <div class="list-item ${state.activePreset === "current" ? "selected" : ""}" data-preset-pick="current">
          <div>
            <div style="font-weight:600;">Current Room (1:1 Scan)</div>
            <div class="muted">Your actual room setup as scanned</div>
          </div>
        </div>
        ${Object.entries(state.presets)
          .map(
            ([key, p]) => `
          <div class="list-item ${state.activePreset === key ? "selected" : ""}" data-preset-pick="${key}">
            <div>
              <div style="font-weight:600;">${p.name}</div>
              <div class="muted">${p.subtitle}</div>
            </div>
          </div>
        `,
          )
          .join("")}
      </div>

      <div class="card">
        <div class="card-title">
          <span>1:1 LiDAR Scan Geometry</span>
          <span class="status-pill">Project-2612141436</span>
        </div>
        <div class="muted">
          Main room: <strong>11' 2" × 10' 8"</strong> • Closet: <strong>5' 2" × 2' 3"</strong> • Ceiling: <strong>8' 0"</strong> (2.43 m)
        </div>
        <div class="row-field">
          <span>Closet Bifold Doors Open</span>
          <input id="room-closet-open" type="checkbox" ${room.closetOpen !== false ? "checked" : ""}>
        </div>
      </div>

      <div class="card">
        <div class="card-title"><span>Wall &amp; Floor Finishes</span></div>
        <div class="grid-2">
          <label class="field">Wall Color
            <input id="room-wall-col" type="color" value="${room.wallColor || "#ece4d8"}">
          </label>
          <label class="field">Floor Wood Tint
            <input id="room-floor-col" type="color" value="${room.floorColor || "#c89e71"}">
          </label>
        </div>
        <div class="grid-2">
          <label class="field">Accent Wall
            <select id="room-accent-wall">
              ${accentOptions
                .map(
                  ([val, label]) =>
                    `<option value="${val}" ${room.accentWall === val ? "selected" : ""}>${label}</option>`,
                )
                .join("")}
            </select>
          </label>
          <label class="field">Accent Color
            <input id="room-accent-col" type="color" value="${room.accentWallColor || "#c8d0d6"}">
          </label>
        </div>
        <label class="field">Baseboard &amp; Trim Tint
          <input id="room-trim-col" type="color" value="${room.baseboardColor || "#9b6a3f"}">
        </label>
      </div>

      <div class="card">
        <div class="card-title"><span>Backup / Publish Config</span></div>
        <button type="button" id="download-cfg-btn" class="btn-ghost" style="width:100%;">
          Download room-config.json
        </button>
      </div>
    `;

    $("#download-cfg-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state.config, null, 2) + "\n"], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "room-config.json";
      a.click();
      URL.revokeObjectURL(url);
    });

    for (const row of panel.querySelectorAll("[data-preset-pick]")) {
      row.addEventListener("click", () => applyPreset(row.dataset.presetPick));
    }
    $("#room-closet-open").addEventListener("change", (e) => {
      room.closetOpen = e.target.checked;
      setSaveStatus(true);
      rebuildRoom();
    });
    const bindColor = (id, key) => {
      $(id).addEventListener("change", (e) => {
        room[key] = e.target.value;
        setSaveStatus(true);
        rebuildRoom();
      });
    };
    bindColor("#room-wall-col", "wallColor");
    bindColor("#room-floor-col", "floorColor");
    bindColor("#room-accent-wall", "accentWall");
    bindColor("#room-accent-col", "accentWallColor");
    bindColor("#room-trim-col", "baseboardColor");
  }

  function renderDecorPanel() {
    const panel = $("#panel-decor");
    const items = state.config.items;
    const sel = items.find((i) => i.id === state.selectedItemId);
    const u = unitSuffix();
    const categories = ["Furniture", "Wall Decor", "Lighting & Tech", "Floor & Plants"];
    const supportsImage = sel && ["poster", "displate", "tapestry", "rug", "road_sign"].includes(sel.type);

    panel.innerHTML = `
      <div class="card">
        <div class="card-title"><span>Import Custom Art &amp; 3D Models</span></div>
        <div class="grid-2">
          <select id="upload-target">
            <option value="poster" ${state.uploadTarget === "poster" ? "selected" : ""}>Framed Poster</option>
            <option value="displate" ${state.uploadTarget === "displate" ? "selected" : ""}>Metal Displate</option>
            <option value="print" ${state.uploadTarget === "print" ? "selected" : ""}>Frameless Print</option>
            <option value="tapestry" ${state.uploadTarget === "tapestry" ? "selected" : ""}>Wall Tapestry</option>
            <option value="rug" ${state.uploadTarget === "rug" ? "selected" : ""}>Area Rug</option>
          </select>
          <button type="button" id="upload-img-btn" class="btn-primary">Upload Image</button>
        </div>
        <button type="button" id="upload-glb-btn" class="btn-ghost" style="width:100%;">
          Import .glb 3D Model (Poly Pizza / Sketchfab / KIRI)
        </button>
        <input id="upload-img-input" type="file" accept="image/png,image/jpeg,image/webp" hidden />
        <input id="upload-glb-input" type="file" accept=".glb" hidden />
        <div id="upload-msg" class="muted">
          Or drag &amp; drop any image or .glb file straight onto the 3D room!
        </div>
      </div>

      ${
        sel
          ? `
        <div class="card">
          <div class="card-title">
            <span>Selected: ${sel.label}</span>
            <div class="chip-row">
              <button type="button" id="dup-item-btn" class="kelvin-chip">Duplicate</button>
              <button type="button" id="del-item-btn" class="btn-danger">Delete</button>
            </div>
          </div>
          <label class="field">Label
            <input id="sel-label" type="text" value="${sel.label}">
          </label>
          ${
            supportsImage
              ? `
            <div class="chip-row">
              <button type="button" id="replace-img-btn" class="kelvin-chip">Replace Image</button>
              ${sel.imageUrl ? `<button type="button" id="reset-img-btn" class="kelvin-chip">Reset Art</button>` : ""}
              <input id="replace-img-input" type="file" accept="image/png,image/jpeg,image/webp" hidden />
            </div>
            ${
              sel.type === "poster" || sel.type === "displate"
                ? `
              <label class="field">Artwork Preset
                <select id="sel-art-style">
                  ${[
                    ["", "Auto (by label)"],
                    ["ultrakill", "ULTRAKILL Displate"],
                    ["spiderverse", "Spider-Verse Displate"],
                    ["cyberpunk", "Night City 2077 Displate"],
                    ["edgerunner", "Edgerunner Yellow Displate"],
                    ["porsche911", "Classic 911 Turbo Displate"],
                    ["f1petronas", "Petronas Carbon F1 Displate"],
                    ["persona", "Phantom Crimson Graphic Displate"],
                    ["hk", "Hollow Knight"],
                    ["f1", "F1 Grand Prix Telemetry"],
                    ["reactor", "Nuclear Reactor Core"],
                    ["madison", "Madison Lake Sunset"],
                    ["botanical", "Botanical Monstera"],
                    ["badger", "UW-Madison NEEP Crest"],
                    ["cyber", "WLED Cyber Grid"],
                  ]
                    .map(
                      ([val, label]) =>
                        `<option value="${val}" ${(sel.artStyle || "") === val ? "selected" : ""}>${label}</option>`,
                    )
                    .join("")}
                </select>
              </label>
            `
                : ""
            }
          `
              : ""
          }
          <div class="grid-3">
            <label class="field">X (${u})
              <input id="sel-x" type="number" step="0.1" value="${toUnit(sel.x)}">
            </label>
            <label class="field">Y (${u})
              <input id="sel-y" type="number" step="0.1" value="${toUnit(sel.y)}">
            </label>
            <label class="field">Z (${u})
              <input id="sel-z" type="number" step="0.1" value="${toUnit(sel.z)}">
            </label>
          </div>
          <div class="row-field">
            <span>Rotation (${Math.round(sel.rot || 0)}°)</span>
            <button type="button" id="rot90-btn" class="kelvin-chip">+90°</button>
          </div>
          <input id="sel-rot" type="range" min="-180" max="180" step="5" value="${sel.rot || 0}">
          <div class="grid-3">
            <label class="field">Width (${u})
              <input id="sel-w" type="number" step="0.05" value="${toUnit(sel.w)}">
            </label>
            <label class="field">Height (${u})
              <input id="sel-h" type="number" step="0.05" value="${toUnit(sel.h)}">
            </label>
            <label class="field">Depth (${u})
              <input id="sel-d" type="number" step="0.05" value="${toUnit(sel.d)}">
            </label>
          </div>
          <div class="grid-2">
            <label class="field">${sel.type === "bed" ? "Bedding / Duvet" : "Primary Color"}
              <input id="sel-color" type="color" value="${sel.color || "#7c5840"}">
            </label>
            <label class="field">${sel.type === "bed" ? "Frame Color" : "Accent Color"}
              <input id="sel-accent" type="color" value="${sel.accent || "#d9cfc2"}">
            </label>
          </div>
          ${
            sel.type === "bed"
              ? `
            <div class="grid-2" style="align-items: end;">
              <label class="field">Throw Blanket
                <input id="sel-throw" type="color" value="${sel.throwColor || "#b65a3a"}">
              </label>
              ${sel.throwColor ? `<button type="button" id="clear-throw-btn" class="kelvin-chip">Clear Throw</button>` : `<span class="muted">Pick color to add throw</span>`}
            </div>
            <div class="chip-row">
              ${[
                ["Crimson", "#be1d29", ""],
                ["Oatmeal", "#dfd3c1", "#b65a3a"],
                ["Charcoal", "#262b36", "#1f5482"],
                ["Sage", "#6e8771", "#e7dfd1"],
                ["Navy", "#243b5e", "#d9c9b2"],
              ]
                .map(
                  ([name, col, thr]) =>
                    `<button type="button" class="kelvin-chip" data-bed-col="${col}" data-bed-throw="${thr}">${name}</button>`,
                )
                .join("")}
            </div>
          `
              : ""
          }
        </div>
      `
          : `<div class="card"><span class="muted">Click any item in the 3D room or list below to edit it.</span></div>`
      }

      <div class="card">
        <div class="card-title">
          <span>Click-to-Place Catalog (<span id="decor-cat-count">${CATALOG.length + state.customCatalog.length}</span>)</span>
          <button type="button" id="open-polyhaven-btn" class="kelvin-chip">+ 400+ 3D Models</button>
        </div>
        <input
          id="decor-search"
          type="search"
          class="discover-search"
          placeholder="Filter catalog: sofa, arcade, bonsai, curtains, F1..."
          value="${escHtml(state.decorQuery)}"
        />
        <div class="filter-pills">
          ${[
            "All",
            ...(state.customCatalog.length > 0 ? ["Saved"] : []),
            ...categories,
          ]
            .map(
              (cat) =>
                `<button type="button" class="pill-chip ${state.decorCategory === cat ? "active" : ""}" data-decor-cat="${escHtml(cat)}">${cat === "Saved" ? `Saved (${state.customCatalog.length})` : cat}</button>`,
            )
            .join("")}
        </div>
        <div id="decor-catalog-grid" class="decor-catalog-grid"></div>
      </div>

      <div class="card">
        <div class="card-title"><span>Items in Room (${items.length})</span></div>
        ${items
          .map(
            (it) => `
          <div class="list-item ${it.id === state.selectedItemId ? "selected" : ""}" data-select-item="${it.id}">
            <span>${escHtml(it.label)}</span>
            <div class="list-item-actions">
              <span class="muted">${escHtml(it.type)}</span>
              <button type="button" class="row-del-btn" data-delete-item="${escHtml(it.id)}" title="Remove ${escHtml(it.label)} from room">&times;</button>
            </div>
          </div>
        `,
          )
          .join("")}
      </div>
    `;

    $("#upload-target").addEventListener("change", (e) => {
      state.uploadTarget = e.target.value;
    });
    $("#upload-img-btn").addEventListener("click", () => $("#upload-img-input").click());
    $("#upload-glb-btn").addEventListener("click", () => $("#upload-glb-input").click());
    $("#upload-img-input").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await processUploadedImage(file, state.uploadTarget);
      } catch (err) {
        $("#upload-msg").textContent = err.message || "Image upload failed";
      }
      e.target.value = "";
    });
    $("#upload-glb-input").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await processUploadedGlb(file);
      } catch (err) {
        $("#upload-msg").textContent = err.message || ".glb import failed";
      }
      e.target.value = "";
    });

    if (sel) {
      if (supportsImage) {
        $("#replace-img-btn")?.addEventListener("click", () => $("#replace-img-input").click());
        $("#replace-img-input")?.addEventListener("change", async (e) => {
          const file = e.target.files?.[0];
          if (file) await processUploadedImage(file, sel.type, sel);
          e.target.value = "";
        });
        $("#reset-img-btn")?.addEventListener("click", () => {
          delete sel.imageUrl;
          setSaveStatus(true);
          rebuildItems();
          renderDecorPanel();
        });
        $("#sel-art-style")?.addEventListener("change", (e) => {
          if (e.target.value) sel.artStyle = e.target.value;
          else delete sel.artStyle;
          delete sel.imageUrl;
          setSaveStatus(true);
          rebuildItems();
          renderDecorPanel();
        });
      }

      $("#sel-label").addEventListener("change", (e) => {
        sel.label = e.target.value || sel.type;
        setSaveStatus(true);
        renderDecorPanel();
      });

      const moveBind = (id, key) => {
        $(id).addEventListener("change", (e) => {
          sel[key] = fromUnit(e.target.value);
          const entry = itemEntries.get(sel.id);
          if (entry) entry.group.position.set(sel.x, sel.y, sel.z);
          updateSelectionBox();
          rebuildWalkObstacles();
          setSaveStatus(true);
        });
      };
      moveBind("#sel-x", "x");
      moveBind("#sel-y", "y");
      moveBind("#sel-z", "z");

      $("#sel-rot").addEventListener("input", (e) => {
        sel.rot = Number(e.target.value);
        const entry = itemEntries.get(sel.id);
        if (entry) entry.group.rotation.y = (sel.rot * Math.PI) / 180;
        updateSelectionBox();
        rebuildWalkObstacles();
        setSaveStatus(true);
      });

      $("#rot90-btn").addEventListener("click", () => {
        let next = ((sel.rot || 0) + 90) % 360;
        if (next > 180) next -= 360;
        sel.rot = next;
        setSaveStatus(true);
        rebuildItems();
        renderDecorPanel();
      });

      const sizeBind = (id, key) => {
        $(id).addEventListener("change", (e) => {
          sel[key] = Math.max(0.02, fromUnit(e.target.value));
          setSaveStatus(true);
          rebuildItems();
        });
      };
      sizeBind("#sel-w", "w");
      sizeBind("#sel-h", "h");
      sizeBind("#sel-d", "d");

      $("#sel-color").addEventListener("input", (e) => {
        sel.color = e.target.value;
        setSaveStatus(true);
        rebuildItems();
      });
      $("#sel-accent").addEventListener("input", (e) => {
        sel.accent = e.target.value;
        setSaveStatus(true);
        rebuildItems();
      });
      if (sel.type === "bed") {
        $("#sel-throw")?.addEventListener("input", (e) => {
          const hadThrow = Boolean(sel.throwColor);
          sel.throwColor = e.target.value;
          setSaveStatus(true);
          rebuildItems();
          if (!hadThrow) renderDecorPanel();
        });
        $("#clear-throw-btn")?.addEventListener("click", () => {
          delete sel.throwColor;
          setSaveStatus(true);
          rebuildItems();
          renderDecorPanel();
        });
        for (const btn of panel.querySelectorAll("[data-bed-col]")) {
          btn.addEventListener("click", () => {
            sel.color = btn.dataset.bedCol;
            if (btn.dataset.bedThrow) sel.throwColor = btn.dataset.bedThrow;
            else delete sel.throwColor;
            setSaveStatus(true);
            rebuildItems();
            renderDecorPanel();
          });
        }
      }

      $("#dup-item-btn").addEventListener("click", duplicateSelectedItem);
      $("#del-item-btn").addEventListener("click", () => deleteItemById(sel.id));
    }

    $("#open-polyhaven-btn")?.addEventListener("click", () => {
      state.discoverMode = "polyhaven";
      switchTab("discover");
    });

    function renderDecorCatalogGrid() {
      const grid = $("#decor-catalog-grid");
      const countEl = $("#decor-cat-count");
      if (!grid) return;
      const q = (state.decorQuery || "").trim().toLowerCase();
      const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
      const u = unitSuffix();

      const combined = [
        ...state.customCatalog.map((c) => ({ ...c, _isCustom: true, _group: "Saved" })),
        ...CATALOG.map((c) => ({ ...c, _isCustom: false, _group: c.category })),
      ].filter((c) => {
        if (state.decorCategory === "Saved") {
          if (!c._isCustom) return false;
        } else if (state.decorCategory !== "All" && c.category !== state.decorCategory) {
          return false;
        }
        if (tokens.length === 0) return true;
        const hay = `${c.label} ${c.subtitle || ""} ${c.type} ${c.category || ""}`.toLowerCase();
        return tokens.every((t) => hay.includes(t));
      });

      if (countEl) countEl.textContent = String(combined.length);
      if (combined.length === 0) {
        grid.innerHTML = `<div class="muted" style="grid-column:1/-1; padding:6px;">No catalog matches. Try "sofa", "curtains", "F1", or browse 400+ free 3D models in Discover.</div>`;
        return;
      }

      grid.innerHTML = combined
        .map((c) => {
          const is3d = SCULPTED_3D_TYPES.has(c.type) || Boolean(c.polyhavenId || c.modelUrl);
          const badge = c.polyhavenId ? "CC0 3D" : is3d ? "3D" : c.wallMounted ? "WALL" : "";
          const bgGrad = `linear-gradient(135deg, ${escHtml(c.color || "#252936")} 0%, ${escHtml(c.accent || "#3b4459")} 100%)`;
          const thumbHtml = c.thumbUrl
            ? `<img src="${escHtml(c.thumbUrl)}" alt="" loading="lazy" />`
            : `<span class="decor-tile-icon">${catalogIcon(c.type, c.category)}</span>`;
          const dataAttr = c._isCustom
            ? `data-spawn-custom="${escHtml(c.id)}"`
            : `data-spawn="${escHtml(c.type)}"`;
          return `
            <div class="decor-tile" role="button" tabindex="0" ${dataAttr} title="Click to place ${escHtml(c.label)}">
              <div class="decor-tile-thumb" style="background:${bgGrad}">
                ${thumbHtml}
                ${badge ? `<span class="decor-tile-badge">${badge}</span>` : ""}
                ${
                  c._isCustom
                    ? `<button type="button" class="decor-tile-rm" data-remove-custom="${escHtml(c.id)}" title="Remove from Saved">&times;</button>`
                    : ""
                }
              </div>
              <div class="decor-tile-name">${escHtml(c.label)}</div>
              <div class="decor-tile-dims">${toUnit(c.w)}×${toUnit(c.h)} ${u}${c.wallMounted ? " • Wall" : ""}</div>
            </div>
          `;
        })
        .join("");

      for (const btn of grid.querySelectorAll("[data-spawn-custom]")) {
        btn.addEventListener("click", () => {
          const def = state.customCatalog.find((c) => c.id === btn.dataset.spawnCustom);
          if (def) startPlaceMode(def);
        });
      }
      for (const btn of grid.querySelectorAll("[data-spawn]")) {
        btn.addEventListener("click", () => {
          const def = CATALOG.find((c) => c.type === btn.dataset.spawn);
          if (def) startPlaceMode(def);
        });
      }
      for (const btn of grid.querySelectorAll("[data-remove-custom]")) {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.customCatalog = state.customCatalog.filter((c) => c.id !== btn.dataset.removeCustom);
          saveCustomCatalog(state.customCatalog);
          renderDecorPanel();
          renderDiscoverPanel();
        });
      }
    }

    $("#decor-search")?.addEventListener("input", (e) => {
      state.decorQuery = e.target.value;
      renderDecorCatalogGrid();
    });

    for (const btn of panel.querySelectorAll("[data-decor-cat]")) {
      btn.addEventListener("click", () => {
        state.decorCategory = btn.dataset.decorCat;
        renderDecorPanel();
      });
    }

    renderDecorCatalogGrid();

    for (const row of panel.querySelectorAll("[data-select-item]")) {
      row.addEventListener("click", () => {
        state.selectedItemId = row.dataset.selectItem;
        updateSelectionBox();
        renderDecorPanel();
      });
    }

    for (const btn of panel.querySelectorAll("[data-delete-item]")) {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteItemById(btn.dataset.deleteItem);
      });
    }
  }

  function stripPresetPath(kind) {
    const H = state.scan?.meta?.ceilingHeight || state.config.room.height || 2.43;
    if (kind === "desk") {
      return {
        name: "Behind Desk",
        density: 60,
        color: "#ff8c42",
        path: [
          [-1.69, 0.76, -0.22],
          [-1.69, 0.76, 1.08],
        ],
      };
    }
    if (kind === "cove") {
      return {
        name: "Ceiling Cove",
        density: 60,
        color: "#7a66ff",
        path: [
          [-1.69, Number((H - 0.05).toFixed(2)), -0.34],
          [-1.69, Number((H - 0.05).toFixed(2)), 1.84],
          [1.66, Number((H - 0.05).toFixed(2)), 1.84],
        ],
      };
    }
    if (kind === "bar") {
      return {
        name: "Corner Tube Bar",
        density: 60,
        color: "#00d4ff",
        path: [
          [-1.69, 0.15, 1.84],
          [-1.69, Number((H - 0.12).toFixed(2)), 1.84],
        ],
      };
    }
    if (kind === "window") {
      return {
        name: "Window Frame Strip",
        density: 60,
        color: "#ff9a52",
        path: [
          [1.66, 0.62, -0.68],
          [1.66, 2.0, -0.68],
          [1.66, 2.0, 1.0],
          [1.66, 0.62, 1.0],
        ],
      };
    }
    return {
      name: "Under Bed Glow",
      density: 30,
      color: "#ffad62",
      path: [
        [0.58, 0.08, -0.05],
        [0.58, 0.08, 1.8],
      ],
    };
  }

  function renderStripsPanel() {
    const panel = $("#panel-strips");
    const strips = state.config.strips;
    const sel = strips.find((s) => s.id === state.selectedStripId) || strips[0];
    if (sel) state.selectedStripId = sel.id;
    const u = unitSuffix();
    const trunc = lightingEngine.getTruncatedSegments();

    panel.innerHTML = `
      <div class="card">
        <div class="card-title">
          <span>Place &amp; Move LED Strips</span>
          <button type="button" id="open-export-btn" class="btn-primary" style="padding: 4px 10px;">Export WLED</button>
        </div>
        <button type="button" id="panel-draw-btn" class="btn-primary" style="width: 100%;">
          + Draw Strip Directly on Room Walls
        </button>
        <div class="muted">
          Tip: Enable <strong>Strip Handles</strong> above, then drag any blue/amber sphere right on the walls, ceiling, or corners (hold <strong>Shift</strong> to lift vertically).
        </div>
        <div class="chip-row">
          <button type="button" class="kelvin-chip" data-add-strip="desk">+ Desk</button>
          <button type="button" class="kelvin-chip" data-add-strip="cove">+ Ceiling</button>
          <button type="button" class="kelvin-chip" data-add-strip="bar">+ Corner Bar</button>
          <button type="button" class="kelvin-chip" data-add-strip="window">+ Window</button>
          <button type="button" class="kelvin-chip" data-add-strip="bed">+ Under Bed</button>
        </div>
        ${
          trunc > 0
            ? `<div class="muted" style="color: var(--accent-warm);">Note: ${trunc} extra leg(s) exceed the ${MAX_SEGMENTS}-segment GPU limit and won't cast wall bounce.</div>`
            : ""
        }
      </div>

      <div class="card">
        <div class="card-title"><span>Your Strips (${strips.length})</span></div>
        ${strips
          .map((s) => {
            const lenM = pathLength(s.path || []);
            const leds = stripLedCount(s);
            const amps = (leds * 0.025).toFixed(2);
            return `
              <div class="list-item ${s.id === sel?.id ? "selected" : ""}" data-select-strip="${s.id}">
                <div>
                  <div style="font-weight:600;">${s.name}</div>
                  <div class="muted">${toUnit(lenM)} ${u} • ${leds} LEDs • ~${amps}A</div>
                </div>
                <input type="checkbox" data-toggle-strip="${s.id}" ${s.enabled !== false ? "checked" : ""}>
              </div>
            `;
          })
          .join("")}
      </div>

      ${
        sel
          ? `
        <div class="card">
          <div class="card-title">
            <span>Edit: ${sel.name}</span>
            <button type="button" id="del-strip-btn" class="btn-danger">Delete</button>
          </div>
          <div class="grid-2">
            <label class="field">Strip Name
              <input id="st-name" type="text" value="${sel.name}">
            </label>
            <label class="field">Density (LEDs/m)
              <select id="st-density">
                ${[30, 60, 96, 144]
                  .map(
                    (d) =>
                      `<option value="${d}" ${Number(sel.density) === d ? "selected" : ""}>${d} LEDs/m</option>`,
                  )
                  .join("")}
              </select>
            </label>
          </div>
          <div class="grid-2">
            <label class="field">Zone Color
              <input id="st-color" type="color" value="${sel.color || "#ff8c42"}">
            </label>
            <label class="field">Diffuser Channel
              <select id="st-diffuser">
                <option value="true" ${sel.diffuser !== false ? "selected" : ""}>Opal Diffuser (Smooth)</option>
                <option value="false" ${sel.diffuser === false ? "selected" : ""}>Bare Strip (Punchy)</option>
              </select>
            </label>
          </div>
          <div class="chip-row">
            ${KELVIN_PRESETS.map(
              (k) =>
                `<button type="button" class="kelvin-chip" data-kelvin="${k.hex}">${k.label}</button>`,
            ).join("")}
          </div>
          <label class="field">Strip Power (${Math.round((sel.power ?? 1) * 100)}%)
            <input id="st-power" type="range" min="0" max="1.6" step="0.05" value="${sel.power ?? 1}">
          </label>
          <div class="card-title" style="margin-top:4px;">
            <span>3D Path Waypoints (${u})</span>
            <button type="button" id="add-wp-btn" class="kelvin-chip">+ Point</button>
          </div>
          ${(sel.path || [])
            .map(
              (pt, idx) => `
            <div class="waypoint-row">
              <input type="number" step="0.1" data-wp="${idx}" data-axis="0" value="${toUnit(pt[0])}" title="X">
              <input type="number" step="0.1" data-wp="${idx}" data-axis="1" value="${toUnit(pt[1])}" title="Y">
              <input type="number" step="0.1" data-wp="${idx}" data-axis="2" value="${toUnit(pt[2])}" title="Z">
              <button type="button" class="btn-danger" data-del-wp="${idx}" ${(sel.path || []).length <= 2 ? "disabled" : ""}>×</button>
            </div>
          `,
            )
            .join("")}
        </div>
      `
          : ""
      }
    `;

    $("#open-export-btn")?.addEventListener("click", openExportModal);
    $("#panel-draw-btn")?.addEventListener("click", () => setDrawMode(true));

    for (const btn of panel.querySelectorAll("[data-add-strip]")) {
      btn.addEventListener("click", () => {
        const preset = stripPresetPath(btn.dataset.addStrip);
        const created = {
          id: makeId("strip"),
          name: preset.name,
          enabled: true,
          density: preset.density,
          color: preset.color,
          power: 1.0,
          diffuser: true,
          path: preset.path,
        };
        strips.push(created);
        state.selectedStripId = created.id;
        setSaveStatus(true);
        rebuildStrips();
        renderStripsPanel();
      });
    }

    for (const row of panel.querySelectorAll("[data-select-strip]")) {
      row.addEventListener("click", (e) => {
        if (e.target.matches("[data-toggle-strip]")) return;
        state.selectedStripId = row.dataset.selectStrip;
        rebuildStripHandles();
        renderStripsPanel();
      });
    }

    for (const chk of panel.querySelectorAll("[data-toggle-strip]")) {
      chk.addEventListener("change", () => {
        const s = strips.find((x) => x.id === chk.dataset.toggleStrip);
        if (!s) return;
        s.enabled = chk.checked;
        setSaveStatus(true);
        rebuildStrips();
      });
    }

    if (sel) {
      $("#st-name").addEventListener("change", (e) => {
        sel.name = e.target.value || "LED Strip";
        setSaveStatus(true);
        renderStripsPanel();
      });
      $("#st-density").addEventListener("change", (e) => {
        sel.density = Number(e.target.value);
        setSaveStatus(true);
        rebuildStrips();
        renderStripsPanel();
      });
      $("#st-color").addEventListener("input", (e) => {
        sel.color = e.target.value;
        setSaveStatus(true);
        const active = lightingEngine.getStrips().find((x) => x.id === sel.id);
        if (active) active.color = sel.color;
      });
      $("#st-diffuser").addEventListener("change", (e) => {
        sel.diffuser = e.target.value === "true";
        setSaveStatus(true);
        rebuildStrips();
      });
      for (const kb of panel.querySelectorAll("[data-kelvin]")) {
        kb.addEventListener("click", () => {
          sel.color = kb.dataset.kelvin;
          $("#st-color").value = sel.color;
          const active = lightingEngine.getStrips().find((x) => x.id === sel.id);
          if (active) active.color = sel.color;
          setSaveStatus(true);
        });
      }
      $("#st-power").addEventListener("input", (e) => {
        sel.power = Number(e.target.value);
        const active = lightingEngine.getStrips().find((x) => x.id === sel.id);
        if (active) active.power = sel.power;
        setSaveStatus(true);
      });
      $("#add-wp-btn").addEventListener("click", () => {
        const last = sel.path[sel.path.length - 1] || [0, 1, 0];
        sel.path.push([
          Number((last[0] + 0.4).toFixed(2)),
          last[1],
          last[2],
        ]);
        setSaveStatus(true);
        rebuildStrips();
        renderStripsPanel();
      });
      for (const inp of panel.querySelectorAll("[data-wp]")) {
        inp.addEventListener("change", () => {
          const idx = Number(inp.dataset.wp);
          const axis = Number(inp.dataset.axis);
          sel.path[idx][axis] = Number(fromUnit(inp.value).toFixed(3));
          setSaveStatus(true);
          rebuildStrips();
          renderStripsPanel();
        });
      }
      for (const delBtn of panel.querySelectorAll("[data-del-wp]")) {
        delBtn.addEventListener("click", () => {
          const idx = Number(delBtn.dataset.delWp);
          if (sel.path.length > 2) {
            sel.path.splice(idx, 1);
            setSaveStatus(true);
            rebuildStrips();
            renderStripsPanel();
          }
        });
      }
      $("#del-strip-btn").addEventListener("click", () => {
        state.config.strips = strips.filter((s) => s.id !== sel.id);
        state.selectedStripId = state.config.strips[0]?.id ?? null;
        setSaveStatus(true);
        rebuildStrips();
        renderStripsPanel();
      });
    }
  }

  function renderLightingPanel() {
    const panel = $("#panel-lighting");
    const L = state.config.lighting;
    const effectList = [
      ["zones", "Per-Strip Zones (Custom Colors)"],
      ["solid", "Solid Color"],
      ["gradient", "Palette Gradient"],
      ["wave", "3D Spatial Wave"],
      ["breathing", "Breathing Pulse"],
      ["comet", "Comet Chase"],
      ["fire", "Warm Embers"],
      ["music", "Music Reactive"],
    ];

    panel.innerHTML = `
      <div class="card">
        <div class="card-title"><span>Room Ambience</span></div>
        <label class="field">Time of Day (${Math.round((L.timeOfDay ?? 0.08) * 100)}% Daylight)
          <input id="lt-tod" type="range" min="0" max="1" step="0.02" value="${L.timeOfDay ?? 0.08}">
        </label>
        <div class="row-field">
          <span>Ceiling Overhead Light</span>
          <input id="lt-over-on" type="checkbox" ${L.overheadOn ? "checked" : ""}>
        </div>
        <label class="field">Overhead Dimmer
          <input id="lt-over-int" type="range" min="0.1" max="1.2" step="0.05" value="${L.overheadIntensity ?? 0.55}">
        </label>
        <div class="row-field">
          <span>Room Lamps (Shelf / Floor)</span>
          <input id="lt-lamp-on" type="checkbox" ${L.lampOn !== false ? "checked" : ""}>
        </div>
        <label class="field">Lamp Dimmer
          <input id="lt-lamp-int" type="range" min="0.1" max="1.5" step="0.05" value="${L.lampIntensity ?? 0.9}">
        </label>
        <label class="field">Camera Exposure (${(L.exposure ?? 1.05).toFixed(2)})
          <input id="lt-exp" type="range" min="0.5" max="1.8" step="0.05" value="${L.exposure ?? 1.05}">
        </label>
      </div>

      <div class="card">
        <div class="card-title"><span>LED Strip Effects</span></div>
        <label class="field">Master LED Brightness (${Math.round((L.stripBrightness ?? 1) * 100)}%)
          <input id="lt-bright" type="range" min="0" max="1.5" step="0.05" value="${L.stripBrightness ?? 1}">
        </label>
        <label class="field">Effect Mode
          <select id="lt-effect">
            ${effectList
              .map(
                ([val, name]) =>
                  `<option value="${val}" ${L.effect === val ? "selected" : ""}>${name}</option>`,
              )
              .join("")}
          </select>
        </label>
        <label class="field">Color Palette
          <select id="lt-palette">
            ${Object.entries(PALETTES)
              .map(
                ([key, p]) =>
                  `<option value="${key}" ${L.palette === key ? "selected" : ""}>${p.name}</option>`,
              )
              .join("")}
          </select>
        </label>
        <label class="field">Effect Speed
          <input id="lt-speed" type="range" min="0.05" max="1.5" step="0.05" value="${L.speed ?? 0.5}">
        </label>
        <label class="field">Beat BPM (${L.audioBpm || 118})
          <input id="lt-bpm" type="range" min="60" max="180" step="1" value="${L.audioBpm || 118}">
        </label>
        <div class="row-field">
          <span>Live Microphone Reactivity</span>
          <button type="button" id="mic-btn" class="btn-chip ${effectsEngine.isMicActive() ? "active" : ""}">
            ${effectsEngine.isMicActive() ? "Mic Active" : "Enable Mic"}
          </button>
        </div>
        <div id="mic-err" class="muted" style="color:var(--danger);"></div>
      </div>
    `;

    $("#lt-tod").addEventListener("input", (e) => {
      L.timeOfDay = Number(e.target.value);
      updateOverheadAndLamps();
      setSaveStatus(true);
    });
    $("#lt-over-on").addEventListener("change", (e) => {
      L.overheadOn = e.target.checked;
      updateOverheadAndLamps();
      setSaveStatus(true);
    });
    $("#lt-over-int").addEventListener("input", (e) => {
      L.overheadIntensity = Number(e.target.value);
      updateOverheadAndLamps();
      setSaveStatus(true);
    });
    $("#lt-lamp-on").addEventListener("change", (e) => {
      L.lampOn = e.target.checked;
      updateOverheadAndLamps();
      setSaveStatus(true);
    });
    $("#lt-lamp-int").addEventListener("input", (e) => {
      L.lampIntensity = Number(e.target.value);
      updateOverheadAndLamps();
      setSaveStatus(true);
    });
    $("#lt-exp").addEventListener("input", (e) => {
      L.exposure = Number(e.target.value);
      setSaveStatus(true);
    });
    $("#lt-bright").addEventListener("input", (e) => {
      L.stripBrightness = Number(e.target.value);
      setSaveStatus(true);
    });
    $("#lt-effect").addEventListener("change", (e) => {
      L.effect = e.target.value;
      setSaveStatus(true);
    });
    $("#lt-palette").addEventListener("change", (e) => {
      L.palette = e.target.value;
      setSaveStatus(true);
    });
    $("#lt-speed").addEventListener("input", (e) => {
      L.speed = Number(e.target.value);
      setSaveStatus(true);
    });
    $("#lt-bpm").addEventListener("input", (e) => {
      L.audioBpm = Number(e.target.value);
      setSaveStatus(true);
    });

    $("#mic-btn").addEventListener("click", async () => {
      $("#mic-err").textContent = "";
      if (effectsEngine.isMicActive()) {
        effectsEngine.disableMic();
        renderLightingPanel();
        return;
      }
      try {
        await effectsEngine.enableMic();
        L.effect = "music";
        renderLightingPanel();
      } catch (err) {
        $("#mic-err").textContent = err.message || "Microphone unavailable.";
      }
    });
  }

  function buildGithubSuggestUrl(item) {
    const cleanEntry = {
      id: item.id,
      label: item.label,
      subtitle: item.subtitle || "",
      category: item.category || "Furniture",
      aesthetics: item.aesthetics || ["minimal"],
      type: item.type,
      w: item.w,
      h: item.h,
      d: item.d,
      y: item.y ?? 0,
      color: item.color || "#2a2e38",
      accent: item.accent || "#6aa4ff",
      wallMounted: Boolean(item.wallMounted),
      ...(item.artStyle ? { artStyle: item.artStyle } : {}),
      ...(item.modelUrl ? { modelUrl: item.modelUrl } : {}),
    };
    const title = encodeURIComponent(`Catalog item suggestion: ${item.label}`);
    const body = encodeURIComponent(
      `Suggesting this item for Sam's Room Studio catalog:\n\n\`\`\`json\n${JSON.stringify(cleanEntry, null, 2)}\n\`\`\`\n`,
    );
    return `https://github.com/blueeyedsharp-prog/sams-room-studio/issues/new?title=${title}&body=${body}`;
  }

  function isInCustomCatalog(id) {
    return state.customCatalog.some((c) => c.id === id);
  }

  function toggleCustomCatalogItem(item) {
    if (isInCustomCatalog(item.id)) {
      state.customCatalog = state.customCatalog.filter((c) => c.id !== item.id);
    } else {
      state.customCatalog = [
        ...state.customCatalog,
        {
          id: item.id,
          label: item.label,
          subtitle: item.subtitle || "",
          category: item.category || "Furniture",
          type: item.type,
          w: item.w,
          h: item.h,
          d: item.d,
          y: item.y ?? 0,
          color: item.color || "#2b2f3a",
          accent: item.accent || "#6aa4ff",
          wallMounted: Boolean(item.wallMounted),
          ...(item.artStyle ? { artStyle: item.artStyle } : {}),
          ...(item.throwColor ? { throwColor: item.throwColor } : {}),
          ...(item.modelUrl ? { modelUrl: item.modelUrl } : {}),
          ...(item.polyhavenId ? { polyhavenId: item.polyhavenId } : {}),
          ...(item.thumbUrl ? { thumbUrl: item.thumbUrl } : {}),
        },
      ];
    }
    saveCustomCatalog(state.customCatalog);
    renderDecorPanel();
  }

  function filterDiscoverItems() {
    const q = (state.discoverQuery || "").trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    return state.discoverItems.filter((item) => {
      if (
        state.discoverAesthetic !== "all" &&
        !(item.aesthetics || []).includes(state.discoverAesthetic)
      ) {
        return false;
      }
      if (state.discoverCategory !== "All" && item.category !== state.discoverCategory) {
        return false;
      }
      if (tokens.length === 0) return true;
      const haystack = [
        item.label,
        item.subtitle,
        item.category,
        item.type,
        ...(item.aesthetics || []),
        ...(item.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    });
  }

  function renderDiscoverResults() {
    const host = $("#discover-results");
    const countEl = $("#discover-count");
    if (!host) return;
    const filtered = filterDiscoverItems();
    if (countEl) {
      countEl.textContent = `${filtered.length} popular item${filtered.length === 1 ? "" : "s"}`;
    }
    const u = unitSuffix();
    if (filtered.length === 0) {
      host.innerHTML = `<div class="muted" style="padding: 8px 2px;">No matching items. Try clearing a filter or searching "shelf", "curtains", "displate", or "lamp".</div>`;
      return;
    }

    host.innerHTML = filtered
      .map((item) => {
        const added = isInCustomCatalog(item.id);
        const shopUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(item.shopQuery || item.label)}`;
        const suggestUrl = buildGithubSuggestUrl(item);
        const dims = `${toUnit(item.w)}×${toUnit(item.h)}×${toUnit(item.d)} ${u}`;
        const aesBadges = (item.aesthetics || [])
          .map((a) => `<span class="badge-tag">${escHtml(a)}</span>`)
          .join("");
        return `
          <div class="discover-card ${added ? "in-catalog" : ""}">
            <div class="discover-head">
              <div class="swatch-pair" title="Primary & Accent colors">
                <span style="background:${escHtml(item.color)}"></span>
                <span style="background:${escHtml(item.accent)}"></span>
              </div>
              <div class="discover-title-col">
                <div class="discover-title">${escHtml(item.label)}</div>
                <div class="discover-sub">${escHtml(item.subtitle || "")}</div>
              </div>
              ${item.priceHint ? `<span class="discover-price">${escHtml(item.priceHint)}</span>` : ""}
            </div>
            <div class="discover-meta">
              <span class="badge-tag">${escHtml(item.category)}</span>
              ${aesBadges}
              <span>• ${dims}</span>
            </div>
            <div class="discover-actions">
              <button type="button" class="${added ? "btn-added" : "btn-primary"}" data-disc-toggle="${escHtml(item.id)}">
                ${added ? "✓ In Catalog" : "+ Add to Catalog"}
              </button>
              <button type="button" class="btn-ghost" data-disc-place="${escHtml(item.id)}">Place Now</button>
              <a class="btn-ghost" href="${shopUrl}" target="_blank" rel="noopener noreferrer">Shop ↗</a>
              <a class="btn-ghost" href="${suggestUrl}" target="_blank" rel="noopener noreferrer" title="Open a pre-filled GitHub Issue to add permanently to repo">Suggest ↗</a>
            </div>
          </div>
        `;
      })
      .join("");

    for (const btn of host.querySelectorAll("[data-disc-toggle]")) {
      btn.addEventListener("click", () => {
        const item = state.discoverItems.find((i) => i.id === btn.dataset.discToggle);
        if (!item) return;
        toggleCustomCatalogItem(item);
        renderDiscoverResults();
      });
    }

    for (const btn of host.querySelectorAll("[data-disc-place]")) {
      btn.addEventListener("click", () => {
        const item = state.discoverItems.find((i) => i.id === btn.dataset.discPlace);
        if (!item) return;
        if (!isInCustomCatalog(item.id)) {
          toggleCustomCatalogItem(item);
          renderDiscoverResults();
        }
        startPlaceMode(item);
      });
    }
  }

  async function ensurePolyhavenModels() {
    if (state.polyhavenModels || state.polyhavenLoading) return;
    state.polyhavenLoading = true;
    state.polyhavenError = "";
    renderPolyhavenResults();
    try {
      const resp = await fetch("https://api.polyhaven.com/assets?t=models");
      if (!resp.ok) throw new Error(`Poly Haven API returned ${resp.status}`);
      const raw = await resp.json();
      const list = [];
      for (const [id, info] of Object.entries(raw)) {
        const cats = (info.categories || []).map((c) => String(c).toLowerCase());
        if (!cats.some((c) => POLYHAVEN_ALLOWED.has(c))) continue;
        const dims = Array.isArray(info.dimensions) ? info.dimensions : [500, 500, 600];
        // Poly Haven dimensions are [width_mm, depth_mm, height_mm]
        const clampM = (mm, fb) =>
          Number(Math.max(0.12, Math.min(2.1, (Number(mm) || fb) / 1000)).toFixed(2));
        const w = clampM(dims[0], 500);
        const d = clampM(dims[1], 500);
        const h = clampM(dims[2], 600);
        const niceName = (info.name || id).replace(/_/g, " ");
        const primaryCat = cats.includes("furniture")
          ? "Furniture"
          : cats.includes("lighting")
            ? "Lighting & Tech"
            : cats.includes("plants")
              ? "Floor & Plants"
              : "Furniture";
        list.push({
          id: `ph-${id}`,
          polyhavenId: id,
          label: niceName,
          subtitle: `Poly Haven CC0 • ${cats.slice(0, 2).join(", ")}`,
          category: primaryCat,
          phCats: cats,
          tags: [...cats, ...(info.tags || []).map((t) => String(t).toLowerCase())],
          downloads: Number(info.download_count) || 0,
          type: "custom_glb",
          thumbUrl: `https://cdn.polyhaven.com/asset_img/thumbs/${encodeURIComponent(id)}.png?width=256`,
          w,
          h,
          d,
          y: 0.0,
          color: "#4a5568",
          accent: "#6aa4ff",
          wallMounted: false,
        });
      }
      list.sort((a, b) => b.downloads - a.downloads);
      state.polyhavenModels = list;
    } catch (err) {
      state.polyhavenError = err.message || "Could not load Poly Haven 3D library.";
    } finally {
      state.polyhavenLoading = false;
      renderPolyhavenResults();
    }
  }

  function renderPolyhavenResults() {
    const host = $("#discover-results");
    const countEl = $("#discover-count");
    if (!host) return;
    if (state.polyhavenLoading) {
      if (countEl) countEl.textContent = "Loading...";
      host.innerHTML = `<div class="muted" style="padding:10px 2px;">Loading 400+ photorealistic CC0 3D models from Poly Haven...</div>`;
      return;
    }
    if (state.polyhavenError) {
      if (countEl) countEl.textContent = "Offline";
      host.innerHTML = `<div class="muted" style="padding:10px 2px; color: var(--danger);">${escHtml(state.polyhavenError)}</div>`;
      return;
    }
    const all = state.polyhavenModels || [];
    const q = (state.polyhavenQuery || "").trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const filtered = all.filter((m) => {
      if (state.polyhavenCategory !== "all" && !m.phCats.includes(state.polyhavenCategory)) {
        return false;
      }
      if (tokens.length === 0) return true;
      const hay = `${m.label} ${m.polyhavenId} ${m.tags.join(" ")}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });

    if (countEl) countEl.textContent = `${filtered.length} CC0 3D models`;
    if (filtered.length === 0) {
      host.innerHTML = `<div class="muted" style="padding:8px 2px;">No Poly Haven models matched "${escHtml(state.polyhavenQuery)}". Try "chair", "lamp", "plant", "table", "clock", or "camera".</div>`;
      return;
    }

    const u = unitSuffix();
    const shown = filtered.slice(0, state.polyhavenLimit);
    host.innerHTML = `
      <div class="ph-grid">
        ${shown
          .map((item) => {
            const added = isInCustomCatalog(item.id);
            const dims = `${toUnit(item.w)}×${toUnit(item.h)} ${u}`;
            return `
              <div class="ph-card ${added ? "in-catalog" : ""}">
                <img class="ph-thumb" src="${escHtml(item.thumbUrl)}" alt="${escHtml(item.label)}" loading="lazy" />
                <div class="ph-name" title="${escHtml(item.label)}">${escHtml(item.label)}</div>
                <div class="ph-dims">${dims}</div>
                <div class="ph-actions">
                  <button type="button" class="${added ? "btn-added" : "btn-primary"}" data-ph-toggle="${escHtml(item.id)}">
                    ${added ? "✓ Saved" : "+ Catalog"}
                  </button>
                  <button type="button" class="btn-ghost" data-ph-place="${escHtml(item.id)}">Place 3D</button>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
      ${
        filtered.length > shown.length
          ? `<button type="button" id="ph-load-more" class="btn-ghost" style="width:100%; margin-top:6px;">Load More (${filtered.length - shown.length} remaining)</button>`
          : ""
      }
    `;

    for (const btn of host.querySelectorAll("[data-ph-toggle]")) {
      btn.addEventListener("click", () => {
        const item = all.find((i) => i.id === btn.dataset.phToggle);
        if (!item) return;
        toggleCustomCatalogItem(item);
        renderPolyhavenResults();
      });
    }
    for (const btn of host.querySelectorAll("[data-ph-place]")) {
      btn.addEventListener("click", () => {
        const item = all.find((i) => i.id === btn.dataset.phPlace);
        if (!item) return;
        if (!isInCustomCatalog(item.id)) {
          toggleCustomCatalogItem(item);
          renderPolyhavenResults();
        }
        startPlaceMode(item);
      });
    }
    $("#ph-load-more")?.addEventListener("click", () => {
      state.polyhavenLimit += 24;
      renderPolyhavenResults();
    });
  }

  function renderDiscoverPanel() {
    const panel = $("#panel-discover");
    if (!panel) return;
    const presetMatch = PRESET_TO_AESTHETIC[state.activePreset] || null;
    const isPh = state.discoverMode === "polyhaven";

    panel.innerHTML = `
      <div class="card">
        <div class="card-title">
          <span>Discover Furniture &amp; 3D Models</span>
          <span id="discover-count" class="muted"></span>
        </div>
        <div class="source-switch">
          <button type="button" class="source-btn ${!isPh ? "active" : ""}" data-disc-mode="curated">Curated Picks (${state.discoverItems.length})</button>
          <button type="button" class="source-btn ${isPh ? "active" : ""}" data-disc-mode="polyhaven">Live 3D Library (400+)</button>
        </div>
        ${
          !isPh
            ? `
          <div class="muted">
            Search shelves, curtains, lamps, rugs &amp; wall art by vibe, add favorites to your catalog, or place them directly in 3D.
          </div>
          <input
            id="discover-search"
            type="search"
            class="discover-search"
            placeholder="Search shelves, curtains, IKEA, cyberpunk, F1, rug..."
            value="${escHtml(state.discoverQuery)}"
          />
          <div class="chip-row">
            ${presetMatch ? `<button type="button" id="match-preset-vibe" class="kelvin-chip">Match Active Preset (${escHtml(presetMatch)})</button>` : ""}
            <button type="button" id="clear-discover-filters" class="kelvin-chip">Reset Filters</button>
          </div>
          <div class="muted" style="margin-top:2px;">Aesthetic</div>
          <div class="filter-pills">
            ${DISCOVER_AESTHETICS.map(
              ([key, label]) =>
                `<button type="button" class="pill-chip ${state.discoverAesthetic === key ? "active" : ""}" data-disc-aes="${key}">${label}</button>`,
            ).join("")}
          </div>
          <div class="muted" style="margin-top:2px;">Category</div>
          <div class="filter-pills">
            ${DISCOVER_CATEGORIES.map(
              (cat) =>
                `<button type="button" class="pill-chip ${state.discoverCategory === cat ? "active" : ""}" data-disc-cat="${cat}">${cat}</button>`,
            ).join("")}
          </div>
        `
            : `
          <div class="muted">
            Live photorealistic CC0 3D models streamed directly from <strong>Poly Haven</strong> — click <strong>Place 3D</strong> to drop any item straight into your room!
          </div>
          <input
            id="ph-search"
            type="search"
            class="discover-search"
            placeholder="Search 400+ 3D models: chair, lamp, sofa, plant, table..."
            value="${escHtml(state.polyhavenQuery)}"
          />
          <div class="filter-pills">
            ${POLYHAVEN_CATEGORIES.map(
              ([key, label]) =>
                `<button type="button" class="pill-chip ${state.polyhavenCategory === key ? "active" : ""}" data-ph-cat="${key}">${label}</button>`,
            ).join("")}
          </div>
        `
        }
      </div>

      <div id="discover-results" class="discover-list"></div>

      <div class="card">
        <div class="card-title"><span>Add Custom .glb URL to Catalog</span></div>
        <div class="muted">Paste any public CORS-enabled .glb link (Poly Pizza, GitHub raw, etc.) to add a custom 3D model to your catalog.</div>
        <label class="field">Item Name
          <input id="glb-url-name" type="text" placeholder="e.g. Cyberpunk Katana Stand" />
        </label>
        <label class="field">Direct .glb URL
          <input id="glb-url-href" type="url" placeholder="https://.../model.glb" />
        </label>
        <div class="row-3">
          <label class="field">W (m)<input id="glb-url-w" type="number" step="0.05" min="0.05" value="0.6" /></label>
          <label class="field">H (m)<input id="glb-url-h" type="number" step="0.05" min="0.05" value="0.8" /></label>
          <label class="field">D (m)<input id="glb-url-d" type="number" step="0.05" min="0.05" value="0.4" /></label>
        </div>
        <label class="check-row">
          <input id="glb-url-wall" type="checkbox" />
          <span>Wall-mounted item</span>
        </label>
        <button type="button" id="glb-url-add-btn" class="btn-primary" style="width:100%;">+ Add 3D Model to My Catalog</button>
        <div id="glb-url-msg" class="muted"></div>
      </div>
    `;

    for (const btn of panel.querySelectorAll("[data-disc-mode]")) {
      btn.addEventListener("click", () => {
        state.discoverMode = btn.dataset.discMode;
        renderDiscoverPanel();
      });
    }

    if (!isPh) {
      $("#discover-search")?.addEventListener("input", (e) => {
        state.discoverQuery = e.target.value;
        renderDiscoverResults();
      });

      $("#match-preset-vibe")?.addEventListener("click", () => {
        state.discoverAesthetic = presetMatch || "all";
        renderDiscoverPanel();
      });

      $("#clear-discover-filters")?.addEventListener("click", () => {
        state.discoverQuery = "";
        state.discoverAesthetic = "all";
        state.discoverCategory = "All";
        renderDiscoverPanel();
      });

      for (const btn of panel.querySelectorAll("[data-disc-aes]")) {
        btn.addEventListener("click", () => {
          state.discoverAesthetic = btn.dataset.discAes;
          renderDiscoverPanel();
        });
      }

      for (const btn of panel.querySelectorAll("[data-disc-cat]")) {
        btn.addEventListener("click", () => {
          state.discoverCategory = btn.dataset.discCat;
          renderDiscoverPanel();
        });
      }
    } else {
      $("#ph-search")?.addEventListener("input", (e) => {
        state.polyhavenQuery = e.target.value;
        state.polyhavenLimit = 24;
        renderPolyhavenResults();
      });

      for (const btn of panel.querySelectorAll("[data-ph-cat]")) {
        btn.addEventListener("click", () => {
          state.polyhavenCategory = btn.dataset.phCat;
          state.polyhavenLimit = 24;
          renderDiscoverPanel();
        });
      }
    }

    $("#glb-url-add-btn").addEventListener("click", () => {
      const label = ($("#glb-url-name").value || "").trim();
      const modelUrl = ($("#glb-url-href").value || "").trim();
      const msg = $("#glb-url-msg");
      if (!label || !/^https?:\/\//i.test(modelUrl)) {
        msg.textContent = "Enter a name and a valid https:// .glb URL.";
        return;
      }
      const w = Math.max(0.05, Number($("#glb-url-w").value) || 0.6);
      const h = Math.max(0.05, Number($("#glb-url-h").value) || 0.8);
      const d = Math.max(0.05, Number($("#glb-url-d").value) || 0.4);
      const wallMounted = Boolean($("#glb-url-wall").checked);
      const customEntry = {
        id: `custom-glb-${Date.now().toString(36)}`,
        label,
        subtitle: "Custom .glb URL model",
        category: "Furniture",
        type: "custom_glb",
        modelUrl,
        w,
        h,
        d,
        y: wallMounted ? 1.45 : 0.0,
        color: "#6aa4ff",
        accent: "#00f0ff",
        wallMounted,
      };
      toggleCustomCatalogItem(customEntry);
      msg.textContent = `Added "${label}" to My Catalog! Placing now...`;
      $("#glb-url-name").value = "";
      $("#glb-url-href").value = "";
      startPlaceMode(customEntry);
    });

    if (isPh) {
      if (!state.polyhavenModels) ensurePolyhavenModels();
      else renderPolyhavenResults();
    } else {
      renderDiscoverResults();
    }
  }

  function renderAllPanels() {
    renderRoomPanel();
    renderDecorPanel();
    renderDiscoverPanel();
    renderStripsPanel();
    renderLightingPanel();
  }

  async function saveConfig() {
    if (!state.isLocalServer) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.config));
        setSaveStatus(false, "Saved in browser");
      } catch (err) {
        setSaveStatus(true, "Browser save failed");
        console.error(err);
      }
      return;
    }

    setSaveStatus(false, "Saving...");
    try {
      const res = await fetch("./api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state.config),
      });
      if (!res.ok) throw new Error(await res.text());
      setSaveStatus(false, "Saved");
    } catch (err) {
      setSaveStatus(true, "Save failed");
      console.error(err);
    }
  }

  async function openExportModal() {
    if (state.dirty) await saveConfig();
    const data = state.isLocalServer
      ? await fetch("./api/export-wled").then((r) => r.json())
      : buildClientWledExport(state.config);
    const sum = data.wledSummary || {};
    $("#export-summary").innerHTML = `
      <span class="status-pill">${sum.activeLeds || 0} active LEDs</span>
      <span class="status-pill">${sum.estimatedTypicalAmps || 0}A typical / ${sum.estimatedPeakAmps || 0}A peak @5V</span>
      <span class="status-pill">WLED limiter: ${sum.recommendedMaxBrightnessCurrentLimitMa || 0} mA</span>
    `;
    $("#export-json").textContent = JSON.stringify(data, null, 2);
    $("#export-modal").showModal();
  }

  // Floating 3D selection & delete / undo bar bindings
  $("#sel-bar-rot")?.addEventListener("click", rotateSelected90);
  $("#sel-bar-dup")?.addEventListener("click", duplicateSelectedItem);
  $("#sel-bar-del")?.addEventListener("click", () => deleteItemById(state.selectedItemId));
  $("#sel-bar-clear")?.addEventListener("click", () => {
    state.selectedItemId = null;
    updateSelectionBox();
    renderDecorPanel();
  });
  $("#undo-del-btn")?.addEventListener("click", undoLastDelete);

  // Top bar bindings
  for (const tabBtn of document.querySelectorAll(".tab")) {
    tabBtn.addEventListener("click", () => switchTab(tabBtn.dataset.tab));
  }

  for (const viewBtn of document.querySelectorAll("#camera-presets button")) {
    viewBtn.addEventListener("click", () => setView(viewBtn.dataset.view));
  }

  $("#draw-strip-btn").addEventListener("click", () => setDrawMode(!state.drawMode));
  $("#draw-undo-btn").addEventListener("click", () => {
    if (state.drawPoints.length > 0) {
      state.drawPoints.pop();
      updateDrawPreview();
    }
  });
  $("#draw-finish-btn").addEventListener("click", finishDrawStrip);
  $("#draw-cancel-btn").addEventListener("click", () => setDrawMode(false));

  $("#place-center-btn").addEventListener("click", () => {
    if (!state.placeDef) return;
    const def = state.placeDef;
    const pos = getSpawnTransform(def, state.config.room);
    stopPlaceMode();
    spawnItemAt(def, pos);
  });
  $("#place-cancel-btn").addEventListener("click", stopPlaceMode);

  // Drag-and-drop images or .glb models directly onto the 3D viewport
  let dragDepth = 0;
  viewport.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragDepth++;
    $("#drop-overlay").classList.remove("hidden");
  });
  viewport.addEventListener("dragover", (e) => {
    e.preventDefault();
  });
  viewport.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) $("#drop-overlay").classList.add("hidden");
  });
  viewport.addEventListener("drop", async (e) => {
    e.preventDefault();
    dragDepth = 0;
    $("#drop-overlay").classList.add("hidden");
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".glb")) {
      await processUploadedGlb(file);
    } else if (/\.(png|jpe?g|webp)$/.test(lower) || file.type.startsWith("image/")) {
      await processUploadedImage(file, state.uploadTarget || "poster");
    }
  });

  $("#handles-btn").addEventListener("click", () => {
    state.showHandles = !state.showHandles;
    $("#handles-btn").classList.toggle("active", state.showHandles);
    rebuildStripHandles();
  });

  $("#walk-btn").addEventListener("click", () => toggleWalk());
  $("#quality-btn").addEventListener("click", () => {
    state.cinema = !state.cinema;
    $("#quality-btn").textContent = state.cinema ? "Cinema" : "Fast";
    resize();
  });

  const syncUnitsBtn = () => {
    $("#units-btn").textContent = state.config.room.units === "ft" ? "ft" : "m";
  };
  syncUnitsBtn();

  $("#units-btn").addEventListener("click", () => {
    state.config.room.units = state.config.room.units === "ft" ? "m" : "ft";
    syncUnitsBtn();
    setSaveStatus(true);
    renderRoomPanel();
    renderDecorPanel();
    renderDiscoverPanel();
    renderStripsPanel();
  });

  async function applyPreset(presetKey) {
    let nextConfig;
    let label;
    if (presetKey !== "current" && state.presets[presetKey]?.config) {
      nextConfig = structuredClone(state.presets[presetKey].config);
      label = `Preset: ${state.presets[presetKey].name}`;
    } else {
      presetKey = "current";
      const res = await fetch("./room-config.json");
      nextConfig = await res.json();
      label = "Current Room";
    }
    state.config = nextConfig;
    state.activePreset = presetKey;
    state.selectedItemId = state.config.items[0]?.id ?? null;
    state.selectedStripId = state.config.strips[0]?.id ?? null;

    const url = new URL(window.location.href);
    url.hash = "";
    if (presetKey === "current") url.searchParams.delete("preset");
    else url.searchParams.set("preset", presetKey);
    window.history.replaceState(null, "", url.toString());

    const selEl = $("#preset-select");
    if (selEl) selEl.value = presetKey;
    syncUnitsBtn();
    rebuildRoom();
    rebuildItems();
    rebuildStrips();
    renderAllPanels();
    setSaveStatus(false, label);
  }

  $("#preset-select")?.addEventListener("change", (e) => {
    applyPreset(e.target.value);
  });

  $("#share-btn").addEventListener("click", async () => {
    const btn = $("#share-btn");
    const { hash, strippedLocalAssets } = await encodeConfigForUrl(state.config);
    window.history.replaceState(null, "", "#" + hash);
    try {
      await navigator.clipboard.writeText(window.location.href);
      btn.textContent = strippedLocalAssets ? "Copied (no uploads)" : "Link Copied!";
    } catch {
      btn.textContent = "URL Updated!";
    }
    setTimeout(() => (btn.textContent = "Share Link"), 2200);
  });

  $("#save-btn").addEventListener("click", saveConfig);
  $("#reset-btn").addEventListener("click", async () => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    if (state.isLocalServer) {
      state.config = await fetch("./api/config").then((r) => r.json());
      setSaveStatus(false, "Saved");
    } else {
      localStorage.removeItem(STORAGE_KEY);
      state.config = await fetch("./room-config.json").then((r) => r.json());
      setSaveStatus(false, "Sandbox mode");
    }
    state.selectedItemId = state.config.items[0]?.id ?? null;
    state.selectedStripId = state.config.strips[0]?.id ?? null;
    syncUnitsBtn();
    rebuildRoom();
    rebuildItems();
    rebuildStrips();
    renderAllPanels();
  });

  $("#toggle-drawer-btn").addEventListener("click", () => {
    $("#drawer").classList.toggle("collapsed");
  });

  $("#close-modal-btn").addEventListener("click", () => $("#export-modal").close());
  $("#copy-export-btn").addEventListener("click", async () => {
    await navigator.clipboard.writeText($("#export-json").textContent);
    $("#copy-export-btn").textContent = "Copied!";
    setTimeout(() => ($("#copy-export-btn").textContent = "Copy JSON"), 1400);
  });
  $("#download-export-btn").addEventListener("click", () => {
    const blob = new Blob([$("#export-json").textContent], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sams-room-wled.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  // Initial build + compile shaders
  rebuildRoom();
  rebuildItems();
  rebuildStrips();
  renderAllPanels();
  const initialTab = new URLSearchParams(window.location.search).get("tab");
  if (initialTab && document.querySelector(`.tab[data-tab="${initialTab}"]`)) {
    switchTab(initialTab);
  }
  setView("doorway");

  await renderOptics.prepare();
  $("#veil").classList.add("hidden");

  let lastTime = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.walkMode) {
      stepWalk(dt);
    } else {
      orbit.update();
    }

    effectsEngine.renderFrame(
      frameBytes,
      lightingEngine.getStrips(),
      lightingEngine.getTotalLeds(),
      now / 1000,
      state.config.lighting,
    );
    lightingEngine.updateFrame(
      frameBytes,
      state.config.lighting.stripBrightness ?? 1.0,
    );

    renderOptics(
      state.config.lighting.exposure ?? 1.05,
      1.0,
      state.cinema,
    );
  }
  requestAnimationFrame(tick);
}

init().catch((err) => {
  console.error(err);
  const veil = $("#veil");
  if (veil) {
    veil.innerHTML = `<div style="color:#f06565;padding:20px;max-width:460px;text-align:center;">
      <strong>Failed to initialize 3D studio</strong><br><br>${err.message || err}
    </div>`;
  }
});
