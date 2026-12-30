# R30 camera - review head live scenario notes

Reviewer run at head `d428392` with the R30 delivery uncommitted in the working tree.
Storybook was built (`npm run build-storybook`, exit 0, 18s) and served statically on
`127.0.0.1:8123`; server stopped by PID after the run. Screenshots captured with Playwright
(headless Chromium, no camera hardware: the media API was refused, so the translated error
state rendered, which is a covered state).

| Story | Viewport / palette | Observation |
| --- | --- | --- |
| `entries-camera--default` | 1280x800, light | `role="alert"` renders `Camera access was refused. Allow the camera in the browser settings and try again.`; legible, no clipping. Screenshot `review-head-default-1280-light.png`. |
| `entries-camera--manual-start` | 1280x800, light | 4:3 rounded framed preview (`max-w-md`, light border/background) with `role="generic"` preview named `Camera preview` and Start / Capture (disabled) / Switch camera (disabled) / Stop controls. Screenshot `review-head-manual-start-1280-light.png`. |
| `entries-camera--manual-start` | 375x800, light | Same frame/controls wrap at 375 px; `document.body.scrollWidth === innerWidth === 375` (no overflow), `data-state="idle"`, `data-uid="camera-story-uid"`. Screenshot `review-head-manual-start-375-light.png`. |
| `entries-camera--dark-mode` | 375x800, dark | Dark `bg-gray-950` panel with red alert text legible; no clipping. Screenshot `review-head-dark-375.png`. |
| `entries-camera--rear-camera` | 375x800, light | Error alert; `<video>` class carries no `-scale-x-100` (mirroring off for `environment`). |
| `entries-camera--mirroring-off` | 375x800, light | Error alert; `<video>` class carries no `-scale-x-100`. |
| `entries-camera--fullscreen` | 375x800, light | Frame class `dcf-camera-frame fixed inset-0 z-[1000] bg-gray-950 dark:bg-gray-950`; preview class `dcf-camera-preview fixed inset-0 h-full w-full object-cover -scale-x-100`; preview hidden in error. |
| `entries-camera--theme-override` | 375x800, light | Root class contains `dcf-camera relative block w-full`, the override `rounded-xl border border-gray-200 p-4 dark:border-gray-700` and `max-w-md`. |

Manual start flow: clicking Start on `entries-camera--manual-start` moved the story from the
`idle` preview to the `role="alert"` error paragraph (permission refused in headless), and the
preview frame became hidden. Real camera frames, torch and permission prompts are verified on a
device, not mocked into a unit claim.

Server PID stopped: `2804234` (confirmed dead).
