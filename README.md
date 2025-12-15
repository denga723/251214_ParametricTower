# 251214_ParametricTower

Parametric tower generator for the browser built with Three.js, featuring a stack of instanced floor slabs you can twist, scale, recolor, and animate in real time. A lil-gui control panel exposes sliders for procedural variation, making it quick to explore form-finding ideas for towers or vertical stacks.

## Features
- Instanced slab stack with per-floor twist and radius scaling
- Gradient controls for twist/scale interpolation (linear, ease in/out, smoothstep)
- Bottom-to-top color blending with live color pickers
- Auto-spin toggle and speed control for quick turntable views
- Responsive viewport with orbit controls and fog depth cueing

## Getting Started
1. Install dependencies: `npm install`
2. Start the dev server: `npm run dev`
3. Open the printed local URL (default `http://localhost:5173`) in your browser

## Controls
- Floors, height, base radius, slab fill to set overall proportions
- Twist min/max and scale min/max with selectable gradient curves
- Bottom/top colors for vertical color ramps
- Auto-spin toggle and speed slider
