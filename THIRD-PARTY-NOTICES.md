# Third-party notices

Tiltwell's application code — the angle and gravity maths, the unit conversions,
the orientation-sensor capture, the photo protractor, the canvas rendering and the
UI — is first-party code by Ben Richardson, licensed under the AGPL-3.0-or-later
(see [LICENSE](./LICENSE) and [ADDITIONAL-TERMS.md](./ADDITIONAL-TERMS.md)). There
is no runtime maths library, no charting library, no framework and no vendored
WebAssembly.

The one third-party component distributed with the site is **Workbox**, generated
into the service worker (`sw.js`) by `vite-plugin-pwa` to provide offline caching.
Its licence is reproduced below.

The build- and test-time toolchain (Vite, TypeScript, Vitest, jsdom and their
dependencies) is not distributed with the site — it never reaches the browser —
and each such package remains under its own licence in `package.json` /
`package-lock.json`.

---

## Workbox

Workbox (workbox-core, workbox-precaching, workbox-routing, workbox-strategies) —
© Google LLC — MIT License. Bundled into `sw.js` by vite-plugin-pwa.

```
Copyright 2018 Google LLC

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```
