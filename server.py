"""Local dev server for Sam's Room Studio."""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import posixpath
import re
import sys
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
CONFIG_PATH = ROOT / "room-config.json"
ASSETS_DIR = ROOT / "assets"
ALLOWED_UPLOAD_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".glb"}

CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".glb": "model/gltf-binary",
    ".gltf": "model/gltf+json",
}

REQUIRED_CONFIG_KEYS = ("room", "openings", "items", "strips", "lighting")


def validate_config(data: Any) -> dict[str, Any]:
    """Validate incoming room configuration payload."""
    if not isinstance(data, dict):
        raise ValueError("Config must be a JSON object")
    for key in REQUIRED_CONFIG_KEYS:
        if key not in data:
            raise ValueError(f"Missing required key: {key}")
    if not isinstance(data["room"], dict):
        raise ValueError("'room' must be an object")
    for list_key in ("openings", "items", "strips"):
        if not isinstance(data[list_key], list):
            raise ValueError(f"'{list_key}' must be a list")
    if not isinstance(data["lighting"], dict):
        raise ValueError("'lighting' must be an object")
    return data


def read_config() -> dict[str, Any]:
    """Load persisted room-config.json."""
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def write_config(data: dict[str, Any]) -> None:
    """Atomically write validated config to room-config.json."""
    tmp_path = CONFIG_PATH.with_suffix(".json.tmp")
    tmp_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp_path, CONFIG_PATH)


