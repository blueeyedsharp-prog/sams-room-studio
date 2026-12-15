// Live LED effect generator + optional Web Audio mic reactivity.

export const PALETTES = {
  cozy: {
    name: "Cozy Warm",
    stops: [
      [255, 148, 74],
      [255, 198, 130],
      [255, 112, 62],
    ],
  },
  sunset: {
    name: "Sunset",
    stops: [
      [255, 94, 58],
      [255, 168, 76],
      [196, 69, 155],
      [88, 62, 198],
    ],
  },
  lofi: {
    name: "Lo-Fi Dusk",
    stops: [
      [120, 86, 255],
      [235, 108, 168],
      [255, 174, 107],
    ],
  },
  cyber: {
    name: "Cyberpunk",
    stops: [
      [0, 232, 255],
      [128, 56, 255],
      [255, 36, 142],
    ],
  },
  forest: {
    name: "Forest Moss",
    stops: [
      [58, 196, 112],
      [148, 224, 96],
      [34, 128, 116],
    ],
  },
  ocean: {
    name: "Deep Ocean",
    stops: [
      [24, 120, 255],
      [0, 218, 210],
      [104, 150, 255],
    ],
  },
  aurora: {
    name: "Aurora",
    stops: [
      [38, 240, 165],
      [48, 168, 255],
      [172, 78, 255],
    ],
  },
};

export const KELVIN_PRESETS = [
  { label: "2200K", hex: "#ff933c" },
  { label: "2700K", hex: "#ffad62" },
  { label: "3000K", hex: "#ffbd82" },
  { label: "4000K", hex: "#ffd9b8" },
  { label: "5500K", hex: "#fff3ea" },
  { label: "6500K", hex: "#eef5ff" },
];

export function hexToRgb(hex) {
  const clean = (hex || "#ffffff").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "f");
  const num = parseInt(full, 16) || 0xffffff;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function samplePalette(paletteKey, t) {
  const stops = (PALETTES[paletteKey] || PALETTES.sunset).stops;
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * stops.length;
  const i0 = Math.floor(scaled) % stops.length;
  const i1 = (i0 + 1) % stops.length;
  const frac = scaled - Math.floor(scaled);
  const a = stops[i0],
    b = stops[i1];
  return [
    a[0] + (b[0] - a[0]) * frac,
    a[1] + (b[1] - a[1]) * frac,
    a[2] + (b[2] - a[2]) * frac,
  ];
}

