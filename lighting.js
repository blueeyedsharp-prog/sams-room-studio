// Generalized real-time analytical line-light + opal diffuser engine
// adapted from music-studio's light.js & diffusion.js for dynamic & scanned rooms.
import * as T from "./three.js";

export const MAX_SEGMENTS = 16;
const WIDTH = 128;
const ROWS = 20;
const ATLAS_HEIGHT = ROWS * MAX_SEGMENTS;

const GAMMA = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.8);
const KERNEL = [0.39, 0.237, 0.068];

export function pathLength(points) {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    len += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  return len;
}

export function stripLedCount(strip) {
  if (!strip.path || strip.path.length < 2) return 0;
  const density = Number(strip.density) || 60;
  return Math.max(2, Math.round(pathLength(strip.path) * density));
}

function buildSegmentWeights(start, end, offset, count) {
  const axis = end.clone().sub(start);
  const length = Math.max(0.001, axis.length());
  axis.divideScalar(length);
  const weights = new Float32Array(WIDTH * ROWS * count);
  const denom = Math.max(1, count - 1);
  for (let y = 0; y < ROWS; y++) {
    const radius = 0.018 * Math.pow(320, y / (ROWS - 1));
    for (let x = 0; x < WIDTH; x++) {
      const along = (length * x) / (WIDTH - 1);
      for (let i = 0; i < count; i++) {
        const dx = along - (length * i) / denom;
        weights[(y * WIDTH + x) * count + i] =
          0.022 / (radius * radius + dx * dx);
      }
    }
  }
  return { start, axis, length, offset, count, weights };
}

function illuminateSegment(seg, rgb, data, base) {
  const { weights, offset, count } = seg;
  for (let j = 0, k = 0; j < WIDTH * ROWS; j++) {
    let r = 0,
      g = 0,
      b = 0;
    for (let i = offset * 3, end = i + count * 3; i < end; i += 3) {
      const f = weights[k++];
      r += f * rgb[i];
      g += f * rgb[i + 1];
      b += f * rgb[i + 2];
    }
    const p = base + 4 * j;
    data[p] = Math.min(255, 50 * Math.sqrt(r));
    data[p + 1] = Math.min(255, 50 * Math.sqrt(g));
    data[p + 2] = Math.min(255, 50 * Math.sqrt(b));
    data[p + 3] = 255;
  }
}

function buildCurveFromPath(points) {
  const path = new T.CurvePath();
  for (let i = 1; i < points.length; i++) {
    const a = new T.Vector3(...points[i - 1]);
    const b = new T.Vector3(...points[i]);
    if (a.distanceToSquared(b) > 1e-6) {
      path.add(new T.LineCurve3(a, b));
    }
  }
  if (path.curves.length === 0) {
    path.add(
      new T.LineCurve3(new T.Vector3(0, 1, 0), new T.Vector3(0.1, 1, 0)),
    );
  }
  return path;
}

function makeDiffuserMesh(group, strip, curve) {
  const n = strip.n;
  const data = new Uint8Array(n * 4);
  const pixels = new T.DataTexture(
    data,
    n,
    1,
    T.RGBAFormat,
    T.UnsignedByteType,
  );
  pixels.magFilter = pixels.minFilter = T.LinearFilter;
  pixels.needsUpdate = true;

  const hasDiffuser = strip.diffuser !== false;
  const material = new T.ShaderMaterial({
    uniforms: {
      pixels: { value: pixels },
      count: { value: n },
      ambient: { value: hasDiffuser ? 0.12 : 0.05 },
      boost: { value: hasDiffuser ? 1.0 : 1.35 },
    },
    vertexShader: `
      varying float along; varying vec3 N, V;
      void main(){
        along = uv.x;
        vec4 p = modelViewMatrix * vec4(position, 1.);
        N = normalMatrix * normal;
        V = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D pixels;
      uniform float count, ambient, boost;
      varying float along; varying vec3 N, V;
      vec3 sampleLED(float x){
        vec3 s = texture2D(pixels, vec2((x + .5) / count, .5)).rgb;
        return s * s;
      }
      void main(){
        float x = along * (count - 1.);
        vec3 energy = sampleLED(x);
        float cosine = max(0., dot(normalize(N), normalize(V)));
        vec3 milky = vec3(.86, .89, .95) * ambient * (.38 + .62 * cosine);
        vec3 radiance = energy * boost * (9. + 11. * sqrt(cosine));
        gl_FragColor = vec4(milky + radiance, 1.);
      }`,
  });

  const radius = hasDiffuser ? 0.0105 : 0.0065;
  const tubularSegments = Math.max(8, (strip.path.length - 1) * 24);
  const core = new T.Mesh(
    new T.TubeGeometry(curve, tubularSegments, radius, 12, false),
    material,
  );
  core.visible = !!strip.enabled;
  core.userData.stripId = strip.id;
  group.add(core);
  return { core, data, pixels, material };
}

