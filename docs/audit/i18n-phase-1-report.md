# i18n Remediation — Phase 1 Verification & Completion Report

**Branch:** `refactor/i18n-phase-1`  
**Date:** 2026-10-04  
**Scope:** Phase 1 critical fixes — locale file integrity, language state unification, broken dynamic workout keys, and HTML XSS sanitization.

---

## 1. Per-Block Summary & Commits

| Block | Commit | Files Touched | Summary of Changes |
| :--- | :--- | :--- | :--- |
| **Block A** | `5446a3d` | `src/i18n/locales/az.json`, `src/i18n/locales/en.json` | Resolved all duplicate JSON object keys (`11` in `az.json`, `10` in `en.json`). Renamed the first `settings` block in `az.json` to `main_settings` and restructured its flat keys into nested objects (`menu`, `layout`, `profile`, `preferences`, `subscription`, `security`) matching `en.json`. Deep-merged all duplicated `membership.*` sub-objects (`badge`, `status`, `actions`, `paywall`, `plans`, `benefits`, `account`, `success`, `login`, `errors`), preserving earlier leaf keys (`benefits.items.1/2/3`, etc.) while keeping runtime-winning values on overlap. Added `22` missing `az.json` translations (`premium_hero.*`, `dashboard.plans.details.*`), added all `21` code-referenced keys missing from both locales (`routines.alerts.*`, `faq.*`, `builder.day.*`, `dashboard.plans.details.sets`, `dashboard.sidebar.join_elite`, `dashboard.lock.upgrade_btn`, `navbar.*`, `main_settings.security.last_login_info`), and fixed `ANTHROPOMETRİK DATA` (`en.json`), `Piq Yandırma` (`az.json`), and `Baldir` (`az.json`). |
| **Block B** | `a9db4d5` | `src/i18n/index.js`, `src/app/providers/PreferencesProvider.jsx`, `src/client/components/LanguageDropdown.jsx`, `src/client/pages/settings/components/PreferenceSection.jsx`, `src/admin/pages/AdminSettings.jsx` | Exported `SUPPORTED_LANGS` (`["az", "en"]`) and `normalizeLang(value)` in `src/i18n/index.js`. Added one-time migration from legacy `apexpro.lang` to `apexpro.lang.v1` in `detectInitialLang()`. Applied `document.documentElement.lang` and `dir="ltr"` immediately after `i18n.init()` as well as on `languageChanged`. Updated `PreferencesProvider` to initialize from `i18n.resolvedLanguage`, subscribe to `i18n.on("languageChanged")`, and remove the mount `useEffect` that previously overwrote detected language to `"en"`. Routed `LanguageDropdown`, `PreferenceSection`, and `AdminSettings` through `usePreferences().setLanguage`. |
| **Block C** | `399b5d9` | `src/client/features/workouts/components/WorkoutCard.jsx`, `src/client/features/workouts/pages/WorkoutDetail.jsx` | Updated dynamic key lookups from `workouts.goals.*` and `workouts.equipment.*` to `workouts.card.goals.*` and `workouts.card.equipment.*`. Added safe key normalization at call sites (mapping dataset variants like `"Muscle Gain"` -> `building_muscle`, `"Bodyweight Only"` -> `bodyweight`, `"None"` -> `no_equipment`) while preserving `meta.goal` / `meta.equipment` as fallbacks. |
| **Block D** | `d68b3f8` | `package.json`, `package-lock.json`, `src/shared/lib/sanitizeHtml.js`, `src/client/pages/blog/pages/BlogPost.jsx`, `src/client/features/workouts/pages/WorkoutDetail.jsx`, `src/admin/features/blog/components/BlogDrawer.jsx`, `src/admin/features/blog/components/BlogEditModal.jsx` | Installed `dompurify` via npm and created `src/shared/lib/sanitizeHtml.js` with a strict allowlist of rich-text tags/attributes and explicit forbid rules for `script`, `style`, `iframe`, `object`, `embed`, `form`, `input`, `button`, `data-*`, event handlers, and `javascript:` URLs. Wrapped all 4 `dangerouslySetInnerHTML` sinks with `sanitizeHtml(...)`. |

---

## 2. Verification Metrics (Block E.1 & E.2)

| Metric | Before Phase 1 | After Phase 1 |
| :--- | :--- | :--- |
| Duplicate object keys in `src/i18n/locales/az.json` | `11` | **`0`** |
| Duplicate object keys in `src/i18n/locales/en.json` | `10` | **`0`** |
| Total leaf keys (`en.json` / `az.json`) | `1,195` / `1,123` | **`1,219` / `1,219`** |
| Keys present in `en.json` but missing in `az.json` | `72` | **`0`** |
| Keys present in `az.json` but missing in `en.json` | `0` | **`0`** |
| Static `t('...')` keys used in code but missing from both locales | `21` | **`0`** |
| Empty string values (`en.json` / `az.json`) | `0` / `0` | **`0` / `0`** |
| Interpolation `{{placeholder}}` mismatches (`en` vs `az`) | `0` | **`0`** |
| Unsanitized `dangerouslySetInnerHTML` sinks | `4` | **`0`** |
| `npm run lint` | `0 errors, 25 warnings` | **`0 errors, 25 warnings`** |
| `npm run build` | Passes | **Passes (`0 errors`)** |
| Domain boundary checks (`admin` ↔ `client` ↔ `shared`) | Clean | **Clean (`0 violations`)** |

