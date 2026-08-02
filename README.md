# tiltwell

**Spirit level, angle finder and inclinometer in your browser — measure any angle, slope, roof pitch or grade. Nothing is uploaded.**

Live: https://tiltwell.benrichardson.dev

---

## what it is

Tiltwell turns the orientation sensor already in your phone into a precise 2-axis
**spirit level** and a **clinometer**. Lay the phone flat to check a shelf is
level, hold it against a slope to read a **roof pitch** for a solar quote, or
check a **ramp** against common accessibility gradients — and leave with the
number as a CSV and a report card.

It is for the DIYer hanging a shelf, the roofer or solar installer estimating a
pitch on a ladder, the access auditor checking a ramp, and the photographer
levelling a tripod — anyone who needs one trustworthy angle without installing an
ad-laden app. On a desktop with no sensor, the **Photo** tab becomes an on-screen
protractor for measuring an angle in any photo.

Everything runs client-side. The orientation stream is read frame-by-frame and
discarded; nothing is recorded until you press Capture, and nothing is ever
uploaded.

## how it works

1. **Read the orientation sensor.** Tiltwell subscribes to `deviceorientation`
   (with `devicemotion`'s gravity vector as a fallback) and reads the tilt many
   times a second.
2. **Turn tilt into a gravity direction.** The front-back (`beta`) and left-right
   (`gamma`) angles are combined into a single unit "which way is down" vector.
   Deriving every angle from that one vector keeps platform sign-quirks in one
   place and makes the maths trivially testable.
3. **Measure.** From the vector Tiltwell derives tilt-from-horizontal (a 2-axis
   bubble level) and the slope of whatever the phone rests against (the
   clinometer). Screen rotation is compensated via `screen.orientation.angle`.
4. **Convert.** The angle is shown live as degrees, percent grade, roof pitch
   (rise-in-12) and a 1:n ratio, with an accessibility-ramp reference.
5. **Keep it.** Press Capture to save a labelled reading. Export the set as a CSV
   and a report-card PNG. The Photo protractor exports the annotated photo as a
   PNG or a one-page PDF, or hands it straight to the OS share sheet.

## browser APIs used

- **DeviceOrientation API** (`deviceorientation`, beta/gamma) — the live tilt input.
- **DeviceMotion `accelerationIncludingGravity`** — robust gravity-vector fallback.
- **`DeviceOrientationEvent.requestPermission()`** — the iOS 13+ tap-gated permission.
- **Screen Orientation API** — compensate tilt when the phone rotates.
- **Canvas 2D + devicePixelRatio** — bubble level, angle dial, photo protractor, report card.
- **Pointer Events** (+ pointer capture) — dropping points on the photo protractor, and dragging one to fine-tune it.
- **File System Access / `<a download>`** — save the CSV, report and annotated photo.
- **Web Share API (level 2)** + **Clipboard API** — share/copy the report card or
  the annotated photo (the only route to the Photos app on iOS).
- **Screen Wake Lock API** — keep the screen awake while measuring.
- **Service Worker** (vite-plugin-pwa) — installable, fully offline.

## security / privacy model

**Protected**
- The orientation stream is processed in the moment and discarded. Nothing is
  recorded until you press Capture, and captures live only in this tab's memory.
- No reading, CSV, report image or photo is ever uploaded. A photo loaded for the
  protractor never leaves the tab.
- No cookies, no fingerprinting, no third-party fonts. Works offline once loaded.

**Not protected**
- Loading the page is an ordinary web request: GitHub Pages sees your IP and browser.
- Any file you export and then send somewhere is on you — Tiltwell just makes it.

**Trust model**
- The static site bundle, hash-pinned by the GitHub Pages deploy, and its TLS chain.
- A Cloudflare Web Analytics beacon records anonymous page views — no cookies, no
  fingerprinting, no cross-site tracking; readings and photos are never sent to it.
- Feedback you choose to send goes to feedback.benrichardson.dev, only when you
  open the form and press Send.

Tiltwell is a genuinely useful estimate, not a certified instrument — phone
sensors carry a small bias, which the Calibrate (zero) control neutralises against
a reference surface.

## stack

- Vite 6 + vanilla TypeScript
- First-party angle/gravity maths and unit conversions — no runtime dependency
- Vitest for unit tests (76 cases across the pure cores)
- GitHub Pages for hosting, deployed via GitHub Actions

No runtime dependencies. The only third-party code shipped is Workbox, generated
into the service worker by vite-plugin-pwa (see
[THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md)). No cookies, no fingerprinting,
no third-party fonts. Anonymous, cookie-less page-view counts via Cloudflare Web
Analytics.

## local development

```bash
npm install
npm run dev      # vite dev server on :5173
npm test         # run vitest suite
npm run build    # produce dist/ for deploy
npm run preview  # serve dist/ locally
```

## deploying

A push to `main` triggers `.github/workflows/deploy.yml`, which runs tests,
builds, and deploys `dist/` to GitHub Pages. The custom domain is set via
`public/CNAME` — point a `CNAME` DNS record for `tiltwell.benrichardson.dev` at
`ben-gy.github.io`.

## license

[GNU Affero General Public License v3.0 or later](./LICENSE), with an attribution
requirement added under section 7(b) — see [ADDITIONAL-TERMS.md](./ADDITIONAL-TERMS.md).

In short: you may run, modify, redistribute and even sell this, but if you
distribute it — or run a modified version where other people can reach it — you
have to publish your source under the same licence and keep the attribution. A
separate commercial licence without those obligations is available on request:
<hi@ben.gy>.

Third-party components keep their own licences — see [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).