const RAIL_GLSL = `
  const int MAX_SEG = ${MAX_SEGMENTS};
  varying vec3 world;
  uniform sampler2D emission;
  uniform int segCount;
  uniform vec3 segStart[MAX_SEG];
  uniform vec3 segAxis[MAX_SEG];
  uniform float segLen[MAX_SEG];
  uniform float segPower[MAX_SEG];
  uniform vec3 roomMin;
  uniform vec3 roomMax;
  uniform vec3 ambientBounce;

  vec3 rail(vec3 p, vec3 n, float rough, inout vec3 highlights, vec3 a, vec3 axis, float len, float row){
    float x = clamp(dot(p - a, axis), 0., len);
    vec3 delta = a + x * axis - p;
    float d = max(.018, length(delta));
    float v = clamp(log(d / .018) / log(320.), 0., 1.);
    vec2 uv = vec2(
      (x / max(len, .001) * ${WIDTH - 1}. + .5) / ${WIDTH}.,
      (row * ${ROWS}. + .5 + ${ROWS - 1}. * v) / ${ATLAS_HEIGHT}.
    );
    vec3 flux = texture2D(emission, uv).rgb * 5.1;
    float incidence = clamp(dot(n, delta) / d, 0., 1.);
    vec3 light = flux * flux * (1. - smoothstep(3.2, 6.2, d));
    if (rough < .65) {
      vec3 ray = reflect(normalize(p - cameraPosition), n);
      float k = dot(ray, axis);
      vec3 perp = ray - k * axis;
      float reach = max(0., dot(delta, perp) / max(.002, dot(perp, perp)));
      vec3 q = p + reach * ray;
      float u = clamp(dot(q - a, axis), 0., len);
      float miss = length(q - a - axis * u);
      float width = .012 + reach * rough * rough * .44;
      float spec = pow(max(0., 1. - rough), 3.) * max(0., incidence) * .35 / (1. + miss * miss / (width * width));
      highlights += spec * light * .45;
    }
    return light * incidence * (.036 + .046 * smoothstep(.12, .66, d));
  }
`;