---

## 3. Scenario Walkthroughs (Block E.3)

1. **Fresh visit with browser language `az`:**
   - `detectInitialLang()` finds no `localStorage` entry, calls `normalizeLang(navigator.language)` (`"az-AZ"` → `"az"`), initializes `i18n` with `"az"`, and immediately sets `<html lang="az" dir="ltr">`.
   - `PreferencesProvider` initializes `language` from `normalizeLang(i18n.resolvedLanguage)` (`"az"`). Because the redundant mount `useEffect` was removed, nothing overwrites `i18n` or `localStorage` to `"en"`.
2. **Fresh visit with browser language `en` or unsupported (`fr-FR`, `ru-RU`):**
   - `normalizeLang("en-US")` returns `"en"`; `normalizeLang("fr-FR")` returns `null` and `detectInitialLang()` falls back to `"en"`. `<html lang="en" dir="ltr">` is applied immediately.
3. **`localStorage` `apexpro.lang.v1="xx"` (invalid/tampered):**
   - `normalizeLang("xx")` returns `null`. `detectInitialLang()` ignores it and falls back to `navigator.language` or `"en"`. `applyDocumentLang()` also normalizes its argument, guaranteeing no invalid string ever reaches `document.documentElement.lang`.
4. **Legacy `apexpro.lang="az"` only:**
   - `detectInitialLang()` sees `apexpro.lang.v1` is absent, reads `apexpro.lang`, validates `"az"` via `normalizeLang`, removes `apexpro.lang`, writes `apexpro.lang.v1="az"`, and returns `"az"`.
5. **Switching language from Navbar (`LanguageDropdown`), User Settings (`PreferenceSection`), and Admin Settings (`AdminSettings`):**
   - All three components read `language` and call `setLanguage` from `usePreferences()`.
   - `setLanguage` validates via `normalizeLang` and calls `i18n.changeLanguage(valid)`.
   - `i18n.on("languageChanged")` in `src/i18n/index.js` (the sole persistence & DOM update handler) writes `apexpro.lang.v1` and updates `<html lang>` + `dir="ltr"`, while `PreferencesProvider`'s `languageChanged` listener updates React context state across all mounted consumers.
6. **Raw key elimination (`/faq`, `/builder`, Dashboard routine card, Navbar, WorkoutCard/WorkoutDetail):**
   - All `21` previously missing static keys and `4` broken dynamic `workouts.card.{goals,equipment}.*` calls now resolve in both `en` and `az`.
7. **XSS payload sanitization (`<img src=x onerror=alert(1)>` and `<script>`):**
   - `sanitizeHtml` strips `<script>` tags and `onerror` attributes (`<img src="x">` remains inert) while preserving `<p>`, `<h3>`, `<ul>`, `<li>`, `<strong>`, `<em>`, and `<br/>` markup used by blog posts and workout descriptions.

---

## 4. Open Items & Notes

- **`builder.day.exercise_count` interpolation check:** The call site in `src/client/pages/builder/components/DayContainer.jsx:112` renders `{day.exercises.length} {t("builder.day.exercise_count")}` without passing `{ count }` to `t()`. Therefore, `builder.day.exercise_count` was defined as `"Exercises"` (`en`) / `"Hərəkət"` (`az`) without `{{count}}` so the number is not duplicated or rendered as a raw placeholder.
- **Top-level `settings` (`{ title, theme, language }`) in `az.json` and `en.json`:** Both `en.json:1685` and `az.json:1654` contain the small 3-key `settings` object (`{ title, theme, language }`). Once the first `settings` block in `az.json` (`L1584`) was renamed to `main_settings`, the duplicate key in `az.json` was eliminated. The small `settings` block was retained in both files to preserve 100% `en`/`az` parity and respect the Phase 1 rule against dead-key pruning (Phase 3).
- **Workout dataset goal/equipment values outside the 11 locale keys:** `src/shared/data/workouts/workouts.js` includes additional English values (`"Recovery"`, `"General Fitness"`, `"Mobility"`, `"Minimal Equipment"`, `"Yoga Mat"`, `"Barbell"`, `"Functional Gym"`, `"Minimal"`, `"Beginner Friendly"`). Common synonyms (`"Muscle Gain"` → `building_muscle`, `"Bodyweight Only"` → `bodyweight`, `"None"` → `no_equipment`) are normalized at the call site; the remaining dataset-specific values safely fall back to `meta.goal` / `meta.equipment` until Phase 2/3 seed data localization.
- **UI/Styling Confirmation:** Zero layout, Tailwind class, or design changes were made.
