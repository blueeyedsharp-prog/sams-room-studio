// Scanned 1:1 LiDAR room shell + parametric fallback + high-fidelity furniture
// and decor catalog tailored to Sam's room photos and RoomPlan scan.
import * as T from "./three.js";
import { mapped, random } from "./surfaces.js";

const { RoundedBoxGeometry } = T;

export const CATALOG = [
  // Furniture
  {
    type: "bed",
    category: "Furniture",
    label: "Bed",
    w: 1.1,
    h: 0.96,
    d: 1.98,
    y: 0,
    color: "#be1d29",
    accent: "#1c1e24",
    wallMounted: false,
  },
  {
    type: "desk",
    category: "Furniture",
    label: "PC Desk Setup",
    w: 1.37,
    h: 0.77,
    d: 0.69,
    y: 0,
    color: "#2f231c",
    accent: "#1d1f26",
    wallMounted: false,
  },
  {
    type: "chair",
    category: "Furniture",
    label: "Gaming Chair",
    w: 0.64,
    h: 1.18,
    d: 0.64,
    y: 0,
    color: "#1b1d22",
    accent: "#d1a44f",
    wallMounted: false,
  },
  {
    type: "nightstand",
    category: "Furniture",
    label: "Nightstand",
    w: 0.45,
    h: 0.68,
    d: 0.36,
    y: 0,
    color: "#c49456",
    accent: "#a87743",
    wallMounted: false,
  },
  {
    type: "dresser",
    category: "Furniture",
    label: "Dresser",
    w: 0.68,
    h: 1.13,
    d: 0.48,
    y: 0,
    color: "#35211a",
    accent: "#9e7c4d",
    wallMounted: false,
  },
  {
    type: "bookshelf",
    category: "Furniture",
    label: "Bookshelf",
    w: 0.84,
    h: 1.8,
    d: 0.34,
    y: 0,
    color: "#6b4a35",
    accent: "#282a32",
    wallMounted: false,
  },
  {
    type: "beanbag",
    category: "Furniture",
    label: "Lounge Beanbag",
    w: 0.86,
    h: 0.68,
    d: 0.86,
    y: 0,
    color: "#b45e3e",
    accent: "#dfd6c9",
    wallMounted: false,
  },
  {
    type: "side_table",
    category: "Furniture",
    label: "Side Table",
    w: 0.48,
    h: 0.52,
    d: 0.48,
    y: 0,
    color: "#2c2b31",
    accent: "#c89f6e",
    wallMounted: false,
  },
  {
    type: "cube_shelf",
    category: "Furniture",
    label: "Cube Shelf (2x4)",
    w: 0.78,
    h: 1.46,
    d: 0.38,
    y: 0,
    color: "#e6e1d8",
    accent: "#3b566e",
    wallMounted: false,
  },
  {
    type: "standing_mirror",
    category: "Furniture",
    label: "Full-Length Mirror",
    w: 0.56,
    h: 1.68,
    d: 0.05,
    y: 0,
    color: "#1e2026",
    accent: "#c5cfdc",
    wallMounted: false,
  },
  {
    type: "mini_fridge",
    category: "Furniture",
    label: "Mini Fridge",
    w: 0.48,
    h: 0.82,
    d: 0.5,
    y: 0,
    color: "#181a20",
    accent: "#363a45",
    wallMounted: false,
  },

  {
    type: "turntable_stand",
    category: "Furniture",
    label: "Record Player Console",
    w: 0.72,
    h: 0.78,
    d: 0.38,
    y: 0.0,
    color: "#785035",
    accent: "#1e2026",
    wallMounted: false,
  },
  {
    type: "wall_shelf_unit",
    category: "Furniture",
    label: "Ladder Bookshelf",
    w: 0.6,
    h: 1.72,
    d: 0.34,
    y: 0.0,
    color: "#7a5236",
    accent: "#22252c",
    wallMounted: false,
  },
  {
    type: "display_shelf",
    category: "Furniture",
    label: "LED Display Shelf",
    w: 0.64,
    h: 1.86,
    d: 0.36,
    y: 0.0,
    color: "#6e4c34",
    accent: "#ffbe73",
    wallMounted: false,
  },
  {
    type: "accent_chair",
    category: "Furniture",
    label: "Lounge Accent Chair",
    w: 0.68,
    h: 0.78,
    d: 0.7,
    y: 0.0,
    color: "#c99a64",
    accent: "#5e7562",
    wallMounted: false,
  },
  {
    type: "ottoman",
    category: "Furniture",
    label: "Storage Ottoman",
    w: 0.46,
    h: 0.42,
    d: 0.46,
    y: 0.0,
    color: "#2d323e",
    accent: "#181a20",
    wallMounted: false,
  },
  {
    type: "collector_cabinet",
    category: "Furniture",
    label: "Glass LED Showcase",
    w: 0.78,
    h: 1.68,
    d: 0.38,
    y: 0.0,
    color: "#181a22",
    accent: "#00e5ff",
    wallMounted: false,
  },
  {
    type: "round_coffee_table",
    category: "Furniture",
    label: "Round Coffee Table",
    w: 0.76,
    h: 0.38,
    d: 0.76,
    y: 0.0,
    color: "#6e4b34",
    accent: "#181a22",
    wallMounted: false,
  },
  {
    type: "lounge_sofa",
    category: "Furniture",
    label: "Compact Loveseat",
    w: 1.36,
    h: 0.78,
    d: 0.76,
    y: 0.0,
    color: "#2a2e3a",
    accent: "#e06d44",
    wallMounted: false,
  },
  {
    type: "synth_rack",
    category: "Furniture",
    label: "Synth & Audio Rack",
    w: 0.78,
    h: 0.92,
    d: 0.42,
    y: 0.0,
    color: "#181a22",
    accent: "#00e5ff",
    wallMounted: false,
  },
  {
    type: "arcade_cab",
    category: "Furniture",
    label: "Mini Arcade Cabinet",
    w: 0.56,
    h: 1.54,
    d: 0.56,
    y: 0.0,
    color: "#181a24",
    accent: "#ff2a85",
    wallMounted: false,
  },

  // Wall Decor
  {
    type: "road_sign",
    category: "Wall Decor",
    label: "Road Work Sign",
    w: 1.18,
    h: 1.18,
    d: 0.04,
    y: 0.0,
    color: "#ea520c",
    accent: "#161618",
    wallMounted: true,
  },
  {
    type: "poster",
    category: "Wall Decor",
    label: "Framed Poster",
    w: 0.46,
    h: 0.64,
    d: 0.03,
    y: 1.48,
    color: "#1e2027",
    accent: "#4d7894",
    wallMounted: true,
  },
  {
    type: "displate",
    category: "Wall Decor",
    label: "Metal Displate",
    w: 0.45,
    h: 0.675,
    d: 0.012,
    y: 1.54,
    color: "#22252e",
    accent: "#e12d2d",
    wallMounted: true,
  },
  {
    type: "album_grid",
    category: "Wall Decor",
    label: "Vinyl Album Grid",
    w: 1.0,
    h: 1.0,
    d: 0.03,
    y: 1.48,
    color: "#1b1c22",
    accent: "#e48952",
    wallMounted: true,
  },
  {
    type: "floating_shelf",
    category: "Wall Decor",
    label: "Floating Shelf",
    w: 0.9,
    h: 0.22,
    d: 0.22,
    y: 1.48,
    color: "#8f6142",
    accent: "#345946",
    wallMounted: true,
  },
  {
    type: "wood_slats",
    category: "Wall Decor",
    label: "Acoustic Wood Slats",
    w: 1.15,
    h: 2.1,
    d: 0.04,
    y: 0.0,
    color: "#6b4730",
    accent: "#1f2026",
    wallMounted: true,
  },
  {
    type: "pegboard",
    category: "Wall Decor",
    label: "Wall Pegboard",
    w: 0.82,
    h: 0.56,
    d: 0.04,
    y: 1.32,
    color: "#2b2e38",
    accent: "#d5aa72",
    wallMounted: true,
  },
  {
    type: "mirror",
    category: "Wall Decor",
    label: "Wall Mirror",
    w: 0.58,
    h: 1.42,
    d: 0.03,
    y: 0.38,
    color: "#25272e",
    accent: "#bcc6d4",
    wallMounted: true,
  },
  {
    type: "curtains",
    category: "Wall Decor",
    label: "Curtains",
    w: 1.75,
    h: 2.05,
    d: 0.14,
    y: 0.16,
    color: "#d9cfc2",
    accent: "#2d2f36",
    wallMounted: true,
  },
  {
    type: "tapestry",
    category: "Wall Decor",
    label: "Wall Tapestry",
    w: 1.4,
    h: 1.0,
    d: 0.02,
    y: 1.2,
    color: "#3d5364",
    accent: "#df9b62",
    wallMounted: true,
  },
  {
    type: "neon_sign",
    category: "Wall Decor",
    label: "Neon Wall Sign",
    w: 0.72,
    h: 0.34,
    d: 0.03,
    y: 1.52,
    color: "#ff4db8",
    accent: "#38d9ff",
    wallMounted: true,
  },
  {
    type: "hex_panels",
    category: "Wall Decor",
    label: "Hex Light Panels",
    w: 0.92,
    h: 0.78,
    d: 0.025,
    y: 1.5,
    color: "#5ce1ff",
    accent: "#8f5bff",
    wallMounted: true,
  },
  {
    type: "hanging_vines",
    category: "Wall Decor",
    label: "Hanging Wall Vines",
    w: 0.95,
    h: 1.15,
    d: 0.08,
    y: 1.75,
    color: "#3f7d47",
    accent: "#6e4d37",
    wallMounted: true,
  },
  {
    type: "wall_clock",
    category: "Wall Decor",
    label: "Wall Clock",
    w: 0.34,
    h: 0.34,
    d: 0.035,
    y: 1.68,
    color: "#1e2026",
    accent: "#d5ab6a",
    wallMounted: true,
  },
  {
    type: "soundbar_tv",
    category: "Wall Decor",
    label: "Wall-Mounted TV",
    w: 0.96,
    h: 0.56,
    d: 0.045,
    y: 1.44,
    color: "#151820",
    accent: "#2e78b8",
    wallMounted: true,
  },
  {
    type: "display_case",
    category: "Wall Decor",
    label: "F1 & Model Display Case",
    w: 0.68,
    h: 0.46,
    d: 0.14,
    y: 1.56,
    color: "#252124",
    accent: "#e12d2d",
    wallMounted: true,
  },
  {
    type: "wall_planter",
    category: "Wall Decor",
    label: "Hanging Planter Shelf",
    w: 0.6,
    h: 0.4,
    d: 0.15,
    y: 1.62,
    color: "#437d4c",
    accent: "#8c6142",
    wallMounted: true,
  },
  {
    type: "tcg_frame",
    category: "Wall Decor",
    label: "Graded TCG Card Frame",
    w: 0.62,
    h: 0.5,
    d: 0.045,
    y: 1.52,
    color: "#14161e",
    accent: "#eab308",
    wallMounted: true,
  },
  {
    type: "f1_shelf",
    category: "Wall Decor",
    label: "F1 Motorsport Shelf",
    w: 0.76,
    h: 0.24,
    d: 0.22,
    y: 1.54,
    color: "#181b22",
    accent: "#00d2be",
    wallMounted: true,
  },
  {
    type: "layered_curtains",
    category: "Wall Decor",
    label: "Layered Pleated Curtains",
    w: 1.84,
    h: 2.05,
    d: 0.16,
    y: 0.16,
    color: "#232734",
    accent: "#181a22",
    wallMounted: true,
  },
  {
    type: "katana_rack",
    category: "Wall Decor",
    label: "Neon Display Blade Rack",
    w: 0.86,
    h: 0.48,
    d: 0.12,
    y: 1.54,
    color: "#14161e",
    accent: "#ff2a85",
    wallMounted: true,
  },

  // Lighting & Tech
  {
    type: "floor_lamp",
    category: "Lighting & Tech",
    label: "Floor Lamp",
    w: 0.34,
    h: 1.65,
    d: 0.34,
    y: 0.0,
    color: "#2a2c34",
    accent: "#f3e6cf",
    wallMounted: false,
  },
  {
    type: "desk_lamp",
    category: "Lighting & Tech",
    label: "Accent Lamp",
    w: 0.14,
    h: 0.3,
    d: 0.14,
    y: 0.77,
    color: "#eae5de",
    accent: "#ff639b",
    wallMounted: false,
  },
  {
    type: "speaker_stand",
    category: "Lighting & Tech",
    label: "Monitor Speaker",
    w: 0.3,
    h: 1.02,
    d: 0.3,
    y: 0.0,
    color: "#25272e",
    accent: "#c59862",
    wallMounted: false,
  },
  {
    type: "sunset_lamp",
    category: "Lighting & Tech",
    label: "Sunset Projection Lamp",
    w: 0.16,
    h: 0.32,
    d: 0.16,
    y: 0.68,
    color: "#23252c",
    accent: "#ff7e3a",
    wallMounted: false,
  },
  {
    type: "lava_lamp",
    category: "Lighting & Tech",
    label: "Plasma / Lava Lamp",
    w: 0.14,
    h: 0.38,
    d: 0.14,
    y: 0.82,
    color: "#252832",
    accent: "#00d4ff",
    wallMounted: false,
  },
  {
    type: "desk_led_clock",
    category: "Lighting & Tech",
    label: "Digital Matrix Clock",
    w: 0.24,
    h: 0.11,
    d: 0.055,
    y: 0.68,
    color: "#1a1c22",
    accent: "#5ce1ff",
    wallMounted: false,
  },

  // Floor & Plants
  {
    type: "rug",
    category: "Floor & Plants",
    label: "Area Rug",
    w: 2.2,
    h: 0.015,
    d: 2.5,
    y: 0.0,
    color: "#8c2b31",
    accent: "#d8c7a8",
    wallMounted: false,
  },
  {
    type: "tall_plant",
    category: "Floor & Plants",
    label: "Tall Plant",
    w: 0.45,
    h: 1.38,
    d: 0.45,
    y: 0.0,
    color: "#3d6b47",
    accent: "#d9cfc1",
    wallMounted: false,
  },
  {
    type: "small_plant",
    category: "Floor & Plants",
    label: "Potted Plant",
    w: 0.26,
    h: 0.44,
    d: 0.26,
    y: 0.0,
    color: "#43774e",
    accent: "#cf9d78",
    wallMounted: false,
  },
  {
    type: "plant_stand",
    category: "Floor & Plants",
    label: "Tiered Plant Stand",
    w: 0.48,
    h: 0.96,
    d: 0.48,
    y: 0.0,
    color: "#3f744a",
    accent: "#8c6040",
    wallMounted: false,
  },
  {
    type: "floor_cushion",
    category: "Floor & Plants",
    label: "Woven Floor Pouf",
    w: 0.54,
    h: 0.24,
    d: 0.54,
    y: 0.0,
    color: "#d7c9b4",
    accent: "#8c6a50",
    wallMounted: false,
  },
  {
    type: "portable_ac",
    category: "Floor & Plants",
    label: "Portable AC",
    w: 0.4,
    h: 0.76,
    d: 0.35,
    y: 0.0,
    color: "#15161b",
    accent: "#2d303a",
    wallMounted: false,
  },
  {
    type: "air_purifier",
    category: "Floor & Plants",
    label: "Air Purifier",
    w: 0.24,
    h: 0.42,
    d: 0.24,
    y: 0.0,
    color: "#eceae6",
    accent: "#4ca6ff",
    wallMounted: false,
  },
  {
    type: "backpack",
    category: "Floor & Plants",
    label: "Backpack",
    w: 0.34,
    h: 0.46,
    d: 0.22,
    y: 0.0,
    color: "#1b1d22",
    accent: "#2d6ea8",
    wallMounted: false,
  },
  {
    type: "guitar_stand",
    category: "Floor & Plants",
    label: "Guitar on Stand",
    w: 0.42,
    h: 1.05,
    d: 0.36,
    y: 0.0,
    color: "#8f2626",
    accent: "#1e2026",
    wallMounted: false,
  },
  {
    type: "bonsai_stand",
    category: "Floor & Plants",
    label: "Halo Bonsai Stand",
    w: 0.46,
    h: 0.98,
    d: 0.46,
    y: 0.0,
    color: "#6e4b34",
    accent: "#ffcf86",
    wallMounted: false,
  },
];

const artCache = new Map();
const customImageCache = new Map();
const glbTemplateCache = new Map();
const polyhavenTemplateCache = new Map();
let sharedGltfLoader = null;

function loadCachedGlb(url) {
  if (!glbTemplateCache.has(url)) {
    if (!sharedGltfLoader) sharedGltfLoader = new T.GLTFLoader();
    glbTemplateCache.set(
      url,
      new Promise((resolve, reject) => {
        sharedGltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
      }),
    );
  }
  return glbTemplateCache.get(url);
}

function loadPolyhavenModel(polyhavenId) {
  if (!polyhavenTemplateCache.has(polyhavenId)) {
    if (!sharedGltfLoader) sharedGltfLoader = new T.GLTFLoader();
    const promise = (async () => {
      const filesResp = await fetch(`https://api.polyhaven.com/files/${encodeURIComponent(polyhavenId)}`);
      if (!filesResp.ok) throw new Error(`Poly Haven files lookup failed (${filesResp.status})`);
      const files = await filesResp.json();
      const gltfSection = files.gltf || {};
      const resObj = gltfSection["1k"]?.gltf || gltfSection["2k"]?.gltf || Object.values(gltfSection)[0]?.gltf;
      if (!resObj?.url) throw new Error(`No glTF available for ${polyhavenId}`);
      const includeMap = resObj.include || {};
      const gltfResp = await fetch(resObj.url);
      if (!gltfResp.ok) throw new Error(`Poly Haven glTF download failed (${gltfResp.status})`);
      const gltfJson = await gltfResp.json();
      const remapUri = (uri) => {
        if (!uri || /^https?:|^data:/i.test(uri)) return uri;
        if (includeMap[uri]?.url) return includeMap[uri].url;
        const clean = uri.replace(/^\.\//, "");
        if (includeMap[clean]?.url) return includeMap[clean].url;
        const baseName = clean.split("/").pop();
        for (const [k, v] of Object.entries(includeMap)) {
          if (k.endsWith(baseName) && v?.url) return v.url;
        }
        return uri;
      };
      if (Array.isArray(gltfJson.buffers)) {
        for (const b of gltfJson.buffers) {
          if (b.uri) b.uri = remapUri(b.uri);
        }
      }
      if (Array.isArray(gltfJson.images)) {
        for (const im of gltfJson.images) {
          if (im.uri) im.uri = remapUri(im.uri);
        }
      }
      return await new Promise((resolve, reject) => {
        sharedGltfLoader.parse(JSON.stringify(gltfJson), "", (gltf) => resolve(gltf.scene), reject);
      });
    })();
    polyhavenTemplateCache.set(polyhavenId, promise);
  }
  return polyhavenTemplateCache.get(polyhavenId);
}

function attachBlenderGlb(
  g,
  fallbackGroup,
  url,
  scaleVec,
  onCustomize,
  patchMaterial,
  onModelReady,
  onTransform = null,
) {
  loadCachedGlb(url)
    .then((template) => {
      if (!g.parent) return;
      g.remove(fallbackGroup);
      fallbackGroup.traverse((obj) => obj.geometry?.dispose());

      const model = template.clone(true);
      model.scale.set(scaleVec[0], scaleVec[1], scaleVec[2]);
      if (onTransform) onTransform(model);

      model.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        obj.geometry = obj.geometry.clone();
        const handleMat = (srcMat) => {
          const cloned = srcMat.clone();
          if (onCustomize) onCustomize(cloned, obj);
          return patchMaterial(cloned);
        };
        let isTransparent = false;
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map(handleMat);
          isTransparent = obj.material.some((mt) => mt.transparent);
        } else if (obj.material) {
          obj.material = handleMat(obj.material);
          isTransparent = obj.material.transparent;
        }
        obj.castShadow = !isTransparent;
        obj.receiveShadow = true;
      });

      g.add(model);
      if (onModelReady) onModelReady(g);
    })
    .catch((err) => {
      console.warn(`Blender GLB load failed (${url}), using fallback:`, err);
    });
}