def path_length_meters(points: list[list[float]]) -> float:
    """Compute polyline length in meters."""
    total = 0.0
    for i in range(1, len(points)):
        a, b = points[i - 1], points[i]
        total += math.sqrt(
            (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2
        )
    return total


def build_wled_export(config: dict[str, Any]) -> dict[str, Any]:
    """Build WLED hardware summary + music-studio compatible stripPaths."""
    strip_paths = []
    wled_strips = []
    total_leds = 0
    total_peak_amps = 0.0
    total_typical_amps = 0.0

    for strip in config.get("strips", []):
        points = strip.get("path") or []
        length_m = path_length_meters(points)
        density = float(strip.get("density", 60))
        leds = max(2, int(round(length_m * density))) if len(points) >= 2 else 0
        enabled = bool(strip.get("enabled", True))
        peak_amps = round(leds * 0.055, 2)
        typical_amps = round(leds * 0.025, 2)

        strip_paths.append(
            {
                "id": strip.get("id", "strip"),
                "name": strip.get("name", "Strip"),
                "n": leds,
                "path": points,
            }
        )
        wled_strips.append(
            {
                "id": strip.get("id"),
                "name": strip.get("name"),
                "enabled": enabled,
                "lengthMeters": round(length_m, 3),
                "lengthFeet": round(length_m * 3.28084, 2),
                "densityPerMeter": density,
                "ledCount": leds,
                "voltage": 5,
                "estimatedPeakAmps5V": peak_amps,
                "estimatedTypicalAmps5V": typical_amps,
                "color": strip.get("color", "#ffffff"),
                "diffuser": bool(strip.get("diffuser", True)),
            }
        )
        if enabled:
            total_leds += leds
            total_peak_amps += peak_amps
            total_typical_amps += typical_amps

    return {
        "room": config.get("room", {}),
        "stripPaths": strip_paths,
        "wledSummary": {
            "activeLeds": total_leds,
            "recommendedPsuVoltage": 5,
            "estimatedPeakAmps": round(total_peak_amps, 2),
            "estimatedTypicalAmps": round(total_typical_amps, 2),
            "recommendedMaxBrightnessCurrentLimitMa": int(round(total_typical_amps * 1000)),
            "strips": wled_strips,
        },
    }


class StudioHandler(BaseHTTPRequestHandler):
    """Serve static assets and room config API."""

    protocol_version = "HTTP/1.1"

    def log_message(self, format: str, *args: Any) -> None:
        # Keep daemon logs concise.
        sys.stderr.write(f"[studio] {self.address_string()} - {format % args}\n")

    def send_bytes(
        self,
        body: bytes,
        content_type: str,
        status: int = HTTPStatus.OK,
        extra_headers: dict[str, str] | None = None,
    ) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        if not getattr(self, "_head_only", False):
            self.wfile.write(body)

    def send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_bytes(body, "application/json; charset=utf-8", status=status)

    def do_HEAD(self) -> None:
        self._head_only = True
        try:
            self.do_GET()
        finally:
            self._head_only = False

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        req_path = unquote(parsed.path)

        if req_path == "/api/config":
            try:
                self.send_json(read_config())
            except Exception as exc:
                self.send_json({"error": str(exc)}, status=HTTPStatus.INTERNAL_SERVER_ERROR)
            return

        if req_path == "/api/export-wled":
            try:
                self.send_json(build_wled_export(read_config()))
            except Exception as exc:
                self.send_json({"error": str(exc)}, status=HTTPStatus.INTERNAL_SERVER_ERROR)
            return

        if req_path == "/three.js":
            plain_path = ROOT / "three.js"
            if plain_path.is_file():
                self.send_bytes(plain_path.read_bytes(), "text/javascript; charset=utf-8")
                return
            gz_path = ROOT / "three.js.gz"
            if not gz_path.is_file():
                self.send_json({"error": "three.js missing"}, status=HTTPStatus.NOT_FOUND)
                return
            self.send_bytes(
                gz_path.read_bytes(),
                "text/javascript; charset=utf-8",
                extra_headers={"Content-Encoding": "gzip"},
            )
            return

        if req_path == "/":
            req_path = "/index.html"

        clean_rel = posixpath.normpath(req_path).lstrip("/")
        if clean_rel.startswith("..") or clean_rel == ".":
            self.send_json({"error": "Forbidden"}, status=HTTPStatus.FORBIDDEN)
            return

        target = (ROOT / clean_rel).resolve()
        if not target.is_relative_to(ROOT) or not target.is_file():
            self.send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)
            return

        ctype = CONTENT_TYPES.get(target.suffix.lower())
        if not ctype:
            self.send_json({"error": "Unsupported file type"}, status=HTTPStatus.FORBIDDEN)
            return

        self.send_bytes(target.read_bytes(), ctype)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path == "/api/upload":
            self._handle_upload()
            return
        if parsed.path != "/api/config":
            self.send_json({"error": "Not found"}, status=HTTPStatus.NOT_FOUND)
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json({"error": "Invalid Content-Length"}, status=HTTPStatus.BAD_REQUEST)
            return

        if length <= 0 or length > 2 * 1024 * 1024:
            self.send_json({"error": "Payload size out of bounds"}, status=HTTPStatus.BAD_REQUEST)
            return

        try:
            raw = self.rfile.read(length)
            data = validate_config(json.loads(raw.decode("utf-8")))
            write_config(data)
            self.send_json({"ok": True})
        except (json.JSONDecodeError, ValueError) as exc:
            self.send_json({"error": str(exc)}, status=HTTPStatus.BAD_REQUEST)
        except Exception as exc:
            self.send_json({"error": str(exc)}, status=HTTPStatus.INTERNAL_SERVER_ERROR)

    def _handle_upload(self) -> None:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            self.send_json({"error": "Invalid Content-Length"}, status=HTTPStatus.BAD_REQUEST)
            return

        if length <= 0 or length > 16 * 1024 * 1024:
            self.send_json({"error": "Upload size must be between 1B and 16MB"}, status=HTTPStatus.BAD_REQUEST)
            return

        raw_name = unquote(self.headers.get("X-Filename", "upload.bin"))
        ext = Path(raw_name).suffix.lower()
        if ext not in ALLOWED_UPLOAD_EXTS:
            self.send_json({"error": f"Unsupported file extension: {ext}"}, status=HTTPStatus.BAD_REQUEST)
            return

        stem = re.sub(r"[^a-zA-Z0-9_-]", "-", Path(raw_name).stem).strip("-")[:40] or "asset"
        raw = self.rfile.read(length)
        digest = hashlib.sha256(raw).hexdigest()[:8]
        safe_name = f"{stem}-{digest}{ext}"

        try:
            ASSETS_DIR.mkdir(parents=True, exist_ok=True)
            dest = ASSETS_DIR / safe_name
            tmp = dest.with_suffix(dest.suffix + ".tmp")
            tmp.write_bytes(raw)
            os.replace(tmp, dest)
            self.send_json({"ok": True, "url": f"./assets/{safe_name}"})
        except Exception as exc:
            self.send_json({"error": str(exc)}, status=HTTPStatus.INTERNAL_SERVER_ERROR)


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Sam's Room Studio local dev server.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8765")))
    args = parser.parse_args()

    server = ThreadingHTTPServer((args.host, args.port), StudioHandler)
    print(f"Sam's Room Studio running at http://{args.host}:{args.port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
