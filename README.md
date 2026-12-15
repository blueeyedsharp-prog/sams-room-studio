# Sam's Room Studio

Interactive 3D room planner and DIY addressable LED strip simulator built from a 1:1 RoomPlan LiDAR scan (`room-scan.json`) using Three.js PBR surface textures, HDR bloom, and real-time analytical line-light rendering.

## Controls
- **Orbit / Zoom:** Drag empty space to orbit, scroll/pinch to zoom, or pick camera presets (**Doorway**, **Desk**, **Bed**, **Closet**, **Plan**).
- **Walk Mode:** Click **Walk**, then use `WASD` / Arrow keys to walk around and drag to look.
- **Move & Add Furniture / Wall Decor:**
  - Click any item to select it, drag to move across the floor (wall items auto-snap and rotate flush across walls, or hold `Shift + Drag` to adjust height).
  - Click any **Decor** catalog button and click directly on a wall or floor spot in 3D to place it (`R` rotates floor items).
  - Drag & drop (or upload) **`.jpg` / `.png` / `.webp`** images for custom posters, tapestries, or rugs, or **`.glb`** 3D models.
- **Place & Move LED Strips:**
  - Click **`+ Draw Strip`** and click any wall, corner, ceiling, or floor in 3D to drop waypoints (`Enter` or double-click to finish).
  - With **`Strip Handles`** enabled, drag cyan/orange endpoint spheres to resize or snap strips across walls/corners, or drag the amber midpoint sphere to slide the entire strip.
- **Sandbox & Local Mode:**
  - When hosted statically (GitHub Pages), edits save to your browser's `localStorage` without modifying the shared default room, and **Export WLED** runs client-side.
  - Locally, run `python3 server.py` and open `http://127.0.0.1:8765` to persist edits directly to `room-config.json`.