function loadCustomImageMaterial(url, props, patchMaterial) {
  const key = `${url}:${props?.roughness ?? 0.65}`;
  if (customImageCache.has(key)) return customImageCache.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#222630";
  ctx.fillRect(0, 0, 512, 512);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = patchMaterial(
    new T.MeshStandardMaterial({
      map: tex,
      side: T.DoubleSide,
      roughness: props?.roughness ?? 0.65,
      metalness: props?.metalness ?? 0.0,
    }),
  );

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const w = Math.min(1024, Math.max(64, img.naturalWidth || 512));
    const h = Math.min(1024, Math.max(64, img.naturalHeight || 512));
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    tex.needsUpdate = true;
  };
  img.src = url;

  customImageCache.set(key, mat);
  return mat;
}

function finalizeTex(canvas) {
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeCanvasMaterial(key, width, height, drawFn, props, patchMaterial) {
  if (artCache.has(key)) return artCache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  drawFn(canvas.getContext("2d"), width, height);
  const tex = finalizeTex(canvas);
  const mat = patchMaterial(
    new T.MeshStandardMaterial({
      map: tex,
      side: T.DoubleSide,
      ...props,
    }),
  );
  artCache.set(key, mat);
  return mat;
}

function makeArtMaterial(accentHex, seedKey, patchMaterial, extraProps = null) {
  const matKey = extraProps
    ? `${extraProps.metalness ?? 0}:${extraProps.roughness ?? 0.65}`
    : "matte";
  return makeCanvasMaterial(
    `art:${accentHex}:${seedKey}:${matKey}`,
    256,
    320,
    (ctx) => {
      const variant = Math.abs(
        seedKey.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7),
      );
      const lower = seedKey.toLowerCase();
      if (lower.includes("ultrakill")) {
        // ULTRAKILL Displate: crimson hellscape + V1 golden-winged silhouette
        const sky = ctx.createLinearGradient(0, 0, 0, 320);
        sky.addColorStop(0, "#120408");
        sky.addColorStop(0.55, "#8b0c18");
        sky.addColorStop(1, "#18050a");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 256, 320);

        // Jagged crimson speed slashes
        ctx.strokeStyle = "rgba(255, 62, 74, 0.35)";
        ctx.lineWidth = 4;
        for (let i = -3; i <= 4; i++) {
          ctx.beginPath();
          ctx.moveTo(0, 75 + i * 38);
          ctx.lineTo(256, 25 + i * 38);
          ctx.stroke();
        }
        // Subtle halftone grit dots along top/bottom borders
        ctx.fillStyle = "rgba(255, 190, 46, 0.16)";
        for (let gx = 16; gx < 248; gx += 16) {
          for (let gy = 14; gy < 54; gy += 14) {
            ctx.beginPath();
            ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 8 sharp golden wing blades fanning behind V1's shoulders
        for (const side of [-1, 1]) {
          for (let wIdx = 0; wIdx < 4; wIdx++) {
            const baseAngle = side * (0.28 + wIdx * 0.24);
            ctx.save();
            ctx.translate(128 + side * 14, 146);
            ctx.rotate(baseAngle);
            ctx.fillStyle = "#ffbe2e";
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.lineTo(side * (94 - wIdx * 9), -26 - wIdx * 8);
            ctx.lineTo(side * (78 - wIdx * 8), -8 - wIdx * 6);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#fff2a6";
            ctx.lineWidth = 1.6;
            ctx.stroke();
            ctx.restore();
          }
        }

        // Cobalt-blue angular V1 armor chest & silhouette
        ctx.fillStyle = "#1d55b8";
        ctx.beginPath();
        ctx.moveTo(86, 245);
        ctx.lineTo(96, 134);
        ctx.lineTo(128, 122);
        ctx.lineTo(160, 134);
        ctx.lineTo(170, 245);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#3a86ff";
        ctx.beginPath();
        ctx.moveTo(100, 140);
        ctx.lineTo(128, 128);
        ctx.lineTo(156, 140);
        ctx.lineTo(146, 198);
        ctx.lineTo(110, 198);
        ctx.closePath();
        ctx.fill();

        // Geometric V1 head + glowing golden optic eye
        ctx.fillStyle = "#143c8c";
        ctx.beginPath();
        ctx.moveTo(108, 124);
        ctx.lineTo(116, 74);
        ctx.lineTo(144, 78);
        ctx.lineTo(148, 124);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd633";
        ctx.beginPath();
        ctx.arc(131, 98, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff7cc";
        ctx.beginPath();
        ctx.arc(131, 98, 5, 0, Math.PI * 2);
        ctx.fill();

        // Bold footer typography
        ctx.fillStyle = "#110306";
        ctx.fillRect(0, 244, 256, 76);
        ctx.fillStyle = "#f4f6fa";
        ctx.font = "900 32px Arial, Helvetica, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("ULTRAKILL", 128, 280);
        ctx.fillStyle = "#ff4455";
        ctx.font = "bold 9px monospace";
        ctx.fillText("MANKIND IS DEAD • BLOOD IS FUEL", 128, 302);
      } else if (lower.includes("spiderverse") || lower.includes("spider")) {
        // Spider-Verse Displate: twilight comic chromatic web & leaping silhouette
        const sky = ctx.createLinearGradient(0, 0, 256, 320);
        sky.addColorStop(0, "#11152c");
        sky.addColorStop(0.5, "#361954");
        sky.addColorStop(1, "#0c1b36");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 256, 320);

        // Magenta / cyan Ben-Day halftone dots
        for (let gx = 12; gx < 248; gx += 18) {
          for (let gy = 20; gy < 280; gy += 18) {
            ctx.fillStyle = (gx + gy) % 36 === 0 ? "rgba(0, 229, 255, 0.16)" : "rgba(255, 42, 109, 0.16)";
            ctx.beginPath();
            ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Inverted Brooklyn skyline silhouette dropping from top edge
        ctx.fillStyle = "#080b18";
        const towers = [
          [8, 66], [36, 98], [64, 54], [94, 112], [126, 76], [156, 108], [186, 62], [218, 92],
        ];
        for (const [tx, th] of towers) {
          ctx.fillRect(tx, 0, 26, th);
          ctx.fillStyle = "#ffd166";
          for (let wy = 14; wy < th - 12; wy += 14) {
            ctx.fillRect(tx + 5, wy, 6, 4);
            ctx.fillRect(tx + 15, wy + 5, 5, 4);
          }
          ctx.fillStyle = "#080b18";
        }

        // Chromatic-aberration offset web lines from upper right
        for (const [dx, dy, col] of [
          [-2.5, 0, "rgba(0, 229, 255, 0.72)"],
          [2.5, 0, "rgba(255, 42, 109, 0.72)"],
          [0, 0, "#f7f9ff"],
        ]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(226 + dx, 18 + dy);
          ctx.lineTo(96 + dx, 196 + dy);
          ctx.moveTo(226 + dx, 18 + dy);
          ctx.lineTo(18 + dx, 152 + dy);
          ctx.moveTo(226 + dx, 18 + dy);
          ctx.lineTo(176 + dx, 254 + dy);
          ctx.stroke();
        }

        // Diagonal comic-panel fracture slash
        ctx.strokeStyle = "#ffd166";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 232);
        ctx.lineTo(256, 188);
        ctx.stroke();

        // Dynamic leaping Miles Morales silhouette with chromatic edge & red emblem
        for (const [ox, col] of [
          [-3, "#00e5ff"],
          [3, "#ff2a6d"],
          [0, "#0b0d14"],
        ]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(122 + ox, 152, 18, 0, Math.PI * 2); // head
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(126 + ox, 188, 22, 30, 0.25, 0, Math.PI * 2); // torso
          ctx.fill();
          // Dynamic limb lines
          ctx.strokeStyle = col;
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(126 + ox, 174);
          ctx.lineTo(174 + ox, 134); // reaching web arm
          ctx.moveTo(118 + ox, 184);
          ctx.lineTo(74 + ox, 162); // trailing arm
          ctx.moveTo(120 + ox, 208);
          ctx.lineTo(76 + ox, 236); // trailing leg
          ctx.moveTo(138 + ox, 206);
          ctx.lineTo(172 + ox, 238); // tucked leg
          ctx.stroke();
        }
        // Expressive white eyes + bright red spray-painted chest spider emblem
        ctx.fillStyle = "#f7f9ff";
        ctx.beginPath();
        ctx.ellipse(115, 152, 5, 3, -0.35, 0, Math.PI * 2);
        ctx.ellipse(129, 150, 5, 3, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ff2a4b";
        ctx.beginPath();
        ctx.arc(126, 188, 7, 0, Math.PI * 2);
        ctx.fill();

        // Graffiti comic splash title
        ctx.save();
        ctx.translate(128, 280);
        ctx.rotate(-0.06);
        ctx.textAlign = "center";
        ctx.font = "900 28px Arial, Helvetica, sans-serif";
        ctx.fillStyle = "#00e5ff";
        ctx.fillText("SPIDER-VERSE", -2.5, 1.5);
        ctx.fillStyle = "#ff2a6d";
        ctx.fillText("SPIDER-VERSE", 2.5, -1.5);
        ctx.fillStyle = "#f7f9ff";
        ctx.fillText("SPIDER-VERSE", 0, 0);
        ctx.restore();
      } else if (lower.includes("cyberpunk") || lower.includes("nightcity")) {
        // Night City 2077 Displate: synth horizon, megacorp skyline silhouettes & neon kanji bars
        const sky = ctx.createLinearGradient(0, 0, 0, 320);
        sky.addColorStop(0, "#080716");
        sky.addColorStop(0.52, "#2a0a3d");
        sky.addColorStop(1, "#14061f");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 256, 320);

        // Glowing crimson-magenta synth sun with scanline slices
        const sunGrad = ctx.createLinearGradient(0, 56, 0, 184);
        sunGrad.addColorStop(0, "#ff2a85");
        sunGrad.addColorStop(0.6, "#ff5c5c");
        sunGrad.addColorStop(1, "#fcee0a");
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(128, 122, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#220833";
        for (let sy = 128; sy < 186; sy += 9) {
          ctx.fillRect(62, sy, 132, 3.2);
        }

        // Megacorp skyline silhouettes with cyan/yellow lit windows
        const blocks = [
          [6, 134, 30], [34, 92, 26], [58, 118, 24], [84, 68, 34],
          [122, 54, 28], [152, 82, 32], [186, 108, 26], [214, 128, 36],
        ];
        for (const [bx, by, bw] of blocks) {
          ctx.fillStyle = "#090a14";
          ctx.fillRect(bx, by, bw, 254 - by);
          ctx.strokeStyle = bx < 128 ? "rgba(0, 240, 255, 0.45)" : "rgba(255, 42, 133, 0.45)";
          ctx.lineWidth = 1.4;
          ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 254 - by);
          for (let wy = by + 10; wy < 242; wy += 11) {
            for (let wx = bx + 5; wx < bx + bw - 6; wx += 7) {
              if ((wx * 7 + wy * 13) % 5 === 0) {
                ctx.fillStyle = (wx + wy) % 2 === 0 ? "#00f0ff" : "#fcee0a";
                ctx.fillRect(wx, wy, 4, 3);
              }
            }
          }
        }

        // Vertical glowing street-level neon billboard strips
        for (const [nx, ny, nh, ncol] of [
          [22, 146, 56, "#ff2a85"],
          [76, 112, 72, "#00f0ff"],
          [144, 96, 68, "#fcee0a"],
          [202, 136, 58, "#ff2a85"],
        ]) {
          ctx.fillStyle = ncol;
          ctx.fillRect(nx, ny, 6, nh);
        }

        // Diagonal cyberpunk rain streaks
        ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 16; i++) {
          const rx = (i * 23) % 256;
          const ry = (i * 37) % 230;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 14, ry + 32);
          ctx.stroke();
        }

        // Crisp dark footer typography
        ctx.fillStyle = "#070810";
        ctx.fillRect(0, 246, 256, 74);
        ctx.fillStyle = "#ff2a85";
        ctx.fillRect(0, 244, 256, 3);
        ctx.textAlign = "center";
        ctx.font = "900 30px Arial, Helvetica, sans-serif";
        ctx.fillStyle = "#ff2a85";
        ctx.fillText("NIGHT CITY", 130, 282);
        ctx.fillStyle = "#00f0ff";
        ctx.fillText("NIGHT CITY", 126, 280);
        ctx.fillStyle = "#fcee0a";
        ctx.font = "bold 10px monospace";
        ctx.fillText("SECTOR 2077 // NETRUNNER", 128, 304);
      } else if (lower.includes("edgerunner") || lower.includes("netrunner")) {
        // Edgerunner Yellow Displate: iconic high-voltage yellow field + cyber-visor silhouette
        ctx.fillStyle = "#fcee0a";
        ctx.fillRect(0, 0, 256, 320);

        // Angled black tech trim wedges at top/bottom corners
        ctx.fillStyle = "#0b0c12";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(132, 0);
        ctx.lineTo(86, 34);
        ctx.lineTo(0, 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(184, 14, 56, 10);

        // Cyan & magenta chromatic glitch scanlines
        for (let gy = 48; gy < 252; gy += 16) {
          ctx.fillStyle = gy % 32 === 0 ? "rgba(0, 240, 255, 0.45)" : "rgba(255, 42, 133, 0.35)";
          ctx.fillRect(((gy * 17) % 140), gy, 88, 3);
        }

        // Bold geometric runner head + collared jacket silhouette
        ctx.fillStyle = "#0b0c12";
        ctx.beginPath();
        ctx.moveTo(64, 256);
        ctx.lineTo(82, 166);
        ctx.lineTo(108, 152);
        ctx.lineTo(148, 152);
        ctx.lineTo(176, 166);
        ctx.lineTo(192, 256);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(128, 114, 34, 0, Math.PI * 2);
        ctx.fill();

        // Electric cyan optic visor slash & magenta neural traces
        ctx.fillStyle = "#00f0ff";
        ctx.beginPath();
        ctx.moveTo(96, 106);
        ctx.lineTo(156, 98);
        ctx.lineTo(152, 118);
        ctx.lineTo(98, 122);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ff2a85";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(116, 164);
        ctx.lineTo(128, 212);
        ctx.lineTo(146, 186);
        ctx.stroke();

        // Bold diagonal black stencil band + typography
        ctx.fillStyle = "#0b0c12";
        ctx.fillRect(0, 244, 256, 76);
        ctx.fillStyle = "#00f0ff";
        ctx.fillRect(16, 250, 224, 3);
        ctx.textAlign = "center";
        ctx.fillStyle = "#fcee0a";
        ctx.font = "900 30px Arial, Helvetica, sans-serif";
        ctx.fillText("NETRUNNER", 128, 282);
        ctx.fillStyle = "#ff2a85";
        ctx.font = "bold 10px monospace";
        ctx.fillText("CHROME // OVERDRIVE", 128, 304);
      } else if (lower.includes("porsche") || lower.includes("911")) {
        // Classic 1985 911 Turbo Displate: midnight asphalt + sunset racing stripes + whale-tail silhouette
        const sky = ctx.createLinearGradient(0, 0, 0, 320);
        sky.addColorStop(0, "#0b0e18");
        sky.addColorStop(0.58, "#1b1f30");
        sky.addColorStop(1, "#090b12");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 256, 320);

        // Diagonal classic motorsport sunset stripes
        for (const [oy, col] of [
          [54, "#d92638"],
          [72, "#f06a2b"],
          [90, "#f5b82e"],
        ]) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(0, oy + 26);
          ctx.lineTo(256, oy - 22);
          ctx.lineTo(256, oy - 8);
          ctx.lineTo(0, oy + 40);
          ctx.closePath();
          ctx.fill();
        }

        // Classic widebody 911 Turbo rear-3/4 silhouette & whale-tail spoiler
        ctx.fillStyle = "#0e1017";
        ctx.beginPath();
        ctx.moveTo(28, 198);
        ctx.lineTo(44, 162);
        ctx.lineTo(78, 148);
        ctx.quadraticCurveTo(126, 120, 174, 146);
        ctx.lineTo(212, 152);
        ctx.lineTo(226, 176);
        ctx.lineTo(228, 206);
        ctx.lineTo(26, 206);
        ctx.closePath();
        ctx.fill();
        // Whale-tail spoiler lip
        ctx.fillStyle = "#181c28";
        ctx.fillRect(178, 140, 44, 10);
        // Full-width glowing red tail-light bar
        ctx.fillStyle = "#ff2438";
        ctx.fillRect(184, 172, 40, 9);
        ctx.fillStyle = "#ff99a4";
        ctx.fillRect(190, 175, 28, 3);
        // Deep-dish Fuchs wheels
        for (const wx of [76, 184]) {
          ctx.fillStyle = "#161922";
          ctx.beginPath();
          ctx.arc(wx, 206, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#d5dde8";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(wx, 206, 14, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = "#080a10";
        ctx.fillRect(0, 244, 256, 76);
        ctx.fillStyle = "#f4f6fa";
        ctx.textAlign = "center";
        ctx.font = "900 32px Arial, Helvetica, sans-serif";
        ctx.fillText("911 TURBO", 128, 280);
        ctx.fillStyle = "#f5b82e";
        ctx.font = "bold 10px monospace";
        ctx.fillText("STUTTGART // 1985 AIR-COOLED", 128, 303);
      } else if (lower.includes("petronas") || lower.includes("f1petronas")) {
        // Silver-Arrows / Carbon F1 Aero Displate
        ctx.fillStyle = "#0b0e13";
        ctx.fillRect(0, 0, 256, 320);
        // Subtle carbon weave diagonal hatch
        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.lineWidth = 2;
        for (let i = -320; i < 320; i += 14) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + 256, 256);
          ctx.stroke();
        }
        // Petronas teal & silver speed slashes
        ctx.fillStyle = "#00d2be";
        ctx.beginPath();
        ctx.moveTo(0, 42);
        ctx.lineTo(256, 14);
        ctx.lineTo(256, 30);
        ctx.lineTo(0, 58);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#c8d2de";
        ctx.beginPath();
        ctx.moveTo(0, 62);
        ctx.lineTo(256, 34);
        ctx.lineTo(256, 40);
        ctx.lineTo(0, 68);
        ctx.closePath();
        ctx.fill();

        // Top-down modern F1 race car silhouette
        ctx.fillStyle = "#d4dce6";
        ctx.beginPath();
        ctx.moveTo(128, 56);
        ctx.lineTo(140, 108);
        ctx.lineTo(158, 152);
        ctx.lineTo(146, 212);
        ctx.lineTo(110, 212);
        ctx.lineTo(98, 152);
        ctx.lineTo(116, 108);
        ctx.closePath();
        ctx.fill();
        // Front wing, rear wing & teal sidepod stripes
        ctx.fillStyle = "#00d2be";
        ctx.fillRect(82, 68, 92, 12);
        ctx.fillRect(92, 212, 72, 14);
        ctx.fillRect(104, 134, 8, 56);
        ctx.fillRect(144, 134, 8, 56);
        // 4 wide slick tires
        ctx.fillStyle = "#141820";
        for (const [tx, ty] of [[78, 86], [160, 86], [76, 180], [162, 180]]) {
          ctx.fillRect(tx, ty, 18, 34);
        }
        ctx.fillStyle = "#07090d";
        ctx.fillRect(0, 244, 256, 76);
        ctx.textAlign = "center";
        ctx.fillStyle = "#f4f7fb";
        ctx.font = "900 28px Arial, Helvetica, sans-serif";
        ctx.fillText("GRAND PRIX", 128, 280);
        ctx.fillStyle = "#00d2be";
        ctx.font = "bold 10px monospace";
        ctx.fillText("CARBON AERO // SECTOR TELEMETRY", 128, 303);
      } else if (lower.includes("persona")) {
        // High-contrast crimson/black/white pop-art graphic Displate
        ctx.fillStyle = "#d91628";
        ctx.fillRect(0, 0, 256, 320);
        // Jagged black comic shards & halftone dots
        ctx.fillStyle = "#0b0b0e";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(168, 0);
        ctx.lineTo(94, 146);
        ctx.lineTo(0, 96);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(256, 120);
        ctx.lineTo(148, 248);
        ctx.lineTo(256, 260);
        ctx.closePath();
        ctx.fill();
        // Bold white slanted graphic diamond & stylized phantom mask silhouette
        ctx.save();
        ctx.translate(128, 134);
        ctx.rotate(-0.14);
        ctx.fillStyle = "#f8f9fc";
        ctx.beginPath();
        ctx.moveTo(0, -68);
        ctx.lineTo(74, 0);
        ctx.lineTo(0, 68);
        ctx.lineTo(-74, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#0b0b0e";
        ctx.beginPath();
        ctx.ellipse(0, 0, 48, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f8f9fc";
        ctx.beginPath();
        ctx.moveTo(-34, -4);
        ctx.lineTo(-10, -10);
        ctx.lineTo(-14, 8);
        ctx.closePath();
        ctx.moveTo(34, -4);
        ctx.lineTo(10, -10);
        ctx.lineTo(14, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        // Stencil footer band
        ctx.fillStyle = "#0b0b0e";
        ctx.fillRect(0, 242, 256, 78);
        ctx.fillStyle = "#f8f9fc";
        ctx.textAlign = "center";
        ctx.font = "900 30px Arial, Helvetica, sans-serif";
        ctx.fillText("TAKE YOUR", 128, 276);
        ctx.fillStyle = "#ff293c";
        ctx.font = "900 24px Arial, Helvetica, sans-serif";
        ctx.fillText("HEART // 05", 128, 304);
      } else if (lower.includes("hk")) {
        const grad = ctx.createLinearGradient(0, 0, 0, 320);
        grad.addColorStop(0, "#10212b");
        grad.addColorStop(0.55, "#234a5d");
        grad.addColorStop(1, "#0a121a");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 320);
        ctx.fillStyle = "rgba(130, 210, 230, 0.25)";
        ctx.beginPath();
        ctx.arc(128, 130, 92, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#182334";
        ctx.beginPath();
        ctx.moveTo(86, 320);
        ctx.lineTo(106, 175);
        ctx.lineTo(150, 175);
        ctx.lineTo(174, 320);
        ctx.fill();
        ctx.fillStyle = "#edf2f7";
        ctx.beginPath();
        ctx.ellipse(128, 148, 30, 35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(102, 128);
        ctx.quadraticCurveTo(82, 74, 108, 62);
        ctx.lineTo(116, 118);
        ctx.moveTo(154, 128);
        ctx.quadraticCurveTo(174, 74, 148, 62);
        ctx.lineTo(140, 118);
        ctx.fill();
        ctx.fillStyle = "#0e1218";
        ctx.beginPath();
        ctx.ellipse(117, 152, 6, 9, 0, 0, Math.PI * 2);
        ctx.ellipse(139, 152, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (lower.includes("f1")) {
        // Formula 1 telemetry / circuit blueprint poster
        ctx.fillStyle = "#121622";
        ctx.fillRect(0, 0, 256, 320);
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        for (let g = 24; g < 256; g += 24) {
          ctx.beginPath();
          ctx.moveTo(g, 0);
          ctx.lineTo(g, 320);
          ctx.stroke();
        }
        for (let g = 24; g < 320; g += 24) {
          ctx.beginPath();
          ctx.moveTo(0, g);
          ctx.lineTo(256, g);
          ctx.stroke();
        }
        // Checkered top bar
        for (let c = 0; c < 12; c++) {
          ctx.fillStyle = c % 2 === 0 ? "#e6e8ef" : "#e12d2d";
          ctx.fillRect(20 + c * 18, 22, 18, 10);
        }
        // Sweeping race circuit outline
        ctx.strokeStyle = "#e12d2d";
        ctx.lineWidth = 10;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(52, 220);
        ctx.bezierCurveTo(38, 110, 110, 74, 154, 108);
        ctx.bezierCurveTo(192, 138, 214, 102, 206, 178);
        ctx.bezierCurveTo(198, 232, 118, 248, 52, 220);
        ctx.stroke();
        ctx.strokeStyle = "#f2f4fa";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = "#f2f4fa";
        ctx.font = "900 24px Arial, sans-serif";
        ctx.fillText("F1 // GRAND PRIX", 22, 278);
        ctx.fillStyle = "#ff823a";
        ctx.font = "bold 12px monospace";
        ctx.fillText("LAP TELEMETRY • APEX", 22, 298);
      } else if (lower.includes("reactor")) {
        // Cherenkov Blue Nuclear Reactor Core schematic
        ctx.fillStyle = "#0c1320";
        ctx.fillRect(0, 0, 256, 320);
        const glow = ctx.createRadialGradient(128, 140, 12, 128, 140, 115);
        glow.addColorStop(0, "rgba(0, 212, 255, 0.85)");
        glow.addColorStop(0.5, "rgba(32, 110, 255, 0.32)");
        glow.addColorStop(1, "rgba(12, 19, 32, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 256, 320);
        // Hexagonal fuel assembly lattice
        ctx.strokeStyle = "#8fe9ff";
        ctx.lineWidth = 2;
        const hexPts = [
          [0, 0],
          [0, -34],
          [0, 34],
          [-30, -17],
          [-30, 17],
          [30, -17],
          [30, 17],
        ];
        for (const [hx, hy] of hexPts) {
          ctx.beginPath();
          for (let s = 0; s < 6; s++) {
            const a = (s * Math.PI) / 3;
            const px = 128 + hx + Math.cos(a) * 16;
            const py = 140 + hy + Math.sin(a) * 16;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        // Orbital rings
        ctx.strokeStyle = "rgba(180, 240, 255, 0.45)";
        ctx.lineWidth = 1.6;
        for (const rot of [0.5, -0.5]) {
          ctx.save();
          ctx.translate(128, 140);
          ctx.rotate(rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, 88, 30, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = "#cdefff";
        ctx.font = "bold 16px monospace";
        ctx.textAlign = "center";
        ctx.fillText("CORE // CHERENKOV", 128, 276);
        ctx.fillStyle = "#5bc8ff";
        ctx.font = "11px monospace";
        ctx.fillText("UWNR • THERMAL FLUX", 128, 296);
      } else if (lower.includes("madison")) {
        // Minimalist Madison / Lake Mendota sunset print
        const sky = ctx.createLinearGradient(0, 0, 0, 210);
        sky.addColorStop(0, "#384664");
        sky.addColorStop(0.55, "#cf6f4d");
        sky.addColorStop(1, "#f4b968");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 256, 320);
        ctx.fillStyle = "#ffe59e";
        ctx.beginPath();
        ctx.arc(128, 148, 46, 0, Math.PI * 2);
        ctx.fill();
        // Capitol dome silhouette on horizon
        ctx.fillStyle = "#1c2230";
        ctx.fillRect(102, 168, 52, 22);
        ctx.fillRect(116, 146, 24, 24);
        ctx.beginPath();
        ctx.arc(128, 146, 12, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(126, 125, 4, 12);
        ctx.fillRect(0, 186, 256, 16);
        // Lake Mendota reflection
        ctx.fillStyle = "#22344d";
        ctx.fillRect(0, 202, 256, 118);
        ctx.fillStyle = "rgba(255, 210, 120, 0.45)";
        for (let y = 210; y < 274; y += 10) {
          const rw = Math.max(12, 68 - (y - 210));
          ctx.fillRect(128 - rw / 2, y, rw, 4);
        }
        ctx.fillStyle = "#f2e7d5";
        ctx.font = "bold 18px Arial";
        ctx.textAlign = "center";
        ctx.fillText("MADISON, WI", 128, 298);
      } else if (lower.includes("botanical") || lower.includes("monstera")) {
        // Botanical cream linen monstera leaf print
        ctx.fillStyle = "#f2ebdd";
        ctx.fillRect(0, 0, 256, 320);
        ctx.strokeStyle = "#5a8764";
        ctx.lineWidth = 3;
        ctx.strokeRect(18, 18, 220, 284);
        ctx.strokeStyle = "#2f5b3f";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(128, 256);
        ctx.quadraticCurveTo(124, 170, 132, 74);
        ctx.stroke();
        ctx.fillStyle = "#2f5b3f";
        for (const [ang, lx, ly, rx, ry] of [
          [-0.45, 92, 118, 44, 16],
          [0.45, 166, 118, 44, 16],
          [-0.35, 86, 164, 50, 18],
          [0.35, 170, 164, 50, 18],
          [-0.25, 96, 208, 42, 15],
          [0.25, 162, 208, 42, 15],
        ]) {
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = "#5a8764";
        ctx.beginPath();
        ctx.ellipse(132, 74, 24, 34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2f5b3f";
        ctx.font = "bold 14px Georgia, serif";
        ctx.textAlign = "center";
        ctx.fillText("MONSTERA // BOTANICA", 128, 286);
      } else if (lower.includes("badger") || lower.includes("uw")) {
        // UW-Madison Nuclear Engineering vintage pennant / crest print
        ctx.fillStyle = "#f3ead9";
        ctx.fillRect(0, 0, 256, 320);
        ctx.fillStyle = "#9b1c26";
        ctx.fillRect(16, 16, 224, 288);
        ctx.fillStyle = "#f3ead9";
        ctx.fillRect(24, 24, 208, 272);
        ctx.fillStyle = "#9b1c26";
        ctx.beginPath();
        ctx.moveTo(42, 72);
        ctx.lineTo(214, 128);
        ctx.lineTo(42, 184);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f3ead9";
        ctx.font = "900 32px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("UW", 104, 138);
        ctx.fillStyle = "#9b1c26";
        ctx.font = "900 22px Arial, sans-serif";
        ctx.fillText("WISCONSIN // NEEP", 128, 244);
        ctx.fillStyle = "#262324";
        ctx.font = "bold 12px monospace";
        ctx.fillText("BADGER NUCLEAR ENG.", 128, 270);
      } else if (lower.includes("cyber") || lower.includes("wled")) {
        // Dark indigo wireframe grid + neon cyan horizon sun
        const sky = ctx.createLinearGradient(0, 0, 0, 200);
        sky.addColorStop(0, "#0b1022");
        sky.addColorStop(1, "#1e1648");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 256, 320);
        const sun = ctx.createLinearGradient(0, 56, 0, 178);
        sun.addColorStop(0, "#00e5ff");
        sun.addColorStop(1, "#ff4db8");
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(128, 126, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#120f2b";
        for (let y = 134; y < 188; y += 12) {
          ctx.fillRect(62, y, 132, 4);
        }
        ctx.fillStyle = "#0b0e1e";
        ctx.fillRect(0, 186, 256, 134);
        ctx.strokeStyle = "#00d4ff";
        ctx.lineWidth = 1.6;
        for (let x = -120; x <= 376; x += 36) {
          ctx.beginPath();
          ctx.moveTo(128, 186);
          ctx.lineTo(x, 320);
          ctx.stroke();
        }
        for (let y = 198; y < 320; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(256, y);
          ctx.stroke();
        }
        ctx.fillStyle = "#9ef2ff";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.fillText("WLED // 60 LED/M", 128, 298);
      } else {
        const bg =
          variant % 3 === 0
            ? "#151b26"
            : variant % 3 === 1
              ? "#f1e8da"
              : "#242022";
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 256, 320);
        ctx.fillStyle = accentHex || "#d47a47";
        if (variant % 2 === 0) {
          ctx.beginPath();
          ctx.arc(128, 130, 58, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = variant % 3 === 1 ? "#2b303a" : "#efe5d5";
          ctx.fillRect(46, 206, 164, 54);
        } else {
          ctx.beginPath();
          ctx.moveTo(38, 252);
          ctx.lineTo(128, 64);
          ctx.lineTo(218, 252);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = "#ebe3d5";
          ctx.beginPath();
          ctx.arc(165, 96, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { roughness: 0.65, ...(extraProps || {}) },
    patchMaterial,
  );
}

function makeRoadSignMaterial(bgHex, borderHex, patchMaterial) {
  return makeCanvasMaterial(
    `roadsign:${bgHex}:${borderHex}`,
    512,
    512,
    (ctx) => {
      ctx.fillStyle = bgHex || "#ea520c";
      ctx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = borderHex || "#161618";
      ctx.lineWidth = 14;
      const pad = 22;
      ctx.beginPath();
      ctx.roundRect(pad, pad, 512 - pad * 2, 512 - pad * 2, 28);
      ctx.stroke();

      // Rotated +45deg clockwise matching photo 20261214_173520.jpg
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = borderHex || "#161618";
      ctx.font = "900 72px Arial, Helvetica, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ROAD", 0, -78);
      ctx.fillText("WORK", 0, 2);
      ctx.fillText("AHEAD", 0, 82);
      ctx.restore();
    },
    { roughness: 0.34, metalness: 0.16 },
    patchMaterial,
  );
}

function makePersianRugMaterial(primaryHex, accentHex, patchMaterial) {
  return makeCanvasMaterial(
    `persian:${primaryHex}:${accentHex}`,
    1024,
    1024,
    (ctx) => {
      const bg = primaryHex || "#6a1b20";
      const cream = accentHex || "#dccab0";
      const dark = "#241618";
      const gold = "#9e7c4c";

      // Outer deep burgundy field
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1024, 1024);

      // Multi-band Persian border
      const bands = [
        [24, cream, 36],
        [68, dark, 10],
        [92, bg, 32],
        [136, gold, 12],
        [162, cream, 26],
        [194, dark, 6],
      ];
      for (const [inset, col, lw] of bands) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.strokeRect(inset, inset, 1024 - inset * 2, 1024 - inset * 2);
      }

      // Floral border motifs
      ctx.fillStyle = bg;
      for (let t = 44; t <= 980; t += 44) {
        for (const [x, y] of [
          [t, 24],
          [t, 1000],
          [24, t],
          [1000, t],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = cream;
      for (let t = 162; t <= 862; t += 38) {
        for (const [x, y] of [
          [t, 92],
          [t, 932],
          [92, t],
          [932, t],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Ornate corner spandrels
      for (const [cx, cy] of [
        [206, 206],
        [818, 206],
        [206, 818],
        [818, 818],
      ]) {
        ctx.fillStyle = cream;
        ctx.beginPath();
        ctx.arc(cx, cy, 88, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.arc(cx, cy, 52, 0, Math.PI * 2);
        ctx.fill();
      }
      // Clip inner field so spandrels stay cleanly inside inner border
      ctx.save();
      ctx.beginPath();
      ctx.rect(200, 200, 624, 624);
      ctx.clip();

      // Repeating scrolling paisley / vine lattice in center field
      for (let gx = 240; gx <= 784; gx += 68) {
        for (let gy = 240; gy <= 784; gy += 68) {
          ctx.strokeStyle = "rgba(220, 202, 176, 0.35)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(gx, gy, 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = (gx + gy) % 136 === 0 ? cream : gold;
          ctx.beginPath();
          ctx.arc(gx, gy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Central medallion
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.ellipse(512, 512, 140, 175, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.ellipse(512, 512, 110, 138, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(512, 512, 74, 92, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gold;
      ctx.beginPath();
      ctx.arc(512, 512, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle woven thread grain
      for (let i = 0; i < 6500; i++) {
        ctx.fillStyle = i % 2 ? "rgba(255,245,230,0.06)" : "rgba(20,10,10,0.08)";
        ctx.fillRect(random() * 1024, random() * 1024, 3, 2);
      }
    },
    { roughness: 0.96 },
    patchMaterial,
  );
}

function makePillowPatternMaterial(patchMaterial) {
  return makeCanvasMaterial(
    "pillow:chevron",
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#eceae6";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "#8f949d";
      ctx.lineWidth = 3;
      for (let y = 16; y < 256; y += 32) {
        for (let x = 16; x < 256; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x - 6, y + 4);
          ctx.lineTo(x, y - 6);
          ctx.lineTo(x + 6, y + 4);
          ctx.stroke();
        }
      }
    },
    { roughness: 0.9 },
    patchMaterial,
  );
}

function makeModernRugMaterial(primaryHex, accentHex, patchMaterial) {
  return makeCanvasMaterial(
    `modrug:${primaryHex}:${accentHex}`,
    512,
    512,
    (ctx) => {
      const bg = primaryHex || "#dfd5c3";
      const fg = accentHex || "#b65a3a";
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle double border inset
      ctx.strokeStyle = fg;
      ctx.lineWidth = 10;
      ctx.strokeRect(22, 22, 468, 468);
      ctx.lineWidth = 3;
      ctx.strokeRect(38, 38, 436, 436);

      // Mid-century geometric diamond & chevron lattice
      ctx.strokeStyle = fg;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 5;
      const step = 108;
      for (let y = 96; y <= 416; y += step) {
        for (let x = 96; x <= 416; x += step) {
          ctx.beginPath();
          ctx.moveTo(x, y - 42);
          ctx.lineTo(x + 42, y);
          ctx.lineTo(x, y + 42);
          ctx.lineTo(x - 42, y);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fillStyle = fg;
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // Woven tufted textile grain
      for (let i = 0; i < 4200; i++) {
        ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.06)" : "rgba(15,15,20,0.06)";
        ctx.fillRect(random() * 512, random() * 512, 3, 2);
      }
    },
    { roughness: 0.95 },
    patchMaterial,
  );
}

function makeClockFaceMaterial(accentHex, patchMaterial) {
  return makeCanvasMaterial(
    `ledclock:${accentHex}`,
    256,
    128,
    (ctx) => {
      ctx.fillStyle = "#0e1016";
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = "#262b36";
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 248, 120);
      ctx.fillStyle = accentHex || "#5ce1ff";
      ctx.font = "900 58px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("10:42", 128, 62);
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(34 + i * 36, 102, 16, 4);
      }
    },
    {
      roughness: 0.25,
      emissive: hexInt(accentHex || "#5ce1ff"),
      emissiveIntensity: 0.9,
    },
    patchMaterial,
  );
}

function makeTvScreenMaterial(accentHex, patchMaterial) {
  return makeCanvasMaterial(
    `tvscreen:${accentHex}`,
    512,
    288,
    (ctx) => {
      const grad = ctx.createRadialGradient(256, 130, 18, 256, 144, 260);
      grad.addColorStop(0, accentHex || "#2e78b8");
      grad.addColorStop(0.55, "#15233a");
      grad.addColorStop(1, "#0b0f18");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 288);
      // Ambient horizon glow + minimalist dock icons
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(106, 236, 300, 26);
      const icons = ["#ff5e5e", "#5ce1ff", "#ffd166", "#6ee787", "#b589ff"];
      icons.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(136 + i * 52, 242, 22, 14);
      });
    },
    {
      roughness: 0.14,
      emissive: hexInt(accentHex || "#2e78b8"),
      emissiveIntensity: 0.35,
    },
    patchMaterial,
  );
}

function makeScreenMaterial(kind, patchMaterial) {
  return makeCanvasMaterial(
    `screen:${kind}`,
    512,
    288,
    (ctx) => {
      if (kind === "main") {
        // Bright light-blue/white browser/email UI matching 20261214_173537.jpg
        ctx.fillStyle = "#cbe1f7";
        ctx.fillRect(0, 0, 512, 288);
        ctx.fillStyle = "#edf4fc";
        ctx.fillRect(88, 36, 404, 240);
        ctx.fillStyle = "#263b5e";
        ctx.fillRect(0, 0, 88, 288);
        ctx.fillStyle = "#4d84d9";
        ctx.fillRect(0, 0, 512, 28);
        for (let y = 52; y < 260; y += 22) {
          ctx.fillStyle = y % 44 === 8 ? "#dce8f7" : "#f7faff";
          ctx.fillRect(102, y, 376, 16);
        }
      } else {
        // Dark slate dashboard / game UI on left angled monitor
        ctx.fillStyle = "#162133";
        ctx.fillRect(0, 0, 512, 288);
        ctx.fillStyle = "#20334d";
        ctx.fillRect(14, 18, 120, 252);
        ctx.fillStyle = "#2b4566";
        ctx.fillRect(148, 18, 348, 84);
        ctx.fillStyle = "#3f6ba3";
        ctx.fillRect(148, 114, 166, 156);
        ctx.fillStyle = "#263a57";
        ctx.fillRect(328, 114, 168, 156);
      }
    },
    {
      roughness: 0.14,
      emissive: kind === "main" ? 0x6ea6ea : 0x264166,
      emissiveIntensity: kind === "main" ? 0.55 : 0.42,
    },
    patchMaterial,
  );
}

function makePcGlassMaterial(patchMaterial) {
  return makeCanvasMaterial(
    "pc:nzxt-glass",
    512,
    512,
    (ctx) => {
      // Dark interior behind tempered glass with white AIO, blue RGB, RTX GPU, & stickers
      ctx.fillStyle = "#141d34";
      ctx.fillRect(0, 0, 512, 512);
      const glow = ctx.createRadialGradient(256, 210, 20, 256, 240, 240);
      glow.addColorStop(0, "rgba(72, 136, 255, 0.72)");
      glow.addColorStop(1, "rgba(18, 28, 56, 0.92)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, 512, 512);

      // White motherboard tray / shroud
      ctx.fillStyle = "#dce3f0";
      ctx.fillRect(28, 380, 456, 108);
      // White RTX GPU bar
      ctx.fillStyle = "#eef2fa";
      ctx.fillRect(46, 268, 320, 56);
      ctx.fillStyle = "#283856";
      ctx.font = "bold 20px Arial";
      ctx.fillText("GEFORCE RTX", 150, 302);
      // White AIO pump + glowing blue circle + tubes
      ctx.strokeStyle = "#f0f4ff";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(190, 155);
      ctx.bezierCurveTo(260, 80, 320, 110, 340, 210);
      ctx.stroke();
      ctx.fillStyle = "#f4f7ff";
      ctx.beginPath();
      ctx.arc(170, 165, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#4fa4ff";
      ctx.lineWidth = 6;
      ctx.stroke();
      // Glowing blue RAM sticks
      ctx.fillStyle = "#88c8ff";
      ctx.fillRect(225, 115, 10, 86);
      ctx.fillRect(243, 115, 10, 86);

      // Cute stickers on glass (ramen, cat, knight)
      ctx.fillStyle = "#f7d49c";
      ctx.beginPath();
      ctx.arc(410, 105, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e07b55";
      ctx.beginPath();
      ctx.arc(410, 215, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#eef2f8";
      ctx.beginPath();
      ctx.arc(405, 420, 26, 0, Math.PI * 2);
      ctx.fill();
    },
    { roughness: 0.12, metalness: 0.18, emissive: 0x2458d6, emissiveIntensity: 0.45 },
    patchMaterial,
  );
}

function makeChairBackMaterial(patchMaterial) {
  return makeCanvasMaterial(
    "chair:secretlab",
    256,
    512,
    (ctx) => {
      ctx.fillStyle = "#1b1d22";
      ctx.fillRect(0, 0, 256, 512);
      // Subtle quilted stitch lines
      ctx.strokeStyle = "#262830";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, 208, 464);
      // Gold Secretlab Omega lettering
      ctx.fillStyle = "#d4a852";
      ctx.font = "bold 20px Arial";
      ctx.textAlign = "center";
      ctx.fillText("SECRET", 128, 105);
      ctx.fillText("LAB", 128, 128);
      ctx.fillStyle = "#d9d9df";
      ctx.font = "bold 18px Arial";
      ctx.fillText("ΩMEGA", 128, 250);
    },
    { roughness: 0.65 },
    patchMaterial,
  );
}

function makeVinylCoverMaterial(index, accentHex, patchMaterial) {
  return makeCanvasMaterial(
    `vinyl:${index}:${accentHex}`,
    128,
    128,
    (ctx) => {
      const palette = [
        accentHex || "#d97748",
        "#3a607a",
        "#c9a255",
        "#6e4b7e",
        "#3d735c",
        "#b84c56",
        "#475368",
        "#c86d44",
        "#2c726d",
      ];
      const bg = palette[index % palette.length];
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = index % 2 === 0 ? "#f2eadc" : "#1b1d24";
      ctx.beginPath();
      ctx.arc(64, 64, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bg;
      ctx.fillRect(14, 14, 100, 12);
    },
    { roughness: 0.65 },
    patchMaterial,
  );
}

function hexInt(hex) {
  return parseInt((hex || "#ffffff").replace("#", ""), 16) || 0xffffff;
}

function addMesh(parent, geom, material, x = 0, y = 0, z = 0) {
  const g = material.map ? mapped(geom, material) : geom;
  const m = new T.Mesh(g, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function box(parent, x, y, z, w, h, d, material, bevel = 0) {
  const g = bevel
    ? new RoundedBoxGeometry(
        Math.max(0.005, w),
        Math.max(0.005, h),
        Math.max(0.005, d),
        2,
        Math.min(bevel, w * 0.3, h * 0.3, d * 0.3),
      )
    : new T.BoxGeometry(
        Math.max(0.005, w),
        Math.max(0.005, h),
        Math.max(0.005, d),
      );
  return addMesh(parent, g, material, x, y, z);
}

function cyl(parent, x, y, z, rTop, rBot, h, material, segs = 24) {
  const g = new T.CylinderGeometry(rTop, rBot, Math.max(0.005, h), segs);
  return addMesh(parent, g, material, x, y, z);
}

function pushSnapQuad(snapTriangles, p0, p1, p2, p3, normalArr, kind) {
  const normal = new T.Vector3(...normalArr).normalize();
  const a = new T.Vector3(...p0);
  const b = new T.Vector3(...p1);
  const c = new T.Vector3(...p2);
  const d = new T.Vector3(...p3);
  snapTriangles.push({ a, b, c, normal, kind });
  snapTriangles.push({ a, b: c, c: d, normal, kind });
}

export function buildScannedRoomShell(scan, config, surface, day, patchMaterial) {
  const group = new T.Group();
  const snapTriangles = [];
  const { room } = config;
  const H = scan.meta.ceilingHeight || 2.427;

  const mat = (c, kind) => patchMaterial(surface(hexInt(c), kind));
  const floorMat = mat(room.floorColor || "#c89e71", "floor");
  const baseWallMat = mat(room.wallColor || "#ece4d8", "wall");
  const accentWallMat = mat(
    room.accentWallColor || room.wallColor || "#ece4d8",
    "wall",
  );
  const baseboardMat = mat(room.baseboardColor || "#9b6a3f", "wood");
  const doorWoodMat = mat("#a8713e", "wood");
  const windowTrimMat = mat("#ede9e0", "wall");
  const brassMat = patchMaterial(surface(0xcda675, "metal"));
  const whiteMetal = patchMaterial(surface(0xeaecef, "metal"));
  const acBaffleMat = mat("#16181e", "metal");

  const accentMap = {
    bed_wall: "Wall0",
    desk_wall: "Wall2",
    window_wall: "Wall8",
    closet_wall: "Wall9",
  };
  const accentKey = accentMap[room.accentWall];

  const makeScanMesh = (meshData, material, cast = true, rotateUv = false) => {
    let g = new T.BufferGeometry();
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(meshData.vertices.flat(), 3),
    );
    g.setIndex(meshData.indices);
    g.computeVertexNormals();
    if (material.map) {
      g = mapped(g, material);
      if (rotateUv && g.attributes.uv) {
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i);
          uv.setX(i, uv.getY(i));
          uv.setY(i, u);
        }
        uv.needsUpdate = true;
      }
    }
    const m = new T.Mesh(g, material);
    m.castShadow = cast;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  for (const [name, data] of Object.entries(scan.meshes)) {
    if (name.startsWith("Wall")) {
      const m = name === accentKey ? accentWallMat : baseWallMat;
      makeScanMesh(data, m, true);
    }
  }

  // Floor0 with planks oriented front-to-back along Z
  if (scan.meshes.Floor0) {
    makeScanMesh(scan.meshes.Floor0, floorMat, false, true);
  }

  // Door0 (45-degree entry door) + casing + brushed nickel knob on left (desk-side) edge
  if (scan.meshes.Door0) {
    makeScanMesh(scan.meshes.Door0, doorWoodMat, true);
    const knob = new T.Mesh(new T.SphereGeometry(0.032, 14, 12), brassMat);
    knob.position.set(-1.86, 0.97, -0.82);
    knob.castShadow = true;
    group.add(knob);
  }

  // Wall switches, intercom, and duplex outlets from photos
  box(group, -1.72, 1.15, -0.5, 0.08, 0.12, 0.015, windowTrimMat).rotation.y = 1.03;
  box(group, -1.71, 1.98, -0.05, 0.018, 0.14, 0.09, mat("#e2d8be", "wall"));
  box(group, -0.85, 0.36, -1.385, 0.075, 0.11, 0.012, windowTrimMat);
  box(group, 1.685, 0.36, -1.18, 0.012, 0.11, 0.075, windowTrimMat);

  // Window0 on Wall8 (X = 1.70..1.78, Y = 0.56..2.03, Z = -0.69..1.01)
  if (scan.meshes.Window0) {
    const win = scan.meshes.Window0;
    const cx = (win.min[0] + win.max[0]) / 2;
    const cy = (win.min[1] + win.max[1]) / 2;
    const cz = (win.min[2] + win.max[2]) / 2;
    const wZ = win.max[2] - win.min[2];
    const wH = win.max[1] - win.min[1];

    const glass = box(group, cx + 0.02, cy, cz, 0.016, wH - 0.06, wZ - 0.06, day.glass);
    glass.castShadow = false;
    glass.receiveShadow = false;

    for (const sz of [-1, 1]) {
      box(group, cx, cy, cz + (sz * wZ) / 2, 0.1, wH, 0.045, windowTrimMat);
    }
    box(group, cx, win.max[1], cz, 0.1, 0.045, wZ + 0.06, windowTrimMat);
    box(group, cx - 0.04, win.min[1] + 0.015, cz, 0.22, 0.032, wZ + 0.1, windowTrimMat);
    box(group, cx, cy, cz, 0.06, wH - 0.04, 0.055, windowTrimMat);
    box(group, cx, cy + 0.02, cz, 0.05, 0.035, wZ - 0.04, windowTrimMat);
    box(group, cx, win.min[1] + wH * 0.74, cz, 0.03, 0.022, wZ - 0.04, windowTrimMat);
    for (const mz of [cz - wZ * 0.25, cz + wZ * 0.25]) {
      box(group, cx, win.min[1] + wH * 0.74, mz, 0.03, wH * 0.48, 0.022, windowTrimMat);
    }
    // Gathered blinds valance + hanging tilt wand
    box(group, cx - 0.05, win.max[1] - 0.02, cz, 0.065, 0.06, wZ + 0.04, windowTrimMat);
    cyl(group, cx - 0.07, win.max[1] - 0.34, win.min[2] + 0.06, 0.004, 0.004, 0.56, windowTrimMat, 8);

    // Black AC window baffle in lower-left sash + green plush turtle on windowsill
    box(group, cx - 0.01, win.min[1] + 0.27, -0.26, 0.025, 0.48, 0.78, acBaffleMat);
    const turtleMat = mat("#5b8d4e", "fabric");
    const turtleShell = new T.Mesh(new T.SphereGeometry(0.065, 14, 10), turtleMat);
    turtleShell.scale.set(1.1, 0.65, 1.35);
    turtleShell.position.set(cx - 0.08, win.min[1] + 0.065, -0.45);
    group.add(turtleShell);
    const turtleHead = new T.Mesh(new T.SphereGeometry(0.034, 12, 10), mat("#7db06a", "fabric"));
    turtleHead.position.set(cx - 0.08, win.min[1] + 0.08, -0.35);
    group.add(turtleHead);
  }

  // Closet interior + bifold doors at Wall9 cutout (X = -0.52..1.05, Z = -1.39, Y = 0..2.02)
  const cX0 = -0.52,
    cX1 = 1.05,
    cZ = -1.42,
    cH = 2.02;
  const cW = cX1 - cX0;
  box(group, 0.26, 1.74, -1.84, 2.75, 0.02, 0.42, whiteMetal);
  cyl(group, 0.26, 1.66, -1.82, 0.014, 0.014, 2.7, brassMat).rotation.z = Math.PI / 2;

  const shirtCols = ["#3d4f68", "#5f646e", "#365c4e", "#6d504a", "#d8d4cc", "#3e5878"];
  for (let i = 0; i < 4; i++) {
    box(group, -0.46 + i * 0.085, 1.32, -1.82, 0.04, 0.62, 0.34, mat(shirtCols[i], "fabric"), 0.01);
  }
  for (let i = 0; i < 6; i++) {
    box(group, 0.66 + i * 0.075, 1.32, -1.82, 0.04, 0.62, 0.34, mat(shirtCols[(i + 2) % 6], "fabric"), 0.01);
  }

  // Shelf stacks + Snorlax plushie + laundry hamper + spare pillow/duffel inside closet
  box(group, 0.16, 1.84, -1.84, 0.26, 0.18, 0.32, mat("#d8d4cc", "fabric"), 0.02);
  box(group, 0.68, 1.86, -1.84, 0.32, 0.22, 0.32, mat("#2e3746", "fabric"), 0.02);
  const plush = new T.Mesh(new T.SphereGeometry(0.085, 14, 12), mat("#3f7eb3", "knit"));
  plush.position.set(-0.24, 1.84, -1.8);
  group.add(plush);
  // White hamper on left floor
  box(group, -0.3, 0.26, -1.78, 0.36, 0.52, 0.32, mat("#deddd8", "wall"), 0.02);
  box(group, -0.3, 0.53, -1.78, 0.32, 0.1, 0.28, mat("#5e6446", "fabric"), 0.02);
  // Duffel bag + pillow on right floor
  box(group, 0.84, 0.12, -1.78, 0.44, 0.22, 0.3, mat("#87242c", "fabric"), 0.04);
  box(group, 0.84, 0.3, -1.78, 0.46, 0.13, 0.34, mat("#ece9e2", "fabric"), 0.04);

  box(group, cX0, cH / 2, cZ + 0.02, 0.04, cH, 0.16, doorWoodMat);
  box(group, cX1, cH / 2, cZ + 0.02, 0.04, cH, 0.16, doorWoodMat);
  box(group, (cX0 + cX1) / 2, cH, cZ + 0.02, cW + 0.08, 0.04, 0.16, doorWoodMat);

  if (room.closetOpen !== false) {
    for (const [sideX, dir] of [
      [cX0 + 0.05, 1],
      [cX1 - 0.05, -1],
    ]) {
      box(group, sideX, cH / 2, cZ + 0.14, 0.04, cH - 0.03, 0.34, doorWoodMat, 0.005);
      box(group, sideX + dir * 0.045, cH / 2, cZ + 0.14, 0.04, cH - 0.03, 0.34, doorWoodMat, 0.005);
    }
    // Quilted dark puffer jacket hanging over the right bifold door
    const jacketMat = mat("#2c3038", "knit");
    box(group, cX1 - 0.04, 1.54, cZ + 0.2, 0.24, 0.62, 0.42, jacketMat, 0.05);
    const hood = new T.Mesh(new T.SphereGeometry(0.12, 12, 10), jacketMat);
    hood.position.set(cX1 - 0.04, 1.94, cZ + 0.16);
    group.add(hood);
  } else {
    for (let i = 0; i < 4; i++) {
      const pw = cW / 4 - 0.01;
      const px = cX0 + (i + 0.5) * (cW / 4);
      box(group, px, cH / 2, cZ + 0.01, pw, cH - 0.03, 0.035, doorWoodMat, 0.005);
    }
  }

  // FIXED: Warm oak baseboards along interior wall bottoms (4-element tuples!)
  const bH = 0.095,
    bT = 0.02;
  const baseboards = [
    [-0.015, 1.86, 3.41, bT], // Wall0 (Bed/Sign wall)
    [-1.705, 0.74, bT, 2.24], // Wall2 (Desk wall)
    [1.68, 0.24, bT, 3.24], // Wall8 (Window wall)
    [-0.84, -1.38, 0.62, bT], // Wall9 left
    [1.37, -1.38, 0.64, bT], // Wall9 right
    [0.27, -2.065, 2.82, bT], // Wall1 closet back
    [-1.135, -1.73, bT, 0.68], // Wall5 closet left
    [1.68, -1.73, bT, 0.68], // Wall7 closet right
  ];
  for (const [bx, bz, bw, bd] of baseboards) {
    box(group, bx, bH / 2, bz, bw, bH, bd, baseboardMat, 0.003);
  }

  // Ceiling + 4-blade ceiling fan with 4 frosted tulip lights
  const ceiling = new T.Group();
  const ceilMain = box(ceiling, -0.02, H + 0.03, 0.26, 3.64, 0.06, 3.44, baseWallMat);
  ceilMain.castShadow = false;
  const ceilCloset = box(ceiling, 0.26, H + 0.03, -1.76, 3.08, 0.06, 0.88, baseWallMat);
  ceilCloset.castShadow = false;

  const fanX = -0.05,
    fanZ = 0.25;
  cyl(ceiling, fanX, H - 0.03, fanZ, 0.09, 0.1, 0.05, brassMat, 20);
  cyl(ceiling, fanX, H - 0.1, fanZ, 0.02, 0.02, 0.12, brassMat, 12);
  cyl(ceiling, fanX, H - 0.18, fanZ, 0.12, 0.11, 0.07, whiteMetal, 20);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.4;
    const blade = box(
      ceiling,
      fanX + Math.cos(a) * 0.34,
      H - 0.17,
      fanZ + Math.sin(a) * 0.34,
      0.46,
      0.012,
      0.13,
      doorWoodMat,
      0.003,
    );
    blade.rotation.y = -a;
  }
  const bulbMat = patchMaterial(
    new T.MeshStandardMaterial({
      color: 0xfff4e0,
      emissive: 0xffd7a3,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    }),
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.78;
    const gx = fanX + Math.cos(a) * 0.14;
    const gz = fanZ + Math.sin(a) * 0.14;
    cyl(ceiling, gx, H - 0.26, gz, 0.04, 0.065, 0.09, bulbMat, 14);
  }
  // Pull chains
  cyl(ceiling, fanX - 0.03, H - 0.36, fanZ + 0.02, 0.003, 0.003, 0.26, brassMat, 6);
  cyl(ceiling, fanX + 0.03, H - 0.34, fanZ - 0.02, 0.003, 0.003, 0.22, brassMat, 6);
  group.add(ceiling);

  // Snap triangles for 3D LED strip drawing & handle dragging
  pushSnapQuad(snapTriangles, [-1.72, 0, 1.87], [1.69, 0, 1.87], [1.69, H, 1.87], [-1.72, H, 1.87], [0, 0, -1], "wall");
  pushSnapQuad(snapTriangles, [-1.72, 0, -0.38], [-1.72, 0, 1.87], [-1.72, H, 1.87], [-1.72, H, -0.38], [1, 0, 0], "wall");
  pushSnapQuad(snapTriangles, [1.69, 0, 1.87], [1.69, 0, -1.39], [1.69, H, -1.39], [1.69, H, 1.87], [-1, 0, 0], "wall");
  pushSnapQuad(snapTriangles, [-1.15, 0, -1.39], [-0.52, 0, -1.39], [-0.52, H, -1.39], [-1.15, H, -1.39], [0, 0, 1], "wall");
  pushSnapQuad(snapTriangles, [1.05, 0, -1.39], [1.69, 0, -1.39], [1.69, H, -1.39], [1.05, H, -1.39], [0, 0, 1], "wall");
  pushSnapQuad(snapTriangles, [-0.52, cH, -1.39], [1.05, cH, -1.39], [1.05, H, -1.39], [-0.52, H, -1.39], [0, 0, 1], "wall");
  pushSnapQuad(snapTriangles, [-1.15, 0, -2.08], [1.69, 0, -2.08], [1.69, H, -2.08], [-1.15, H, -2.08], [0, 0, 1], "wall");
  const doorNormal = new T.Vector3(1.01, 0, 0.57).normalize();
  pushSnapQuad(snapTriangles, [-1.9, 0, -0.64], [-1.3, 0, -1.55], [-1.3, H, -1.55], [-1.9, H, -0.64], [doorNormal.x, 0, doorNormal.z], "wall");
  pushSnapQuad(snapTriangles, [-1.84, H, -2.18], [1.8, H, -2.18], [1.8, H, 1.96], [-1.84, H, 1.96], [0, -1, 0], "ceiling");
  pushSnapQuad(snapTriangles, [-1.84, 0, 1.96], [1.8, 0, 1.96], [1.8, 0, -2.18], [-1.84, 0, -2.18], [0, 1, 0], "floor");

  const snapLines = [
    [-1.69, 1.84],
    [1.66, 1.84],
    [1.66, -1.36],
    [-1.69, -0.38],
    [-1.12, -1.36],
  ];

  return { group, ceiling, bulbMat, snapTriangles, snapLines };
}

export function buildRoomShell(config, surface, day, patchMaterial) {
  const group = new T.Group();
  const snapTriangles = [];
  const { room } = config;
  const W = Math.max(1.8, Number(room.width) || 3.41);
  const D = Math.max(1.8, Number(room.depth) || 3.26);
  const H = Math.max(2.0, Number(room.height) || 2.43);
  const T_WALL = 0.09;

  const mat = (c, kind) => patchMaterial(surface(hexInt(c), kind));
  const floorMat = mat(room.floorColor || "#c89e71", "floor");
  const trimMat = mat(room.baseboardColor || "#9b6a3f", "wood");
  const ceilingMat = mat(room.wallColor || "#ece4d8", "wall");

  box(group, 0, -0.025, 0, W + T_WALL * 2, 0.05, D + T_WALL * 2, floorMat);
  const ceiling = box(group, 0, H + 0.03, 0, W + T_WALL * 2, 0.06, D + T_WALL * 2, ceilingMat);
  ceiling.castShadow = false;

  const wallDefs = [
    { span: W, axis: "x", fixed: -D / 2 - T_WALL / 2, sign: 1 },
    { span: W, axis: "x", fixed: D / 2 + T_WALL / 2, sign: -1 },
    { span: D, axis: "z", fixed: -W / 2 - T_WALL / 2, sign: 1 },
    { span: D, axis: "z", fixed: W / 2 + T_WALL / 2, sign: -1 },
  ];
  for (const wdef of wallDefs) {
    const wallMat = mat(room.wallColor || "#ece4d8", "wall");
    if (wdef.axis === "x") {
      box(group, 0, H / 2, wdef.fixed, wdef.span, H, T_WALL, wallMat);
      box(group, 0, 0.05, wdef.fixed + wdef.sign * (T_WALL / 2 + 0.01), wdef.span, 0.1, 0.02, trimMat);
    } else {
      box(group, wdef.fixed, H / 2, 0, T_WALL, H, wdef.span, wallMat);
      box(group, wdef.fixed + wdef.sign * (T_WALL / 2 + 0.01), 0.05, 0, 0.02, 0.1, wdef.span, trimMat);
    }
  }
  void day;
  pushSnapQuad(snapTriangles, [-W / 2, H, -D / 2], [W / 2, H, -D / 2], [W / 2, H, D / 2], [-W / 2, H, D / 2], [0, -1, 0], "ceiling");
  pushSnapQuad(snapTriangles, [-W / 2, 0, D / 2], [W / 2, 0, D / 2], [W / 2, 0, -D / 2], [-W / 2, 0, -D / 2], [0, 1, 0], "floor");

  return { group, ceiling, bulbMat: null, snapTriangles, snapLines: [] };
}

export function buildItemMesh(item, surface, patchMaterial, onModelReady = null) {
  const g = new T.Group();
  g.userData.itemId = item.id;
  const w = Math.max(0.04, Number(item.w) || 0.5);
  const h = Math.max(0.015, Number(item.h) || 0.5);
  const d = Math.max(0.02, Number(item.d) || 0.5);

  const m = (hex, kind) => patchMaterial(surface(hexInt(hex), kind));
  const primary = item.color || "#7c5840";
  const accent = item.accent || "#d9cfc2";
  const blackMetal = patchMaterial(surface(0x1f2127, "metal"));
  const brass = patchMaterial(surface(0xcda675, "metal"));
  const whiteLinen = m("#ede6da", "fabric");
  const lamps = [];

  if (item.type === "bed") {
    const fb = new T.Group();
    g.add(fb);
    const frameMetal = m(accent, "metal");
    const woodSlats = m("#a87544", "wood");
    const duvet = m(primary, "fabric");
    const frameH = Math.min(0.28, h * 0.3);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(fb, sx * (w / 2 - 0.025), frameH * 0.45, sz * (d / 2 - 0.025), 0.04, frameH * 0.9, 0.04, frameMetal);
      }
    }
    box(fb, 0, frameH, 0, w, 0.05, d, frameMetal, 0.008);
    for (const sx of [-1, 1]) {
      box(fb, sx * (w / 2 - 0.022), h * 0.5, -d / 2 + 0.022, 0.038, h, 0.038, frameMetal);
    }
    box(fb, 0, h - 0.02, -d / 2 + 0.022, w, 0.038, 0.038, frameMetal);
    for (let s = 0; s < 5; s++) {
      box(fb, 0, h * (0.43 + s * 0.115), -d / 2 + 0.022, w - 0.07, 0.052, 0.024, woodSlats, 0.004);
    }
    const matH = 0.21;
    const matY = frameH + 0.025 + matH / 2;
    box(fb, 0, matY, 0.02, w - 0.05, matH, d - 0.08, whiteLinen, 0.035);
    const pillowMat = makePillowPatternMaterial(patchMaterial);
    box(fb, 0, matY + matH * 0.62, -d / 2 + 0.24, w * 0.62, 0.12, 0.36, pillowMat, 0.05);
    box(fb, 0, matY + 0.03, d * 0.12, w + 0.05, matH + 0.035, d * 0.74, duvet, 0.055);
    for (const sx of [-1, 1]) {
      box(fb, sx * (w * 0.48), matY - 0.04, d * 0.14, 0.07, 0.22, d * 0.7, duvet, 0.035);
    }
    box(fb, 0, matY - 0.04, d * 0.49, w + 0.04, 0.22, 0.09, duvet, 0.04);
    if (item.throwColor) {
      const throwMat = m(item.throwColor, "knit");
      box(fb, 0, matY + matH * 0.56 + 0.02, d * 0.28, w + 0.08, 0.055, d * 0.22, throwMat, 0.022);
      for (const sx of [-1, 1]) {
        box(fb, sx * (w * 0.5), matY - 0.02, d * 0.28, 0.055, 0.22, d * 0.2, throwMat, 0.02);
      }
      box(fb, 0, matY + matH * 0.68, -d / 2 + 0.42, w * 0.38, 0.16, 0.12, throwMat, 0.04);
    }
    const umbDark = m("#25272e", "knit");
    const umbGold = m("#e4b938", "knit");
    const umbBody = addMesh(fb, new T.SphereGeometry(0.11, 14, 12), umbDark, -0.14, matY + 0.2, -d * 0.16);
    umbBody.scale.set(0.85, 0.72, 1.3);
    addMesh(fb, new T.SphereGeometry(0.08, 12, 10), umbDark, -0.14, matY + 0.26, -d * 0.28);
    for (const sx of [-1, 1]) {
      const ear = cyl(fb, -0.14 + sx * 0.06, matY + 0.36, -d * 0.28, 0.012, 0.022, 0.15, umbDark, 10);
      ear.rotation.z = -sx * 0.35;
      cyl(fb, -0.14 + sx * 0.07, matY + 0.38, -d * 0.28, 0.015, 0.015, 0.03, umbGold, 10).rotation.z = -sx * 0.35;
    }
    const tail = cyl(fb, -0.22, matY + 0.24, -d * 0.04, 0.016, 0.024, 0.16, umbGold, 10);
    tail.rotation.x = 0.8;
    tail.rotation.z = 0.5;

    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-bed.glb",
        [w / 1.1, h / 0.96, d / 1.98],
        (cloned, obj) => {
          if (cloned.name === "BedDuvet") cloned.color.setHex(hexInt(primary));
          else if (cloned.name === "BedFrame") cloned.color.setHex(hexInt(accent));
          else if (cloned.name === "BedThrow" || cloned.name === "BedLumbar") {
            if (!item.throwColor) {
              obj.visible = false;
            } else {
              obj.visible = true;
              cloned.color.setHex(hexInt(item.throwColor));
            }
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "desk") {
    const fallbackGroup = new T.Group();
    g.add(fallbackGroup);
    const dg = fallbackGroup;

    const topMat = m(primary, "wood");
    const screenMain = makeScreenMaterial("main", patchMaterial);
    const screenSide = makeScreenMaterial("side", patchMaterial);
    const pcGlass = makePcGlassMaterial(patchMaterial);
    const padMat = m("#191b22", "fabric");
    const whiteCase = m("#eff2f7", "metal");
    const blueMesh = patchMaterial(
      new T.MeshStandardMaterial({
        color: 0x3b76ff,
        emissive: 0x2658ff,
        emissiveIntensity: 1.05,
        roughness: 0.35,
      }),
    );
    const kbGlow = patchMaterial(
      new T.MeshStandardMaterial({
        color: 0xf4f6fb,
        emissive: 0x628dff,
        emissiveIntensity: 0.65,
        roughness: 0.4,
      }),
    );

    const topY = h - 0.022;
    box(dg, 0, topY, 0, w, 0.042, d, topMat, 0.008);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(dg, sx * (w / 2 - 0.07), (topY - 0.02) / 2, sz * (d / 2 - 0.07), 0.055, topY - 0.02, 0.055, topMat);
      }
      box(dg, sx * (w / 2 - 0.07), 0.18, 0, 0.045, 0.045, d - 0.14, topMat);
    }
    box(dg, 0, topY - 0.065, 0, w - 0.16, 0.085, d - 0.12, topMat);
    box(dg, -0.05, topY - 0.065, d / 2 - 0.048, 0.14, 0.015, 0.02, blackMetal);
    box(dg, -0.1, topY + 0.022, 0.09, Math.min(w * 0.56, 0.78), 0.006, Math.min(d * 0.52, 0.35), padMat);
    box(dg, -0.18, topY + 0.032, 0.08, 0.34, 0.016, 0.12, kbGlow, 0.004);
    box(dg, -0.18, topY + 0.028, 0.175, 0.34, 0.011, 0.07, whiteCase, 0.004);
    box(dg, 0.11, topY + 0.032, 0.1, 0.055, 0.022, 0.095, whiteCase, 0.008);
    box(dg, -0.44, topY + 0.028, 0.22, 0.09, 0.014, 0.14, m("#3c4048", "metal"), 0.006);
    box(dg, -0.44, topY + 0.042, 0.06, 0.04, 0.04, 0.04, m("#36b55a", "metal"), 0.003);

    for (const [idx, col] of [
      [0, "#1c2848"],
      [1, "#c82626"],
      [2, "#e86e1c"],
    ]) {
      box(dg, -w / 2 + 0.1, topY + 0.034, -0.14 + idx * 0.1, 0.13, 0.022, 0.048, m(col, "metal"), 0.005);
    }

    box(dg, -0.25, topY + 0.18, -d * 0.34, 0.038, 0.34, 0.038, blackMetal);
    const monW = Math.min(w * 0.42, 0.58);
    box(dg, -0.08, topY + 0.35, -d * 0.17, monW, 0.33, 0.024, blackMetal, 0.005);
    box(dg, -0.08, topY + 0.35, -d * 0.155, monW - 0.024, 0.305, 0.008, screenMain);
    box(dg, -0.08, topY + 0.525, -d * 0.165, 0.065, 0.022, 0.035, blackMetal, 0.005);

    const leftMon = new T.Group();
    leftMon.position.set(-0.08 - monW * 0.88, topY + 0.35, -d * 0.01);
    leftMon.rotation.y = 0.62;
    box(leftMon, 0, 0, 0, monW * 0.88, 0.32, 0.024, blackMetal, 0.005);
    box(leftMon, 0, 0, 0.015, monW * 0.88 - 0.024, 0.295, 0.008, screenSide);
    dg.add(leftMon);

    const pcX = w / 2 - 0.16;
    const pcZ = -0.02;
    box(dg, pcX, topY + 0.225, pcZ, 0.22, 0.41, 0.42, whiteCase, 0.008);
    box(dg, pcX - 0.112, topY + 0.225, pcZ, 0.008, 0.36, 0.36, pcGlass);
    box(dg, pcX, topY + 0.225, pcZ + 0.212, 0.18, 0.35, 0.008, blueMesh);
    const ant = box(dg, pcX - 0.04, topY + 0.46, pcZ - 0.14, 0.012, 0.1, 0.045, blackMetal);
    ant.rotation.x = -0.35;

    // Soft real cobalt PC glow illuminating desk mat & wall behind PC
    const pcGlow = new T.PointLight(0x3b7bff, 0.48, 1.9, 1.8);
    pcGlow.userData.lampScale = 0.32;
    pcGlow.position.set(w / 2 - 0.18, h + 0.22, 0.0);
    g.add(pcGlow);
    lamps.push(pcGlow);

    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fallbackGroup,
        "./models/sams-desk.glb",
        [w / 1.37, h / 0.77, d / 0.69],
        (cloned) => {
          if (cloned.name === "DeskWood" && primary.toLowerCase() !== "#2f231c") {
            cloned.color.setHex(hexInt(primary));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "chair") {
    const fb = new T.Group();
    g.add(fb);
    const seatMat = m(primary, "velvet");
    const backLogoMat = makeChairBackMaterial(patchMaterial);
    cyl(fb, 0, 0.06, 0, 0.03, 0.035, 0.08, blackMetal);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      const leg = box(fb, Math.sin(a) * 0.15, 0.04, Math.cos(a) * 0.15, 0.034, 0.028, 0.3, blackMetal, 0.008);
      leg.rotation.y = a;
    }
    cyl(fb, 0, 0.27, 0, 0.025, 0.025, 0.38, blackMetal);
    const seatY = h * 0.4;
    box(fb, 0, seatY, 0.03, w * 0.84, 0.09, d * 0.82, seatMat, 0.03);
    for (const sx of [-1, 1]) {
      box(fb, sx * (w * 0.37), seatY + 0.04, 0.04, 0.08, 0.09, d * 0.72, seatMat, 0.025);
    }
    box(fb, 0, seatY + h * 0.33, -d * 0.29, w * 0.68, h * 0.62, 0.085, seatMat, 0.04);
    box(fb, 0, seatY + h * 0.33, -d * 0.336, w * 0.56, h * 0.54, 0.008, backLogoMat);
    for (const sx of [-1, 1]) {
      box(fb, sx * (w * 0.31), seatY + h * 0.3, -d * 0.24, 0.08, h * 0.5, 0.1, seatMat, 0.03);
      box(fb, sx * (w * 0.44), seatY + 0.16, 0.02, 0.075, 0.03, d * 0.46, blackMetal, 0.01);
      box(fb, sx * (w * 0.44), seatY + 0.08, 0.02, 0.035, 0.16, 0.035, blackMetal);
    }
    if (!item.useProcedural) {
      attachBlenderGlb(g, fb, "./models/sams-chair.glb", [w / 0.64, h / 1.18, d / 0.64], null, patchMaterial, onModelReady);
    }
  } else if (item.type === "nightstand") {
    const fb = new T.Group();
    g.add(fb);
    const wood = m(primary, "wood");
    const trim = m(accent, "wood");
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        cyl(fb, sx * (w / 2 - 0.035), h / 2, sz * (d / 2 - 0.035), 0.021, 0.016, h - 0.02, trim, 12);
      }
    }
    box(fb, 0, h - 0.015, 0, w, 0.028, d, wood, 0.006);
    box(fb, 0, h * 0.72, 0, w - 0.04, h * 0.36, d - 0.04, wood, 0.01);
    box(fb, 0, h * 0.72, d / 2 - 0.01, w - 0.09, h * 0.26, 0.018, wood, 0.004);
    const knob = new T.Mesh(new T.SphereGeometry(0.014, 10, 8), trim);
    knob.position.set(0, h * 0.72, d / 2 + 0.008);
    fb.add(knob);
    box(fb, 0, h * 0.22, 0, w - 0.05, 0.024, d - 0.05, wood, 0.005);
    box(fb, 0, h * 0.29, 0, w * 0.68, 0.11, d * 0.65, m("#6b5c52", "knit"), 0.03);
    const bottleMat = patchMaterial(new T.MeshStandardMaterial({ color: 0xe69518, roughness: 0.2, transparent: true, opacity: 0.88 }));
    cyl(fb, w * 0.26, h + 0.08, -d * 0.16, 0.038, 0.038, 0.16, bottleMat, 14);
    cyl(fb, w * 0.26, h + 0.17, -d * 0.16, 0.026, 0.026, 0.028, m("#98326a", "metal"), 12);
    box(fb, -w * 0.22, h + 0.06, -d * 0.05, 0.11, 0.12, 0.11, m("#efe0a4", "wall"), 0.006);
    box(fb, -w * 0.22, h + 0.135, -d * 0.05, 0.05, 0.045, 0.012, whiteLinen, 0.004);
    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-nightstand.glb",
        [w / 0.45, h / 0.68, d / 0.36],
        (cloned) => {
          if (cloned.name === "PrimaryWood" && primary.toLowerCase() !== "#c49456") {
            cloned.color.setHex(hexInt(primary));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "road_sign") {
    const fb = new T.Group();
    g.add(fb);
    const signMat = item.imageUrl
      ? loadCustomImageMaterial(item.imageUrl, { roughness: 0.35, metalness: 0.14 }, patchMaterial)
      : makeRoadSignMaterial(primary, accent, patchMaterial);
    const signMesh = box(fb, 0, h / 2, 0, w, h, d, signMat, 0.025);
    const isFloorSign = (Number(item.y) || 0) < 0.06;
    if (isFloorSign) {
      signMesh.rotation.x = -0.11;
    }
    if (!item.imageUrl && !item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-roadsign.glb",
        [w / 1.18, h / 1.18, d / 0.04],
        null,
        patchMaterial,
        onModelReady,
        isFloorSign ? (model) => { model.rotation.x = -0.11; } : null,
      );
    }
  } else if (item.type === "portable_ac") {
    const fb = new T.Group();
    g.add(fb);
    const bodyMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(primary),
        roughness: 0.16,
        metalness: 0.18,
      }),
    );
    const ventMat = m(accent, "metal");
    box(fb, 0, h / 2, 0, w, h, d, bodyMat, 0.045);
    box(fb, 0, h * 0.86, d / 2 - 0.03, w * 0.78, 0.055, 0.08, ventMat, 0.01);
    box(fb, 0, h * 0.3, -d / 2 - 0.005, w * 0.72, h * 0.42, 0.015, ventMat);
    box(fb, -w * 0.12, h * 0.64, d / 2 + 0.004, 0.065, 0.065, 0.004, m("#f2a8b8", "wall"));
    const hose = cyl(fb, -0.02, h * 0.34, -d * 0.78, 0.065, 0.065, 0.36, m("#d8d6d0", "wall"), 16);
    hose.rotation.x = Math.PI / 2;
    if (!item.useProcedural) {
      attachBlenderGlb(g, fb, "./models/sams-ac.glb", [w / 0.4, h / 0.76, d / 0.35], null, patchMaterial, onModelReady);
    }
  } else if (item.type === "air_purifier") {
    const fb = new T.Group();
    g.add(fb);
    const bodyMat = m(primary, "wall");
    const ringMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        emissive: hexInt(accent),
        emissiveIntensity: 0.75,
        roughness: 0.3,
      }),
    );
    cyl(fb, 0, h / 2, 0, w * 0.48, w * 0.48, h, bodyMat, 28);
    cyl(fb, 0, h + 0.003, 0, w * 0.3, w * 0.3, 0.008, ringMat, 24);
    if (!item.useProcedural) {
      attachBlenderGlb(g, fb, "./models/sams-purifier.glb", [w / 0.24, h / 0.42, d / 0.24], null, patchMaterial, onModelReady);
    }
  } else if (item.type === "backpack") {
    const fb = new T.Group();
    g.add(fb);
    const bagMat = m(primary, "fabric");
    const bottleMat = m(accent, "metal");
    box(fb, 0, h * 0.46, 0, w, h * 0.88, d * 0.82, bagMat, 0.055);
    box(fb, 0, h * 0.32, d * 0.38, w * 0.82, h * 0.48, d * 0.22, bagMat, 0.035);
    box(fb, 0, h * 0.94, -d * 0.12, 0.1, 0.06, 0.03, bagMat, 0.01);
    cyl(fb, w * 0.54, h * 0.34, 0, 0.036, 0.036, 0.22, bottleMat, 14);
    if (!item.useProcedural) {
      attachBlenderGlb(g, fb, "./models/sams-backpack.glb", [w / 0.34, h / 0.46, d / 0.22], null, patchMaterial, onModelReady);
    }
  } else if (item.type === "dresser") {
    const fb = new T.Group();
    g.add(fb);
    const wood = m(primary, "wood");
    const pullMat = m(accent, "metal");
    box(fb, 0, h * 0.51, 0, w, h * 0.86, d, wood, 0.016);
    box(fb, 0, h - 0.02, 0, w + 0.03, 0.035, d + 0.03, wood, 0.008);
    box(fb, 0, h * 0.04, 0, w - 0.04, 0.08, d - 0.04, wood);
    for (let row = 0; row < 5; row++) {
      const y = h * (0.17 + row * 0.17);
      box(fb, 0, y, d / 2 + 0.008, w - 0.08, h * 0.13, 0.016, wood, 0.004);
      box(fb, 0, y, d / 2 + 0.022, 0.11, 0.012, 0.02, pullMat);
    }
    cyl(fb, -w * 0.25, h + 0.04, 0.06, 0.02, 0.02, 0.08, m("#d88432", "metal"), 10);
    cyl(fb, -w * 0.12, h + 0.035, 0.08, 0.022, 0.022, 0.07, m("#eceae6", "wall"), 10);
    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-dresser.glb",
        [w / 0.58, h / 1.13, d / 0.48],
        (cloned) => {
          if (cloned.name === "PrimaryWood" && primary.toLowerCase() !== "#35211a") {
            cloned.color.setHex(hexInt(primary));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "bookshelf") {
    const shelfMat = m(primary, "wood");
    const frameMat = m(accent, "metal");
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(g, sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02), 0.03, h, 0.03, frameMat);
      }
    }
    const bookColors = ["#b55248", "#3d627d", "#c79e54", "#467058", "#7d5478", "#dfd5c5"];
    for (let i = 0; i < 5; i++) {
      const y = 0.06 + (i * (h - 0.14)) / 4;
      box(g, 0, y, 0, w - 0.02, 0.028, d - 0.01, shelfMat, 0.006);
      if (i < 4) {
        let bx = -w / 2 + 0.09;
        for (let b = 0; b < 7 && bx < w / 2 - 0.09; b++) {
          const bw = 0.032 + ((b + i) % 3) * 0.012;
          const bh = 0.19 + ((b * 3 + i) % 4) * 0.024;
          box(g, bx, y + 0.014 + bh / 2, 0.02, bw, bh, d * 0.62, m(bookColors[(b + i) % bookColors.length], "fabric"), 0.004);
          bx += bw + 0.008;
        }
      }
    }
  } else if (item.type === "beanbag") {
    const cloth = m(primary, "knit");
    const body = addMesh(g, new T.SphereGeometry(Math.min(w, d) * 0.48, 24, 18), cloth, 0, h * 0.42, 0);
    body.scale.set(1, (h / Math.min(w, d)) * 0.85, 1);
    const pouf = addMesh(g, new T.SphereGeometry(Math.min(w, d) * 0.3, 20, 14), m(accent, "knit"), 0, h * 0.68, -d * 0.12);
    pouf.scale.set(1.05, 0.7, 0.8);
  } else if (item.type === "side_table") {
    const legMat = m(primary, "metal");
    const topMat = m(accent, "wood");
    cyl(g, 0, h - 0.016, 0, w / 2, w / 2, 0.032, topMat, 32);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      cyl(g, Math.sin(a) * w * 0.34, (h - 0.02) / 2, Math.cos(a) * d * 0.34, 0.011, 0.011, h - 0.02, legMat, 12);
    }
  } else if (item.type === "poster") {
    const frameMat = m(primary, "metal");
    const artMat = item.imageUrl
      ? loadCustomImageMaterial(item.imageUrl, { roughness: 0.65 }, patchMaterial)
      : makeArtMaterial(accent, item.artStyle || item.id || item.label || "art", patchMaterial);
    if (d > 0.012) {
      box(g, 0, 0, 0, w, h, d, frameMat, 0.004);
    }
    box(g, 0, 0, d / 2 + 0.002, w - 0.01, h - 0.01, 0.004, artMat);
  } else if (item.type === "displate") {
    // Magnetic mount spacer + beveled brushed steel plate + glossy metal artwork
    box(g, 0, 0, -d * 0.22, w * 0.58, h * 0.58, d * 0.55, m("#181a20", "metal"));
    const steelMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(primary || "#22252e"),
        metalness: 0.72,
        roughness: 0.24,
      }),
    );
    box(g, 0, 0, 0, w, h, d * 0.45, steelMat, 0.004);
    const artMat = item.imageUrl
      ? loadCustomImageMaterial(item.imageUrl, { roughness: 0.22, metalness: 0.36 }, patchMaterial)
      : makeArtMaterial(
          accent,
          item.artStyle || item.id || item.label || "ultrakill",
          patchMaterial,
          { roughness: 0.22, metalness: 0.36 },
        );
    box(g, 0, 0, d * 0.28, w - 0.008, h - 0.008, 0.004, artMat);
  } else if (item.type === "album_grid") {
    const frameMat = m(primary, "metal");
    const cellW = w * 0.28,
      cellH = h * 0.28;
    let idx = 0;
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        const cx = col * w * 0.34,
          cy = row * h * 0.34;
        box(g, cx, cy, 0, cellW, cellH, d, frameMat, 0.004);
        box(g, cx, cy, d / 2 + 0.002, cellW - 0.02, cellH - 0.02, 0.004, makeVinylCoverMaterial(idx++, accent, patchMaterial));
      }
    }
  } else if (item.type === "floating_shelf") {
    const shelfMat = m(primary, "wall");
    box(g, 0, 0, 0, w, 0.03, d, shelfMat, 0.005);
    for (const sx of [-1, 1]) {
      box(g, sx * (w * 0.32), -0.04, -d * 0.22, 0.022, 0.07, d * 0.5, shelfMat);
    }
    if (w < 0.5) {
      // Cute small desk/shelf figurine beside the lamp
      addMesh(g, new T.SphereGeometry(0.036, 12, 10), m("#383c44", "metal"), -w * 0.24, 0.055, 0.01);
      addMesh(g, new T.SphereGeometry(0.024, 10, 8), m("#e66a38", "metal"), -w * 0.34, 0.04, 0.02);
    }
  } else if (item.type === "wood_slats") {
    const slatMat = m(primary, "wood");
    const feltMat = m(accent, "fabric");
    box(g, 0, h / 2, -d * 0.25, w, h, d * 0.4, feltMat);
    const count = Math.max(4, Math.floor(w / 0.055));
    const slatW = (w / count) * 0.58;
    for (let i = 0; i < count; i++) {
      const sx = -w / 2 + ((i + 0.5) * w) / count;
      box(g, sx, h / 2, d * 0.15, slatW, h - 0.02, d * 0.55, slatMat, 0.004);
    }
  } else if (item.type === "pegboard") {
    const boardMat = m(primary, "metal");
    const shelfMat = m(accent, "wood");
    box(g, 0, 0, 0, w, h, d * 0.5, boardMat, 0.008);
    box(g, -w * 0.22, -h * 0.12, d * 0.65, w * 0.36, 0.02, 0.11, shelfMat, 0.004);
    box(g, w * 0.22, h * 0.15, d * 0.65, w * 0.32, 0.02, 0.1, shelfMat, 0.004);
  } else if (item.type === "mirror") {
    const frameMat = m(primary, "metal");
    const glassMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        metalness: 0.92,
        roughness: 0.06,
        side: T.DoubleSide,
      }),
    );
    box(g, 0, h / 2, 0, w, h, d, frameMat, 0.01);
    box(g, 0, h / 2, d / 2 + 0.002, w - 0.05, h - 0.05, 0.005, glassMat);
  } else if (item.type === "curtains") {
    const cloth = m(primary, "fabric");
    const rodMat = m(accent, "metal");
    cyl(g, 0, h - 0.03, 0, 0.012, 0.012, w + 0.14, rodMat, 12).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const px = side * (w * 0.34) + (i - 1.5) * (w * 0.05);
        box(g, px, (h - 0.06) / 2, 0.015 + (i % 2) * 0.012, w * 0.065, h - 0.06, 0.04, cloth, 0.015);
      }
    }
  } else if (item.type === "tapestry") {
    if (item.imageUrl) {
      const customMat = loadCustomImageMaterial(item.imageUrl, { roughness: 0.9 }, patchMaterial);
      box(g, 0, 0, 0, w, h, d, customMat, 0.004);
    } else {
      box(g, 0, 0, 0, w, h, d, m(primary, "knit"), 0.005);
      box(g, 0, 0, d * 0.4, w * 0.72, h * 0.56, d * 0.5, m(accent, "fabric"), 0.004);
    }
  } else if (item.type === "rug") {
    const rugMat = item.imageUrl
      ? loadCustomImageMaterial(item.imageUrl, { roughness: 0.95 }, patchMaterial)
      : primary.toLowerCase() === "#8c2b31"
        ? makePersianRugMaterial("#6a1b20", accent, patchMaterial)
        : makeModernRugMaterial(primary, accent, patchMaterial);
    box(g, 0, h / 2, 0, w, h, d, rugMat, 0.004);
  } else if (item.type === "neon_sign") {
    const backMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: 0xd8e6f5,
        transparent: true,
        opacity: 0.24,
        roughness: 0.15,
      }),
    );
    const tubeMatA = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(primary),
        emissive: hexInt(primary),
        emissiveIntensity: 1.65,
        roughness: 0.25,
      }),
    );
    const tubeMatB = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        emissive: hexInt(accent),
        emissiveIntensity: 1.65,
        roughness: 0.25,
      }),
    );
    box(g, 0, 0, 0, w, h, d * 0.4, backMat, 0.006);
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(-w * 0.4, -h * 0.15, d * 0.4),
      new T.Vector3(-w * 0.15, h * 0.26, d * 0.4),
      new T.Vector3(w * 0.15, -h * 0.22, d * 0.4),
      new T.Vector3(w * 0.4, h * 0.18, d * 0.4),
    ]);
    const waveTube = new T.Mesh(new T.TubeGeometry(curve, 28, 0.011, 8, false), tubeMatA);
    g.add(waveTube);
    box(g, 0, -h * 0.26, d * 0.4, w * 0.74, 0.018, 0.018, tubeMatB, 0.006);
    const pt = new T.PointLight(hexInt(primary), 0.75, 3.6, 1.5);
    pt.position.set(0, 0, d + 0.08);
    g.add(pt);
    lamps.push(pt);
  } else if (item.type === "hex_panels") {
    const matA = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(primary),
        emissive: hexInt(primary),
        emissiveIntensity: 1.15,
        roughness: 0.35,
      }),
    );
    const matB = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        emissive: hexInt(accent),
        emissiveIntensity: 1.15,
        roughness: 0.35,
      }),
    );
    const r = Math.min(w * 0.17, h * 0.21);
    const dx = r * 1.58;
    const dy = r * 0.92;
    const coords = [
      [0, 0],
      [-dx, dy],
      [-dx, -dy],
      [dx, dy],
      [dx, -dy],
      [0, dy * 2],
      [dx * 2, 0],
    ];
    coords.forEach(([px, py], idx) => {
      const hex = cyl(g, px, py, 0, r, r, d, idx % 2 === 0 ? matA : matB, 6);
      hex.rotation.x = Math.PI / 2;
      hex.castShadow = false;
    });
    const pt = new T.PointLight(hexInt(primary), 0.7, 3.8, 1.5);
    pt.position.set(0, 0, d + 0.08);
    g.add(pt);
    lamps.push(pt);
  } else if (item.type === "hanging_vines") {
    const leafMat = m(primary, "fabric");
    const barMat = m(accent, "wood");
    box(g, 0, h * 0.45, 0, w, 0.036, d * 0.7, barMat, 0.008);
    const strands = 6;
    for (let s = 0; s < strands; s++) {
      const sx = -w * 0.42 + (s * w * 0.84) / (strands - 1);
      const len = h * (0.58 + ((s * 3) % 4) * 0.1);
      cyl(g, sx, h * 0.45 - len / 2, d * 0.22, 0.004, 0.004, len, leafMat, 6);
      const leaves = 6;
      for (let l = 0; l < leaves; l++) {
        const ly = h * 0.4 - (l + 0.5) * (len / leaves);
        const leaf = addMesh(
          g,
          new T.SphereGeometry(0.032, 10, 8),
          leafMat,
          sx + (l % 2 === 0 ? -0.025 : 0.025),
          ly,
          d * 0.26,
        );
        leaf.scale.set(0.85, 1.35, 0.4);
        leaf.rotation.z = l % 2 === 0 ? 0.35 : -0.35;
      }
    }
  } else if (item.type === "wall_clock") {
    const rimMat = m(primary, "metal");
    const handMat = m(accent, "metal");
    const faceMat = patchMaterial(new T.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.7 }));
    const rim = cyl(g, 0, 0, 0, w / 2, w / 2, d, rimMat, 28);
    rim.rotation.x = Math.PI / 2;
    const face = cyl(g, 0, 0, d * 0.42, w * 0.45, w * 0.45, d * 0.3, faceMat, 28);
    face.rotation.x = Math.PI / 2;
    const hour = box(g, 0, w * 0.1, d * 0.62, 0.012, w * 0.22, 0.006, handMat);
    hour.rotation.z = 0.55;
    const min = box(g, w * 0.11, 0, d * 0.65, w * 0.28, 0.009, 0.006, handMat);
    min.rotation.z = 0.25;
  } else if (item.type === "cube_shelf") {
    const frameMat = m(primary, "wall");
    const binMat = m(accent, "fabric");
    const thick = 0.028;
    // Outer frame + 1 center vertical + 3 inner horizontal shelves (2x4 Kallax)
    box(g, -w / 2 + thick / 2, h / 2, 0, thick, h, d, frameMat, 0.004);
    box(g, w / 2 - thick / 2, h / 2, 0, thick, h, d, frameMat, 0.004);
    box(g, 0, h / 2, 0, thick * 0.85, h - thick * 2, d - 0.01, frameMat);
    for (let r = 0; r <= 4; r++) {
      const sy = thick / 2 + (r * (h - thick)) / 4;
      box(g, 0, sy, 0, w - 0.01, thick, d, frameMat, 0.004);
    }
    const cellW = (w - thick * 3) / 2;
    const cellH = (h - thick * 5) / 4;
    // Two fabric storage cubes in bottom row + vinyl/books above
    for (const col of [-1, 1]) {
      box(g, col * (cellW / 2 + thick / 2), thick + cellH * 0.46, 0.01, cellW * 0.88, cellH * 0.88, d * 0.88, binMat, 0.015);
    }
    const vinylCols = ["#b84e44", "#466886", "#c69e50", "#4b7258", "#d8d1c2"];
    for (let v = 0; v < 5; v++) {
      box(g, -cellW * 0.62 + v * 0.036, thick * 2 + cellH + cellH * 0.42, 0.02, 0.024, cellH * 0.82, d * 0.78, m(vinylCols[v], "fabric"));
    }
    cyl(g, cellW * 0.55, thick * 3 + cellH * 2 + 0.06, 0, 0.055, 0.045, 0.11, m("#d8cfc2", "stone"), 16);
    addMesh(g, new T.SphereGeometry(0.07, 12, 10), m("#3d6d47", "fabric"), cellW * 0.55, thick * 3 + cellH * 2 + 0.15, 0);
  } else if (item.type === "standing_mirror") {
    const frameMat = m(primary, "metal");
    const glassMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        metalness: 0.92,
        roughness: 0.06,
        side: T.DoubleSide,
      }),
    );
    const frame = box(g, 0, h / 2, 0, w, h, d, frameMat, 0.015);
    const glass = box(g, 0, h / 2, d / 2 + 0.002, w - 0.05, h - 0.05, 0.006, glassMat);
    frame.rotation.x = -0.07;
    glass.rotation.x = -0.07;
    box(g, 0, h * 0.35, -0.18, w * 0.72, h * 0.7, 0.025, frameMat).rotation.x = 0.24;
  } else if (item.type === "mini_fridge") {
    const bodyMat = m(primary, "metal");
    const trimMat = m(accent, "metal");
    box(g, 0, h / 2, 0, w, h, d, bodyMat, 0.02);
    box(g, 0, h * 0.5, d / 2 + 0.012, w - 0.02, h - 0.04, 0.028, bodyMat, 0.015);
    box(g, w * 0.36, h * 0.68, d / 2 + 0.032, 0.022, 0.16, 0.02, trimMat, 0.005);
    box(g, 0, h - 0.015, 0, w + 0.01, 0.025, d + 0.01, trimMat, 0.005);
  } else if (item.type === "guitar_stand") {
    const standMat = m(accent, "metal");
    const bodyMat = m(primary, "wood");
    const neckMat = m("#d4ae7e", "wood");
    // A-frame stand
    for (const sx of [-1, 1]) {
      const leg = box(g, sx * 0.14, 0.22, 0, 0.022, 0.46, 0.022, standMat);
      leg.rotation.z = sx * 0.28;
      box(g, sx * 0.14, 0.02, 0.08, 0.024, 0.024, 0.28, standMat);
    }
    // Guitar body, pickguard, neck, headstock tilted gently on stand
    const guitar = new T.Group();
    guitar.position.set(0, 0.08, 0.02);
    guitar.rotation.x = -0.18;
    const lower = cyl(guitar, 0, 0.22, 0, w * 0.38, w * 0.38, 0.046, bodyMat, 22);
    lower.rotation.x = Math.PI / 2;
    const upper = cyl(guitar, 0, 0.38, 0, w * 0.29, w * 0.29, 0.046, bodyMat, 20);
    upper.rotation.x = Math.PI / 2;
    box(guitar, 0.03, 0.27, 0.026, w * 0.34, 0.2, 0.006, whiteLinen, 0.003);
    box(guitar, 0, 0.66, 0.01, 0.042, 0.44, 0.022, neckMat);
    box(guitar, 0, 0.91, 0.008, 0.07, 0.11, 0.018, bodyMat, 0.005);
    g.add(guitar);
  } else if (item.type === "turntable_stand") {
    const fb = new T.Group();
    g.add(fb);
    const woodMat = m(primary, "wood");
    const darkMat = m(accent, "metal");
    const legH = 0.16;
    const cabH = Math.max(0.28, h - legH - 0.12);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        cyl(fb, sx * (w / 2 - 0.05), legH / 2, sz * (d / 2 - 0.05), 0.018, 0.012, legH, darkMat, 12);
      }
    }
    const cabBase = legH;
    box(fb, 0, cabBase + 0.015, 0, w, 0.03, d, woodMat, 0.006);
    box(fb, 0, cabBase + cabH - 0.015, 0, w, 0.03, d, woodMat, 0.006);
    box(fb, -w / 2 + 0.015, cabBase + cabH / 2, 0, 0.03, cabH, d, woodMat, 0.005);
    box(fb, w / 2 - 0.015, cabBase + cabH / 2, 0, 0.03, cabH, d, woodMat, 0.005);
    box(fb, 0, cabBase + cabH / 2, -d / 2 + 0.012, w - 0.04, cabH - 0.02, 0.02, woodMat);
    box(fb, 0, cabBase + cabH / 2, 0, 0.022, cabH - 0.04, d - 0.04, woodMat);
    const vinylCols = ["#c74a3c", "#35668a", "#d99e44", "#487d62", "#f0e6d2", "#694f82", "#d46f43", "#2b303a"];
    for (let i = 0; i < 8; i++) {
      const rx = -w * 0.4 + i * 0.032;
      box(fb, rx, cabBase + cabH * 0.45, 0.02, 0.018, cabH * 0.78, d * 0.78, m(vinylCols[i % vinylCols.length], "fabric"), 0.002);
    }
    box(fb, w * 0.24, cabBase + cabH * 0.42, 0.01, w * 0.4, 0.024, d * 0.84, woodMat);
    const topY = cabBase + cabH;
    box(fb, -0.04, topY + 0.03, 0, w * 0.56, 0.06, d * 0.78, woodMat, 0.008);
    cyl(fb, -0.07, topY + 0.068, 0, d * 0.3, d * 0.3, 0.016, darkMat, 28);
    cyl(fb, -0.07, topY + 0.078, 0, 0.038, 0.038, 0.006, m("#df7340", "wall"), 18);
    box(fb, 0.12, topY + 0.075, -0.02, 0.012, 0.012, d * 0.5, brass);
    const coverMat = patchMaterial(
      new T.MeshStandardMaterial({ color: 0xe8eff8, transparent: true, opacity: 0.22, roughness: 0.1 }),
    );
    box(fb, -0.04, topY + 0.09, 0, w * 0.55, 0.055, d * 0.76, coverMat, 0.004);
    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-turntable.glb",
        [w / 0.72, h / 0.78, d / 0.38],
        (cloned) => {
          if (cloned.name === "PrimaryWood" && primary.toLowerCase() !== "#785035") {
            cloned.color.setHex(hexInt(primary));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "wall_shelf_unit") {
    const shelfMat = m(primary, "wood");
    const frameMat = m(accent, "metal");
    for (const sx of [-1, 1]) {
      box(g, sx * (w / 2 - 0.015), h / 2, -d * 0.22, 0.024, h, 0.03, frameMat, 0.004);
      const frontLeg = box(g, sx * (w / 2 - 0.015), h / 2, d * 0.14, 0.024, h, 0.024, frameMat, 0.004);
      frontLeg.rotation.x = 0.09;
    }
    const bookColors = ["#b55248", "#3d627d", "#c79e54", "#467058", "#d8cfc0"];
    for (let i = 0; i < 4; i++) {
      const sy = 0.22 + i * ((h - 0.38) / 3);
      const sd = d * (0.94 - i * 0.12);
      const sz = -d * 0.04 + (d - sd) * 0.1;
      box(g, 0, sy, sz, w - 0.02, 0.028, sd, shelfMat, 0.005);
      if (i === 1) {
        for (let b = 0; b < 5; b++) {
          box(g, -w * 0.28 + b * 0.045, sy + 0.11, sz, 0.032, 0.19, sd * 0.65, m(bookColors[b], "fabric"), 0.004);
        }
      } else if (i === 2) {
        // Miniature F1 car + tiny succulent
        box(g, -w * 0.18, sy + 0.03, sz, 0.16, 0.028, 0.055, m("#d82828", "metal"), 0.006);
        cyl(g, w * 0.2, sy + 0.05, sz, 0.04, 0.032, 0.07, m("#d6cfc2", "stone"), 14);
        addMesh(g, new T.SphereGeometry(0.05, 10, 8), m("#42784d", "fabric"), w * 0.2, sy + 0.11, sz);
      }
    }
  } else if (item.type === "accent_chair") {
    const woodMat = m(primary, "wood");
    const clothMat = m(accent, "fabric");
    const legH = h * 0.34;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        cyl(g, sx * (w * 0.38), legH / 2, sz * (d * 0.36), 0.018, 0.013, legH, woodMat, 12);
      }
      box(g, sx * (w * 0.42), legH + 0.18, 0, 0.045, 0.038, d * 0.78, woodMat, 0.01);
      box(g, sx * (w * 0.42), legH + 0.09, d * 0.3, 0.035, 0.18, 0.035, woodMat);
      box(g, sx * (w * 0.42), legH + 0.09, -d * 0.3, 0.035, 0.18, 0.035, woodMat);
    }
    box(g, 0, legH + 0.05, 0.02, w * 0.76, 0.13, d * 0.76, clothMat, 0.04);
    const back = box(g, 0, legH + h * 0.34, -d * 0.3, w * 0.74, h * 0.48, 0.12, clothMat, 0.04);
    back.rotation.x = -0.22;
    box(g, -w * 0.1, legH + 0.2, -d * 0.14, w * 0.42, 0.22, 0.1, whiteLinen, 0.04).rotation.x = -0.35;
  } else if (item.type === "ottoman") {
    const bodyMat = m(primary, "knit");
    const legMat = m(accent, "metal");
    const legH = 0.09;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      cyl(g, Math.cos(a) * w * 0.34, legH / 2, Math.sin(a) * d * 0.34, 0.018, 0.013, legH, legMat, 10);
    }
    box(g, 0, legH + (h - legH) / 2, 0, w, h - legH, d, bodyMat, 0.06);
    cyl(g, 0, h + 0.002, 0, 0.025, 0.025, 0.01, m("#d8cfc2", "fabric"), 12);
  } else if (item.type === "soundbar_tv") {
    const bezelMat = m(primary, "metal");
    const screenMat = makeTvScreenMaterial(accent, patchMaterial);
    box(g, 0, 0, 0, w, h, d * 0.65, bezelMat, 0.008);
    box(g, 0, 0, d * 0.36, w - 0.03, h - 0.03, 0.008, screenMat);
    // Soundbar mounted cleanly below TV
    const barY = -h / 2 - 0.085;
    box(g, 0, barY, 0.01, w * 0.74, 0.055, d * 1.15, bezelMat, 0.012);
    const ledMat = patchMaterial(
      new T.MeshStandardMaterial({ color: hexInt(accent), emissive: hexInt(accent), emissiveIntensity: 1.4 }),
    );
    box(g, 0, barY, d * 0.62, 0.04, 0.008, 0.004, ledMat);
  } else if (item.type === "display_case") {
    const frameMat = m(primary, "wood");
    const glassMat = patchMaterial(
      new T.MeshStandardMaterial({ color: 0xdcebf7, transparent: true, opacity: 0.2, roughness: 0.1 }),
    );
    const t = 0.025;
    box(g, 0, h / 2 - t / 2, 0, w, t, d, frameMat, 0.004);
    box(g, 0, -h / 2 + t / 2, 0, w, t, d, frameMat, 0.004);
    box(g, -w / 2 + t / 2, 0, 0, t, h, d, frameMat, 0.004);
    box(g, w / 2 - t / 2, 0, 0, t, h, d, frameMat, 0.004);
    box(g, 0, 0, -d / 2 + 0.01, w - t, h - t, 0.015, m("#16181f", "wall"));
    box(g, 0, 0, d / 2 - 0.005, w - t * 2, h - t * 2, 0.006, glassMat);
    // Inner shelf + 3 miniature F1 cars + trophy
    box(g, 0, -0.02, 0, w - t * 2, 0.014, d - 0.025, frameMat);
    const carCols = ["#1c2d54", accent, "#ea731e"];
    for (let i = 0; i < 3; i++) {
      box(g, -w * 0.28 + i * (w * 0.28), 0.012, 0.01, 0.13, 0.028, 0.052, m(carCols[i], "metal"), 0.006);
    }
    cyl(g, -w * 0.25, -h * 0.26, 0.01, 0.025, 0.016, 0.09, brass, 14);
    cyl(g, w * 0.18, -h * 0.28, 0.01, 0.032, 0.032, 0.07, m("#3a6a8c", "metal"), 14);
    const stripMat = patchMaterial(
      new T.MeshStandardMaterial({ color: 0xfff0d4, emissive: 0xffd599, emissiveIntensity: 1.4 }),
    );
    box(g, 0, h / 2 - t - 0.006, 0.01, w - t * 3, 0.008, 0.012, stripMat);
    const pt = new T.PointLight(0xffdfb0, 0.45, 2.8, 1.6);
    pt.userData.lampScale = 0.35;
    pt.position.set(0, 0, d + 0.05);
    g.add(pt);
    lamps.push(pt);
  } else if (item.type === "wall_planter") {
    const boardMat = m(accent, "wood");
    const leafMat = m(primary, "fabric");
    const potMat = m("#e6dfd3", "stone");
    box(g, 0, 0.06, -d * 0.25, w, 0.03, d * 0.72, boardMat, 0.005);
    for (const sx of [-0.32, 0, 0.32]) {
      const px = sx * w;
      cyl(g, px, 0.12, 0.01, 0.048, 0.036, 0.095, potMat, 16);
      addMesh(g, new T.SphereGeometry(0.052, 12, 10), leafMat, px, 0.19, 0.01);
      // Trailing vine leaves
      for (let l = 0; l < 4; l++) {
        addMesh(g, new T.SphereGeometry(0.024, 8, 6), leafMat, px + (l % 2 ? 0.018 : -0.018), 0.05 - l * 0.055, 0.04).scale.set(0.85, 1.35, 0.45);
      }
    }
  } else if (item.type === "sunset_lamp") {
    const baseMat = m(primary, "metal");
    const lensMat = patchMaterial(
      new T.MeshStandardMaterial({ color: hexInt(accent), emissive: hexInt(accent), emissiveIntensity: 1.85, roughness: 0.2 }),
    );
    cyl(g, 0, 0.014, 0, w * 0.45, w * 0.48, 0.028, baseMat, 22);
    cyl(g, 0, h * 0.45, 0, 0.011, 0.013, h * 0.82, baseMat, 12);
    const head = cyl(g, 0, h * 0.88, 0.018, w * 0.28, w * 0.28, 0.038, baseMat, 20);
    head.rotation.x = Math.PI / 2 - 0.35;
    const lens = cyl(g, 0, h * 0.88, 0.038, w * 0.22, w * 0.22, 0.014, lensMat, 20);
    lens.rotation.x = Math.PI / 2 - 0.35;
    lens.castShadow = false;
    const pt = new T.PointLight(hexInt(accent), 1.1, 4.8, 1.5);
    pt.userData.lampScale = 0.95;
    pt.position.set(0, h * 0.88, 0.09);
    g.add(pt);
    lamps.push(pt);
  } else if (item.type === "lava_lamp") {
    const metalMat = m(primary, "metal");
    const glassMat = patchMaterial(
      new T.MeshStandardMaterial({ color: hexInt(accent), emissive: hexInt(accent), emissiveIntensity: 0.45, transparent: true, opacity: 0.62, roughness: 0.15 }),
    );
    const waxMat = patchMaterial(
      new T.MeshStandardMaterial({ color: 0xffffff, emissive: hexInt(accent), emissiveIntensity: 1.75, roughness: 0.3 }),
    );
    cyl(g, 0, h * 0.12, 0, w * 0.24, w * 0.42, h * 0.24, metalMat, 20);
    cyl(g, 0, h * 0.54, 0, w * 0.16, w * 0.34, h * 0.62, glassMat, 20);
    cyl(g, 0, h * 0.91, 0, w * 0.12, w * 0.16, h * 0.14, metalMat, 18);
    addMesh(g, new T.SphereGeometry(w * 0.15, 12, 10), waxMat, 0.008, h * 0.42, 0);
    addMesh(g, new T.SphereGeometry(w * 0.11, 12, 10), waxMat, -0.01, h * 0.62, 0.006);
    addMesh(g, new T.SphereGeometry(w * 0.08, 10, 8), waxMat, 0.005, h * 0.74, -0.004);
    const pt = new T.PointLight(hexInt(accent), 0.85, 3.6, 1.6);
    pt.userData.lampScale = 0.6;
    pt.position.set(0, h * 0.56, 0);
    g.add(pt);
    lamps.push(pt);
  } else if (item.type === "desk_led_clock") {
    const bodyMat = m(primary, "metal");
    const faceMat = makeClockFaceMaterial(accent, patchMaterial);
    box(g, 0, h / 2, 0, w, h, d, bodyMat, 0.008);
    box(g, 0, h / 2, d / 2 + 0.002, w - 0.016, h - 0.016, 0.004, faceMat);
  } else if (item.type === "plant_stand") {
    const standMat = m(accent, "wood");
    const leafMat = m(primary, "fabric");
    const potMat = m("#e4dcd0", "stone");
    cyl(g, 0, h * 0.45, 0, 0.018, 0.022, h * 0.9, standMat, 14);
    const tiers = [
      [-w * 0.26, h * 0.34, d * 0.2, 0.1],
      [w * 0.24, h * 0.62, -d * 0.16, 0.11],
      [-w * 0.04, h * 0.9, d * 0.02, 0.12],
    ];
    for (const [px, py, pz, r] of tiers) {
      box(g, px / 2, py - 0.04, pz / 2, Math.hypot(px, pz) + 0.04, 0.018, 0.032, standMat).rotation.y = Math.atan2(-pz, px);
      cyl(g, px, py, pz, r, r, 0.02, standMat, 18);
      cyl(g, px, py + 0.075, pz, r * 0.72, r * 0.56, 0.13, potMat, 16);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const leaf = addMesh(g, new T.SphereGeometry(r * 0.52, 10, 8), leafMat, px + Math.cos(a) * r * 0.5, py + 0.18 + (i % 2) * 0.03, pz + Math.sin(a) * r * 0.5);
        leaf.scale.set(1.2, 0.35, 0.7);
        leaf.rotation.y = a;
      }
    }
  } else if (item.type === "floor_cushion") {
    const clothMat = m(primary, "knit");
    const tuftMat = m(accent, "fabric");
    cyl(g, 0, h / 2, 0, w * 0.48, w * 0.5, h * 0.9, clothMat, 28);
    addMesh(g, new T.SphereGeometry(w * 0.47, 24, 14), clothMat, 0, h * 0.48, 0).scale.set(1, (h / w) * 0.95, 1);
    cyl(g, 0, h * 0.95, 0, 0.035, 0.035, 0.022, tuftMat, 14);
  } else if (item.type === "display_shelf") {
    const fb = new T.Group();
    g.add(fb);
    const woodMat = m(primary, "wood");
    const ledMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        emissive: hexInt(accent),
        emissiveIntensity: 1.35,
        roughness: 0.3,
      }),
    );
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        box(fb, sx * (w / 2 - 0.014), h / 2, sz * (d / 2 - 0.014), 0.022, h, 0.022, blackMetal, 0.003);
      }
      for (const ry of [0.35, 0.92, 1.48]) {
        box(fb, sx * (w / 2 - 0.014), ry, 0, 0.012, 0.014, d - 0.03, blackMetal);
      }
    }
    const tierYs = [0.1, 0.46, 0.84, 1.22, h - 0.14];
    tierYs.forEach((sy, idx) => {
      box(fb, 0, sy, 0, w - 0.02, 0.026, d - 0.02, woodMat, 0.005);
      if (idx >= 1) {
        box(fb, 0, sy - 0.017, -d * 0.32, w - 0.08, 0.007, 0.014, ledMat);
      }
    });
    box(fb, 0, h - 0.015, 0, w - 0.02, 0.026, d - 0.02, woodMat, 0.005);
    box(fb, -w * 0.22, tierYs[0] + 0.13, 0, w * 0.4, 0.24, d * 0.78, m("#2f333e", "knit"), 0.015);
    box(fb, w * 0.22, tierYs[0] + 0.13, 0, w * 0.4, 0.24, d * 0.78, m("#464b59", "knit"), 0.015);
    const bookCols = ["#9b2226", "#2a5d84", "#d49b38", "#3d7055", "#ece4d8"];
    for (let b = 0; b < 5; b++) {
      box(fb, -w * 0.32 + b * 0.044, tierYs[1] + 0.125, 0, 0.034, 0.22, d * 0.64, m(bookCols[b], "fabric"), 0.004);
    }
    cyl(fb, w * 0.22, tierYs[1] + 0.11, 0, 0.048, 0.06, 0.19, m("#e6dfd3", "stone"), 16);
    box(fb, -w * 0.2, tierYs[2] + 0.024, 0, 0.18, 0.022, 0.09, blackMetal, 0.003);
    box(fb, -w * 0.2, tierYs[2] + 0.052, 0, 0.15, 0.03, 0.056, m("#1c2d54", "metal"), 0.006);
    box(fb, w * 0.2, tierYs[2] + 0.024, 0, 0.18, 0.022, 0.09, blackMetal, 0.003);
    box(fb, w * 0.2, tierYs[2] + 0.052, 0, 0.15, 0.03, 0.056, m("#d82626", "metal"), 0.006);
    const orbMat = patchMaterial(
      new T.MeshStandardMaterial({ color: 0x38d9ff, emissive: 0x00b4ff, emissiveIntensity: 1.5, roughness: 0.2 }),
    );
    cyl(fb, -w * 0.22, tierYs[3] + 0.025, 0, 0.045, 0.052, 0.03, brass, 14);
    addMesh(fb, new T.SphereGeometry(0.055, 16, 12), orbMat, -w * 0.22, tierYs[3] + 0.09, 0);
    cyl(fb, w * 0.22, tierYs[3] + 0.06, 0, 0.045, 0.035, 0.09, m("#d8cfc2", "stone"), 14);
    addMesh(fb, new T.SphereGeometry(0.062, 12, 10), m("#3f7848", "fabric"), w * 0.22, tierYs[3] + 0.135, 0);
    addMesh(fb, new T.SphereGeometry(0.038, 12, 10), m("#262830", "metal"), 0.02, tierYs[3] + 0.055, 0.02);
    addMesh(fb, new T.SphereGeometry(0.072, 16, 12), m("#d82d2d", "metal"), -w * 0.16, tierYs[4] + 0.085, 0.02);
    box(fb, -w * 0.16, tierYs[4] + 0.092, 0.072, 0.095, 0.036, 0.028, m("#111520", "metal"), 0.005);
    const miniPrint = box(fb, w * 0.18, tierYs[4] + 0.11, -d * 0.14, 0.14, 0.18, 0.015, makeArtMaterial("#4d7894", "f1", patchMaterial), 0.003);
    miniPrint.rotation.x = -0.22;

    const pt = new T.PointLight(hexInt(accent), 0.55, 3.0, 1.6);
    pt.userData.lampScale = 0.42;
    pt.position.set(0, h * 0.62, d * 0.25);
    g.add(pt);
    lamps.push(pt);

    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-display-shelf.glb",
        [w / 0.64, h / 1.86, d / 0.36],
        (cloned) => {
          if (cloned.name === "PrimaryWood" && primary.toLowerCase() !== "#6e4c34") {
            cloned.color.setHex(hexInt(primary));
          } else if (cloned.name === "ShelfLED") {
            cloned.color.setHex(hexInt(accent));
            cloned.emissive.setHex(hexInt(accent));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "custom_glb" && (item.modelUrl || item.polyhavenId)) {
    const placeholder = box(
      g,
      0,
      h / 2,
      0,
      w,
      h,
      d,
      patchMaterial(
        new T.MeshStandardMaterial({
          color: 0x5ce1ff,
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        }),
      ),
    );
    const mountLoadedModel = (model) => {
      if (!g.parent) return;
      g.remove(placeholder);
      placeholder.geometry.dispose();
      placeholder.material.dispose();

      model.updateMatrixWorld(true);

      // Compute bounds manually using Vector3 (Box3 is not exported by ./three.js)
      let minX = Infinity,
        minY = Infinity,
        minZ = Infinity;
      let maxX = -Infinity,
        maxY = -Infinity,
        maxZ = -Infinity;
      const corner = new T.Vector3();

      model.traverse((obj) => {
        if (!obj.isMesh || !obj.geometry) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map((matItem) => patchMaterial(matItem.clone()));
        } else if (obj.material) {
          obj.material = patchMaterial(obj.material.clone());
        }
        if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
        const bb = obj.geometry.boundingBox;
        if (!bb) return;
        for (const bx of [bb.min.x, bb.max.x]) {
          for (const by of [bb.min.y, bb.max.y]) {
            for (const bz of [bb.min.z, bb.max.z]) {
              corner.set(bx, by, bz).applyMatrix4(obj.matrixWorld);
              if (corner.x < minX) minX = corner.x;
              if (corner.y < minY) minY = corner.y;
              if (corner.z < minZ) minZ = corner.z;
              if (corner.x > maxX) maxX = corner.x;
              if (corner.y > maxY) maxY = corner.y;
              if (corner.z > maxZ) maxZ = corner.z;
            }
          }
        }
      });

      if (Number.isFinite(minX)) {
        const curW = Math.max(0.001, maxX - minX);
        const curH = Math.max(0.001, maxY - minY);
        const curD = Math.max(0.001, maxZ - minZ);
        const scale = h / curH;
        model.scale.setScalar(scale);
        model.position.set(
          -((minX + maxX) / 2) * scale,
          -minY * scale,
          -((minZ + maxZ) / 2) * scale,
        );
        g.userData.loadedBounds = {
          w: Number((curW * scale).toFixed(2)),
          h: Number((curH * scale).toFixed(2)),
          d: Number((curD * scale).toFixed(2)),
        };
      }
      g.add(model);
      if (onModelReady) onModelReady(g);
    };

    if (item.polyhavenId) {
      loadPolyhavenModel(item.polyhavenId)
        .then((template) => mountLoadedModel(template.clone(true)))
        .catch((err) => {
          console.error("Poly Haven model load failed:", err);
        });
    } else {
      if (!sharedGltfLoader) sharedGltfLoader = new T.GLTFLoader();
      sharedGltfLoader.load(
        item.modelUrl,
        (gltf) => mountLoadedModel(gltf.scene),
        undefined,
        (err) => {
          console.error("GLB load failed:", err);
        },
      );
    }
  } else if (item.type === "tall_plant") {
    const leafMat = m(primary, "fabric");
    const potMat = m(accent, "stone");
    const stemMat = m("#5d4531", "wood");
    cyl(g, 0, h * 0.12, 0, w * 0.36, w * 0.28, h * 0.24, potMat, 24);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.39996;
      const frac = i / 6;
      const stemH = h * (0.35 + frac * 0.48);
      const tilt = 0.15 + (1 - frac) * 0.25;
      const stem = cyl(g, Math.sin(a) * w * 0.12, h * 0.22 + stemH * 0.42, Math.cos(a) * d * 0.12, 0.01, 0.014, stemH, stemMat, 8);
      stem.rotation.z = -Math.sin(a) * tilt;
      stem.rotation.x = Math.cos(a) * tilt;
      const leaf = addMesh(g, new T.SphereGeometry(w * 0.24, 14, 10), leafMat, Math.sin(a) * w * (0.22 + (1 - frac) * 0.18), h * 0.24 + stemH * 0.85, Math.cos(a) * d * (0.22 + (1 - frac) * 0.18));
      leaf.scale.set(1.2, 0.32, 0.72);
      leaf.rotation.y = a;
    }
  } else if (item.type === "small_plant") {
    const leafMat = m(primary, "fabric");
    const potMat = m(accent, "stone");
    cyl(g, 0, h * 0.22, 0, w * 0.38, w * 0.28, h * 0.44, potMat, 20);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      const leaf = addMesh(g, new T.SphereGeometry(w * 0.22, 12, 10), leafMat, Math.sin(a) * w * 0.24, h * 0.62 + (i % 2) * 0.06, Math.cos(a) * d * 0.24);
      leaf.scale.set(1.15, 0.35, 0.65);
      leaf.rotation.y = a;
    }
  } else if (item.type === "floor_lamp") {
    const poleMat = m(primary, "metal");
    const shadeMat = m(accent, "fabric");
    cyl(g, 0, 0.02, 0, w * 0.45, w * 0.48, 0.04, poleMat, 28);
    cyl(g, 0, (h - 0.22) / 2, 0, 0.016, 0.018, h - 0.22, poleMat, 14);
    const shade = cyl(g, 0, h - 0.14, 0, w * 0.38, w * 0.48, 0.28, shadeMat, 28);
    shade.castShadow = false;
    const pt = new T.PointLight(0xffd7a3, 1.0, 6.0, 1.5);
    pt.position.set(0, h - 0.14, 0);
    g.add(pt);
    lamps.push(pt);
  } else if (item.type === "desk_lamp") {
    const fb = new T.Group();
    g.add(fb);
    const baseMat = m("#d4b183", "wood");
    const shadeMat = patchMaterial(
      new T.MeshStandardMaterial({
        color: hexInt(accent),
        emissive: hexInt(accent),
        emissiveIntensity: 1.05,
        roughness: 0.55,
        side: T.DoubleSide,
      }),
    );
    box(fb, 0, 0.018, 0, w * 0.78, 0.036, d * 0.78, baseMat, 0.006);
    const shade = box(fb, 0, h * 0.56, 0, w * 0.82, h * 0.78, d * 0.82, shadeMat, 0.012);
    shade.castShadow = false;
    const pt = new T.PointLight(hexInt(accent), 1.05, 4.5, 1.5);
    pt.position.set(0, h * 0.58, 0);
    g.add(pt);
    lamps.push(pt);
    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        "./models/sams-lamp.glb",
        [w / 0.14, h / 0.3, d / 0.14],
        (cloned) => {
          if (cloned.name === "LampShade") {
            cloned.color.setHex(hexInt(accent));
            cloned.emissive.setHex(hexInt(accent));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else if (item.type === "speaker_stand") {
    const cabMat = m(primary, "metal");
    const coneMat = m(accent, "metal");
    cyl(g, 0, 0.018, 0, w * 0.42, w * 0.45, 0.036, cabMat, 20);
    cyl(g, 0, h * 0.38, 0, 0.025, 0.025, h * 0.72, cabMat, 14);
    box(g, 0, h * 0.84, 0, w * 0.75, h * 0.32, d * 0.8, cabMat, 0.015);
    cyl(g, 0, h * 0.8, d * 0.41, w * 0.22, w * 0.22, 0.012, coneMat, 20).rotation.x = Math.PI / 2;
    cyl(g, 0, h * 0.92, d * 0.41, w * 0.1, w * 0.1, 0.012, brass, 16).rotation.x = Math.PI / 2;
  } else if (
    item.type === "collector_cabinet" ||
    item.type === "tcg_frame" ||
    item.type === "f1_shelf" ||
    item.type === "round_coffee_table" ||
    item.type === "layered_curtains" ||
    item.type === "lounge_sofa" ||
    item.type === "synth_rack" ||
    item.type === "arcade_cab" ||
    item.type === "katana_rack" ||
    item.type === "bonsai_stand"
  ) {
    const glbSpecs = {
      collector_cabinet: { url: "./models/sams-collector-cabinet.glb", base: [0.78, 1.68, 0.38], lightY: 1.25, lightInt: 0.9 },
      tcg_frame:         { url: "./models/sams-tcg-frame.glb",         base: [0.62, 0.50, 0.045], lightY: 0.0, lightInt: 0.45, centered: true },
      f1_shelf:          { url: "./models/sams-f1-shelf.glb",          base: [0.76, 0.24, 0.22], lightY: -0.05, lightInt: 0.5, centered: true },
      round_coffee_table:{ url: "./models/sams-coffee-table.glb",      base: [0.76, 0.38, 0.76] },
      layered_curtains:  { url: "./models/sams-layered-curtains.glb",  base: [1.84, 2.05, 0.16] },
      lounge_sofa:       { url: "./models/sams-loveseat.glb",          base: [1.36, 0.78, 0.76] },
      synth_rack:        { url: "./models/sams-synth-rack.glb",        base: [0.78, 0.92, 0.42], lightY: 0.88, lightInt: 0.45 },
      arcade_cab:        { url: "./models/sams-arcade.glb",            base: [0.56, 1.54, 0.56], lightY: 1.35, lightInt: 0.85 },
      katana_rack:       { url: "./models/sams-katana-rack.glb",       base: [0.86, 0.48, 0.12], lightY: 0.0, lightInt: 0.65, centered: true },
      bonsai_stand:      { url: "./models/sams-bonsai-stand.glb",      base: [0.46, 0.98, 0.46], lightY: 0.92, lightInt: 0.75 },
    };
    const spec = glbSpecs[item.type];
    const fb = new T.Group();
    g.add(fb);
    box(fb, 0, spec.centered ? 0 : h / 2, 0, w, h, d, m(primary, "metal"), 0.01);
    if (spec.lightInt) {
      const pt = new T.PointLight(hexInt(accent), spec.lightInt, 3.8, 1.5);
      pt.position.set(0, spec.lightY, spec.centered ? d + 0.08 : -d * 0.35);
      g.add(pt);
      lamps.push(pt);
    }
    if (!item.useProcedural) {
      attachBlenderGlb(
        g,
        fb,
        spec.url,
        [w / spec.base[0], h / spec.base[1], d / spec.base[2]],
        (cloned) => {
          if (cloned.name === "PrimaryMat") {
            cloned.color.setHex(hexInt(primary));
          } else if (cloned.name === "AccentMat") {
            cloned.color.setHex(hexInt(accent));
          } else if (cloned.name === "AccentGlow") {
            cloned.color.setHex(hexInt(accent));
            cloned.emissive.setHex(hexInt(accent));
          }
        },
        patchMaterial,
        onModelReady,
      );
    }
  } else {
    box(g, 0, h / 2, 0, w, h, d, m(primary, "wood"), 0.015);
  }

  g.position.set(Number(item.x) || 0, Number(item.y) || 0, Number(item.z) || 0);
  g.rotation.y = ((Number(item.rot) || 0) * Math.PI) / 180;
  return { group: g, lamps };
}

const CENTERED_Y_TYPES = new Set([
  "poster",
  "displate",
  "album_grid",
  "floating_shelf",
  "pegboard",
  "tapestry",
  "neon_sign",
  "hex_panels",
  "hanging_vines",
  "wall_clock",
  "soundbar_tv",
  "display_case",
  "wall_planter",
  "tcg_frame",
  "f1_shelf",
  "katana_rack",
]);

export function getItemVerticalBounds(type, h) {
  if (CENTERED_Y_TYPES.has(type)) {
    return [-h / 2, h / 2];
  }
  return [0, h];
}

export function getSpawnTransform(def, room) {
  void room;
  if (def.wallMounted) {
    return {
      x: 0,
      y: def.y ?? 1.4,
      z: 1.85 - def.d / 2,
      rot: 180,
    };
  }
  return {
    x: (random() - 0.5) * 1.1,
    y: def.y ?? 0,
    z: (random() - 0.5) * 1.1 + 0.3,
    rot: 0,
  };
}
