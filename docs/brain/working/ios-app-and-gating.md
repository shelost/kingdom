---
title: The iOS app and what it hides
korean: iOS 앱과 가림
eyebrow: A shell over the live site, with App Store gating by user agent
order: 5
---

**RECORD** (set up 2026-12-03). The iOS app loads the live site. It is a native UIKit and WebKit shell in the sibling repo `kingdom-ios` (bundle `com.kingforall.app`), which answers the site's `Capacitor.nativePromise` calls (splash and status bar) itself, so the site needs no change for it. It began as a Capacitor shell in `ios/`.

## Gating

The site looks for `KingForAllApp` in the user agent (`src/lib/nativeApp.ts`). Inside the app it hides Intimate, edit mode, studio pages and Inspirations, and it asks consent before Momal sends anything to OpenAI.

**Why:** explicit content and borrowed art would get the app rejected from the App Store.

## When you add a page or feature

If it is **explicit, a dev tool, or shows third-party art**, gate it in the app: add its path to `APP_HIDDEN_PATHS` in `src/lib/nativeApp.ts` and use `$app-hidden` in `app.scss`. The Brain page is hidden this way, like the Dashboard.

## Shipping

The site has to be deployed before an app build ships. `ovid-ios` is a different app, the shell for Ovid, not King for All.