export function createEffectsEngine() {
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let freqData = null;
  let micActive = false;

  async function enableMic() {
    if (micActive) return true;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone capture is unavailable in this browser.");
    }
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(analyser);
    freqData = new Uint8Array(analyser.frequencyBinCount);
    micActive = true;
    return true;
  }

  function disableMic() {
    micActive = false;
    if (micStream) {
      for (const track of micStream.getTracks()) track.stop();
      micStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    analyser = null;
    freqData = null;
  }

  function getAudioBands(timeSec, bpm) {
    if (micActive && analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      const avg = (from, to) => {
        let sum = 0;
        for (let i = from; i < to; i++) sum += freqData[i];
        return sum / Math.max(1, (to - from) * 255);
      };
      return {
        bass: Math.min(1, avg(0, 8) * 1.6),
        mid: Math.min(1, avg(8, 36) * 1.7),
        high: Math.min(1, avg(36, 96) * 2.0),
      };
    }
    const beatsPerSec = Math.max(60, Math.min(180, bpm || 118)) / 60;
    const phase = (timeSec * beatsPerSec) % 1;
    const kick = Math.exp(-phase * 6.2);
    const snarePhase = ((timeSec * beatsPerSec + 0.5) % 1);
    const mid = 0.35 + 0.65 * Math.exp(-snarePhase * 7.5);
    const high =
      0.3 + 0.35 * Math.sin(timeSec * 9.3) + 0.35 * Math.sin(timeSec * 15.7);
    return {
      bass: Math.min(1, 0.25 + 0.75 * kick),
      mid: Math.min(1, mid),
      high: Math.max(0.1, Math.min(1, high)),
    };
  }

  function renderFrame(frame, strips, totalLeds, timeSec, lighting) {
    if (!totalLeds || frame.length < totalLeds * 3) return;
    const effect = lighting.effect || "zones";
    const palette = lighting.palette || "sunset";
    const speed = 0.2 + (lighting.speed ?? 0.5) * 1.8;
    const bands =
      effect === "music"
        ? getAudioBands(timeSec, lighting.audioBpm || 118)
        : null;

    for (const strip of strips) {
      const [sr, sg, sb] = hexToRgb(strip.color);
      const n = strip.n;
      for (let i = 0; i < n; i++) {
        const idx = (strip.offset + i) * 3;
        if (!strip.enabled) {
          frame[idx] = frame[idx + 1] = frame[idx + 2] = 0;
          continue;
        }
        const u = n > 1 ? i / (n - 1) : 0;
        const pos = strip.ledPositions[i];
        const spatial = pos
          ? (pos.x * 0.18 + pos.y * 0.26 + pos.z * 0.18)
          : u;

        let r = sr,
          g = sg,
          b = sb;

        if (effect === "zones") {
          // Subtle living warmth variation across the strip so zones still feel alive.
          const shimmer = 0.94 + 0.06 * Math.sin(timeSec * 1.4 + u * 6.28);
          r = sr * shimmer;
          g = sg * shimmer;
          b = sb * shimmer;
        } else if (effect === "solid") {
          const [pr, pg, pb] = samplePalette(palette, 0.12);
          const mix = strips[0]?.color ? hexToRgb(strips[0].color) : [pr, pg, pb];
          r = mix[0];
          g = mix[1];
          b = mix[2];
        } else if (effect === "gradient") {
          [r, g, b] = samplePalette(palette, spatial + timeSec * speed * 0.08);
        } else if (effect === "wave") {
          const wave = 0.5 + 0.5 * Math.sin(spatial * 6.0 - timeSec * speed * 2.8);
          const [cr, cg, cb] = samplePalette(palette, spatial * 0.8 + timeSec * 0.05);
          const scale = 0.25 + 0.75 * wave;
          r = cr * scale;
          g = cg * scale;
          b = cb * scale;
        } else if (effect === "breathing") {
          const breath = 0.28 + 0.72 * (0.5 + 0.5 * Math.sin(timeSec * speed * 1.6));
          r = sr * breath;
          g = sg * breath;
          b = sb * breath;
        } else if (effect === "comet") {
          const head = (timeSec * speed * 0.55) % 1;
          let dist = head - u;
          if (dist < 0) dist += 1;
          const tail = Math.exp(-dist * 7.5);
          const [cr, cg, cb] = samplePalette(palette, u * 0.5 + timeSec * 0.08);
          r = sr * 0.12 + cr * tail;
          g = sg * 0.12 + cg * tail;
          b = sb * 0.12 + cb * tail;
        } else if (effect === "fire") {
          const flicker =
            0.55 +
            0.25 * Math.sin(timeSec * 11.3 + i * 0.9) +
            0.2 * Math.sin(timeSec * 17.1 - i * 1.7);
          const heat = Math.max(0.15, Math.min(1.0, flicker * (1.0 - 0.35 * u)));
          r = 255 * heat;
          g = 115 * heat * heat;
          b = 24 * heat * heat * heat;
        } else if (effect === "music") {
          const distCenter = Math.abs(u - 0.5) * 2;
          const bar = Math.max(0, 1 - Math.max(0, distCenter - bands.bass) * 4.5);
          const [cr, cg, cb] = samplePalette(
            palette,
            u * 0.7 + timeSec * 0.15 + bands.mid * 0.3,
          );
          const level = Math.min(1, 0.18 + bands.bass * 0.55 + bar * 0.65 + bands.high * 0.2);
          r = cr * level;
          g = cg * level;
          b = cb * level;
        }

        frame[idx] = Math.max(0, Math.min(255, Math.round(r)));
        frame[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
        frame[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      }
    }
  }

  return {
    enableMic,
    disableMic,
    isMicActive: () => micActive,
    renderFrame,
  };
}