export function createLightingEngine() {
  const emissionData = new Uint8Array(WIDTH * ATLAS_HEIGHT * 4);
  const emissionTex = new T.DataTexture(
    emissionData,
    WIDTH,
    ATLAS_HEIGHT,
    T.RGBAFormat,
    T.UnsignedByteType,
  );
  emissionTex.magFilter = emissionTex.minFilter = T.LinearFilter;

  const uniforms = {
    emission: { value: emissionTex },
    segCount: { value: 0 },
    segStart: {
      value: Array.from({ length: MAX_SEGMENTS }, () => new T.Vector3()),
    },
    segAxis: {
      value: Array.from({ length: MAX_SEGMENTS }, () => new T.Vector3(1, 0, 0)),
    },
    segLen: { value: new Float32Array(MAX_SEGMENTS) },
    segPower: { value: new Float32Array(MAX_SEGMENTS) },
    roomMin: { value: new T.Vector3(-1.72, 0.0, -2.08) },
    roomMax: { value: new T.Vector3(1.69, 2.43, 1.87) },
    ambientBounce: { value: new T.Vector3() },
  };

  let activeStrips = [];
  let activeSegments = [];
  let totalLeds = 0;
  let linearBuf = new Float32Array(0);
  let spreadBuf = new Float32Array(0);
  let truncatedSegments = 0;

  function patchMaterial(material) {
    if (!material || !material.isMeshStandardMaterial) return material;
    if (material.userData._samsLitPatched) return material;
    material.userData._samsLitPatched = true;
    material.customProgramCacheKey = () => "sams-room-lit-v2";
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        "varying vec3 world;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          "#include <project_vertex>\nworld = (modelMatrix * vec4(transformed, 1.)).xyz;",
        );
      shader.fragmentShader =
        RAIL_GLSL +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          vec3 normalW = inverseTransformDirection(normal, viewMatrix);
          if (any(isnan(normalW))) normalW = vec3(0., 1., 0.);
          if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight = diffuseColor.rgb * .13;

          vec3 spill = ambientBounce * (.42 + .58 * max(0., normalW.y * .45 + .55));
          vec3 highlights = vec3(0.);
          for (int i = 0; i < MAX_SEG; i++) {
            if (i >= segCount) break;
            spill += segPower[i] * rail(world, normalW, roughnessFactor, highlights, segStart[i], segAxis[i], segLen[i], float(i));
          }

          float wallX = max(0., min(abs(world.x - roomMin.x), abs(roomMax.x - world.x)));
          float wallZ = max(0., min(abs(world.z - roomMin.z), abs(roomMax.z - world.z)));
          float floorY = max(0., world.y - roomMin.y);
          float ceilY = max(0., roomMax.y - world.y);
          float contact = min(min(wallX, wallZ), min(floorY, ceilY));
          float ao = .78 + .22 * smoothstep(0., .18, contact);
          float corner = min(min(max(wallX, wallZ), max(wallX, min(floorY, ceilY))), max(wallZ, min(floorY, ceilY)));
          ao *= .68 + .32 * smoothstep(0., .38, corner);

          float facing = clamp(dot(normalW, normalize(cameraPosition - world)), 0., 1.);
          vec3 sheen = vec3(0.);
          if (roughnessFactor > .88) {
            float grazing = pow(1. - facing, 3.);
            sheen = (.026 + .12 * grazing) * spill + .16 * grazing * outgoingLight;
          }
          outgoingLight = ao * (outgoingLight + diffuseColor.rgb * spill + sheen + highlights);
          #include <opaque_fragment>
        `,
        );
    };
    return material;
  }

  function setRoomBounds(minArr, maxArr) {
    uniforms.roomMin.value.set(minArr[0], minArr[1], minArr[2]);
    uniforms.roomMax.value.set(maxArr[0], maxArr[1], maxArr[2]);
  }

  function rebuildStrips(stripGroup, stripConfigs) {
    while (stripGroup.children.length) {
      const child = stripGroup.children[0];
      stripGroup.remove(child);
      child.geometry?.dispose();
      child.material?.dispose();
    }
    for (const s of activeStrips) {
      s.pixels?.dispose();
    }

    activeStrips = [];
    activeSegments = [];
    totalLeds = 0;
    truncatedSegments = 0;

    let offset = 0;
    for (const cfg of stripConfigs) {
      const points =
        Array.isArray(cfg.path) && cfg.path.length >= 2
          ? cfg.path
          : [
              [0, 1, 0],
              [0.5, 1, 0],
            ];
      const n = stripLedCount({ ...cfg, path: points });
      const curve = buildCurveFromPath(points);
      const strip = {
        id: cfg.id,
        name: cfg.name,
        enabled: cfg.enabled !== false,
        power: cfg.power ?? 1.0,
        color: cfg.color || "#ff8c42",
        density: cfg.density || 60,
        diffuser: cfg.diffuser !== false,
        path: points,
        n,
        offset,
        curve,
        ledPositions: Array.from({ length: n }, (_, i) =>
          curve.getPoint(n > 1 ? i / (n - 1) : 0),
        ),
      };
      Object.assign(strip, makeDiffuserMesh(stripGroup, strip, curve));
      activeStrips.push(strip);

      const totalSpan = Math.max(0.001, pathLength(points));
      let ledCursor = 0;
      for (let i = 1; i < points.length; i++) {
        const a = new T.Vector3(...points[i - 1]);
        const b = new T.Vector3(...points[i]);
        const legLen = a.distanceTo(b);
        if (legLen < 1e-4) continue;
        const isLast = i === points.length - 1;
        const legLeds = isLast
          ? Math.max(2, n - ledCursor)
          : Math.max(2, Math.round((legLen / totalSpan) * n));
        const clampedLeds = Math.min(legLeds, Math.max(2, n - ledCursor));
        if (activeSegments.length < MAX_SEGMENTS) {
          const seg = buildSegmentWeights(
            a,
            b,
            offset + ledCursor,
            clampedLeds,
          );
          seg.strip = strip;
          activeSegments.push(seg);
        } else {
          truncatedSegments += 1;
        }
        ledCursor += clampedLeds;
        if (ledCursor >= n - 1 && !isLast) break;
      }

      offset += n;
    }

    totalLeds = offset;
    linearBuf = new Float32Array(totalLeds * 3);
    spreadBuf = new Float32Array(totalLeds * 3);

    uniforms.segCount.value = activeSegments.length;
    uniforms.segLen.value.fill(0);
    uniforms.segPower.value.fill(0);
    for (let i = 0; i < activeSegments.length; i++) {
      const seg = activeSegments[i];
      uniforms.segStart.value[i].copy(seg.start);
      uniforms.segAxis.value[i].copy(seg.axis);
      uniforms.segLen.value[i] = seg.length;
      uniforms.segPower.value[i] = seg.strip.enabled ? seg.strip.power : 0;
    }
    emissionData.fill(0);
    emissionTex.needsUpdate = true;

    return {
      totalLeds,
      segmentCount: activeSegments.length,
      truncatedSegments,
      strips: activeStrips,
    };
  }

  // Fast live update during 3D handle dragging: swaps TubeGeometry and segment
  // vectors immediately without recalculating weights for every other strip.
  function updateStripGeometryFast(stripCfg) {
    const strip = activeStrips.find((s) => s.id === stripCfg.id);
    if (!strip) return false;
    const points = stripCfg.path;
    if (!points || points.length < 2) return false;

    const curve = buildCurveFromPath(points);
    const radius = strip.diffuser ? 0.0105 : 0.0065;
    const tubularSegments = Math.max(8, (points.length - 1) * 24);
    const nextGeom = new T.TubeGeometry(curve, tubularSegments, radius, 12, false);
    strip.core.geometry.dispose();
    strip.core.geometry = nextGeom;
    strip.curve = curve;
    strip.path = points;

    const mySegs = activeSegments.filter((seg) => seg.strip === strip);
    const legs = [];
    for (let i = 1; i < points.length; i++) {
      const a = new T.Vector3(...points[i - 1]);
      const b = new T.Vector3(...points[i]);
      const len = a.distanceTo(b);
      if (len >= 1e-4) legs.push({ a, b, len });
    }
    if (legs.length !== mySegs.length) {
      return false;
    }

    for (let k = 0; k < mySegs.length; k++) {
      const seg = mySegs[k];
      const { a, b, len } = legs[k];
      const axis = b.clone().sub(a).divideScalar(Math.max(0.001, len));
      seg.start.copy(a);
      seg.axis.copy(axis);
      seg.length = len;
      const globalIdx = activeSegments.indexOf(seg);
      if (globalIdx >= 0) {
        uniforms.segStart.value[globalIdx].copy(a);
        uniforms.segAxis.value[globalIdx].copy(axis);
        uniforms.segLen.value[globalIdx] = len;
      }
    }
    return true;
  }

  function updateFrame(frame, masterBrightness = 1.0) {
    if (!totalLeds) {
      uniforms.ambientBounce.value.set(0, 0, 0);
      return;
    }
    const bright = Math.max(0, Math.min(2, masterBrightness));
    for (let i = 0; i < linearBuf.length; i++) {
      linearBuf[i] = GAMMA[frame[i] || 0] * bright;
    }

    let bounceR = 0,
      bounceG = 0,
      bounceB = 0;
    let activeCount = 0;

    for (const strip of activeStrips) {
      const { n, offset, power, enabled } = strip;
      const gain = enabled ? power : 0;
      for (let i = 0; i < n; i++) {
        const base = 3 * (offset + i);
        for (let channel = 0; channel < 3; channel++) {
          const j = base + channel;
          let sum = KERNEL[0] * linearBuf[j];
          for (let step = 1; step < KERNEL.length; step++) {
            const left = i >= step ? i - step : step - i - 1;
            const right = i + step < n ? i + step : 2 * n - 1 - i - step;
            sum +=
              KERNEL[step] *
              (linearBuf[3 * (offset + left) + channel] +
                linearBuf[3 * (offset + right) + channel]);
          }
          const val = sum * gain;
          spreadBuf[j] = val;
          if (enabled) {
            if (channel === 0) bounceR += val;
            else if (channel === 1) bounceG += val;
            else bounceB += val;
          }
        }
        for (let k = 0; k < 3; k++) {
          strip.data[i * 4 + k] = Math.min(
            255,
            Math.round(255 * Math.sqrt(spreadBuf[base + k])),
          );
        }
        strip.data[i * 4 + 3] = 255;
      }
      if (enabled) activeCount += n;
      strip.pixels.needsUpdate = true;
    }

    for (let i = 0; i < activeSegments.length; i++) {
      const seg = activeSegments[i];
      const base = i * WIDTH * ROWS * 4;
      uniforms.segPower.value[i] = seg.strip.enabled ? seg.strip.power : 0;
      if (seg.strip.enabled) {
        illuminateSegment(seg, spreadBuf, emissionData, base);
      } else {
        emissionData.fill(0, base, base + WIDTH * ROWS * 4);
      }
    }
    emissionTex.needsUpdate = true;

    const norm = Math.max(1, activeCount);
    uniforms.ambientBounce.value.set(
      (bounceR / norm) * 0.24,
      (bounceG / norm) * 0.24,
      (bounceB / norm) * 0.24,
    );
  }

  return {
    patchMaterial,
    setRoomBounds,
    rebuildStrips,
    updateStripGeometryFast,
    updateFrame,
    getStrips: () => activeStrips,
    getTotalLeds: () => totalLeds,
    getSegmentCount: () => activeSegments.length,
    getTruncatedSegments: () => truncatedSegments,
  };
}
