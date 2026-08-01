# Tool Plan: Tiltwell

## Overview
- **Name:** Tiltwell
- **Repo name:** tiltwell
- **Tagline:** Spirit level, angle finder and inclinometer in your browser — measure any angle, slope, roof pitch or grade. Nothing is uploaded.

## Problem It Solves
Someone needs to know an angle *right now* and doesn't have a physical level or protractor to hand: is this shelf level before I screw it in? What's the pitch of my roof for a solar quote? Is my wheelchair ramp within code (≤ 1:14 / 8.33 %)? What's the grade of this driveway? They reach for their phone, search "spirit level app" / "roof pitch calculator" / "angle finder online", and get an app-store wall of ad-laden installs that want the accelerometer *and* the network. Tiltwell is the no-install, no-upload answer: it turns the phone's orientation sensor into a precise 2-axis level and a clinometer, and it hands you the number as a saved measurement, a CSV and a report card. On a desktop (no sensor) it becomes an on-screen protractor for measuring an angle in any photo.

## Why This Must Be Client-Side
- **Privacy / honesty.** A live sensor stream is the most honest version of "your data never leaves the device" — it is read frame-by-frame and discarded. Nothing is recorded unless you capture a reading, and nothing is ever uploaded.
- **Speed / offline.** A tradesperson on a roof or in a basement has no signal. It works fully offline as an installed PWA.
- **No-account friction.** No install, no sign-up, no ads — open a URL and measure.

## Browser APIs / Libraries Used
| API / Library | What it does for us | Fallback if unsupported |
|---------------|----------------------|-------------------------|
| DeviceOrientation API (`deviceorientation`, beta/gamma) | The live tilt input — the untouched "orientation sensor" | Falls back to `devicemotion` gravity vector, then to the photo protractor |
| DeviceMotion `accelerationIncludingGravity` | Robust gravity-vector tilt in every pose | Photo protractor |
| `DeviceOrientationEvent.requestPermission()` (iOS 13+) | The tap-gated permission dance | Feature-detected; absent elsewhere |
| Screen Orientation API (`screen.orientation.angle`) | Compensate beta/gamma when the phone rotates | Assume 0° |
| Canvas 2D + DPR | Live bubble level, dial gauge, photo protractor, 1200×675 report card | N/A |
| Pointer Events | Drop/drag points on the photo protractor | Click |
| File System Access API (`showSaveFilePicker`) | Save the report PNG / CSV / annotated photo | `<a download>` |
| Web Share API (level 2, files) | Share the report card / photo on mobile | Hidden if unsupported |
| Clipboard API | Copy summary text + report image | Toast if unsupported |
| Screen Wake Lock API | Keep the screen awake while measuring | Ignored if unsupported |
| Service Worker (vite-plugin-pwa) | Installable, fully offline | N/A |

All maths is **first-party** — no runtime dependency. The angle/gravity core and the unit conversions are pure functions, unit-tested hard (the automation cannot tilt a real phone).

## Workflow (input → process → output)
1. **Input:** tilt the phone (Level or Angle mode) — or, with no sensor, load a photo.
2. **Process:** the gravity/orientation vector → tilt-from-horizontal, per-axis tilt, and live conversions to percent grade, roof pitch (x-in-12) and ratio; the photo path measures the angle between clicked points.
3. **Output:** a big live readout + bubble; **Capture** freezes a labelled measurement; you leave with a **measurements CSV**, a **report-card PNG**, an **annotated photo PNG**, and a copyable summary — plus a compliance verdict for ramps and a roof-pitch conversion for quotes.

## Non-Goals
- No compass/heading/true-north (needs magnetometer calibration and a permission we don't want to imply). Alpha is ignored.
- No AR overlay / WebXR measuring tape this version.
- No cloud sync, no accounts — ever.

## Target Audience
A DIYer hanging a shelf, a roofer or solar installer estimating pitch on a ladder, an accessibility auditor checking a ramp against code, a photographer levelling a tripod — mostly on a phone, sometimes standing somewhere awkward, wanting one trustworthy number without installing anything.

## Style Direction
**Tone:** technical-but-friendly, instrument-like.
**Colour palette:** dark instrument panel with a spirit-level **green** accent (green = "in tolerance / level") and an amber secondary for "out". Suits a precise measuring tool and reads in bright outdoor light.
**UI density:** balanced — a big central readout, a bubble, three mode tabs.
**Dark/light theme:** dark (instrument / creative-technical).
**Reference tools for feel:** iOS Measure's Level; Shakewell (our own sibling instrument).

## Technical Architecture
- **Stack:** Vanilla TypeScript + Vite (no React — single instrument surface).
- **Key libraries:** none at runtime. vite-plugin-pwa for offline.
- **Worker strategy:** main-thread only — the maths is trivial per frame; a `setInterval` render loop (a hidden tab throttles rAF).
- **Storage:** localStorage for preferences (mode, calibration zero, units) only — never measurements beyond the session.

## Privacy & Trust Model
**Protected**
- The orientation/motion stream is read per-frame and discarded. Nothing is recorded until you press Capture, and captures live only in this tab's memory.
- No reading, CSV, report image or photo is ever uploaded. Every calculation and export runs on-device.
- No cookies, no fingerprinting, no third-party fonts. Works offline once loaded.

**Not protected**
- Loading the page is an ordinary web request: GitHub Pages (the host) sees your IP and browser.
- A photo you load for the protractor stays on-device, but if you export the annotated PNG and send it somewhere, that's on you.

**Trust surface**
- The static site bundle (hash-pinned by the GitHub Pages deploy) and the TLS connection to it.
- A Cloudflare Web Analytics beacon records anonymous page views — no cookies, no fingerprinting, no cross-site tracking; your readings and photos are never sent to it.
- Feedback you choose to send goes to feedback.benrichardson.dev, only when you open the form and press Send.

## UX Required Surfaces
- Mode tabs: Level (2-axis bubble) · Angle (clinometer) · Photo (protractor fallback).
- Big live readout + bubble/dial; Calibrate (zero) and Hold buttons.
- Live conversions: degrees · percent grade · roof pitch x:12 · ratio 1:n · ramp verdict.
- Capture → measurements list → CSV + report-card PNG + copy summary.
- Photo protractor: drop/pick/sample image, click points, annotated-PNG export ("Try a sample").
- Event log drawer with `×` + Escape; How-It-Works, Privacy (threat model), About modals.
- Glossary tooltips; Output: download + copy + Web Share.
- Keyboard: Escape, Space (capture), C (calibrate).
- Sticky footer with benrichardson.dev + lab.benrichardson.dev; hosted feedback widget; installable PWA.
