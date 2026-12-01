# Charge.pk Design System

**Direction: "Clean electric".** Minimal light and dark surfaces, electric cyan for actions, eco green for "available / clean energy", amber for solar. Chosen from the UI/UX Pro Max skill's EV/Charging profile. The driver home is **map-first**. **Light and dark themes are both required** on every screen.

Code lives in `apps/mobile/src/ui/`. Import everything from `@/ui`. The live component gallery is at `/dev/ui-kit` (development builds only).

## The rules

1. **Only `@/ui` for UI.** Never import `@/theme` or `@/components/ui` (legacy, being deleted). Never use React Native's `Text` directly: use `<Text variant tone>`.
2. **No raw colours.** Every colour comes from `theme.colors` via `useTheme()` or `makeStyles((t) => …)`. Styles that use colours must be created inside the theme (`makeStyles`), never in a module-level `StyleSheet.create`, or dark mode breaks.
3. **Spacing on the 4-pt scale:** `t.space.xs (4) sm (8) md (12) lg (16) xl (20) xxl (24) xxxl (32)`. Prefer `<Stack gap>` / `<Row gap>` over margins.
4. **Type scale only:** `display, title1, title2, title3, body, bodyStrong, callout, subhead, footnote, caption, label, overline, numeric`. Body is 16. Nothing a user must read is under 12. Prices, timers and counters use `tabular`.
5. **Icons:** Ionicons through `<Icon>`; outline style, filled only for a selected state. **No emoji as icons or decoration**, including flags. Icon-only buttons are `<IconButton accessibilityLabel=…>`.
6. **Touch targets ≥ 48.** Kit components handle this. Custom pressables need `minHeight: 48` or `hitSlop`.
7. **Never `Alert.alert`.** It does nothing on web. Use `const confirm = useConfirm()` for questions and `const toast = useToast()` for confirmations.
8. **Every screen uses `<Screen>`**, with a `<TopBar>` (stack screens) or `<AppHeader>` (driver/host tab screens) and, when there is one main action, `footer={<Button … fullWidth />}`.
9. **Forms:** `TextField`, `PhoneField`, `Select`, `OtpInput` with a visible `label`. Errors go under the field (`error=`), not in alerts or at the top only. Disable the submit button while it is loading.
10. **States:** every data screen handles loading (`Skeleton`), empty (`EmptyState`) and error (`ErrorState` with retry).
11. **Status is never colour alone.** `Badge` always has text; pair it with `dot` or an icon.
12. **Money:** integer paisa everywhere; format with `formatPaisa` (types) or the shared `formatPaisa`. Show the full price breakdown before any payment: no hidden costs.
13. **Accessibility:** headings get `accessibilityRole="header"`; tappable cards get `accessibilityLabel`. The focus order follows the visual order.
14. **Motion:** use `t.motion` durations; respect `useReducedMotion()`.
15. **Layout:** content is centred with a max width on tablets and desktop web (`Screen` does this). Lists must not hide behind fixed bars.

## Colour roles

| Token | Use |
| --- | --- |
| `background` / `surface` / `surfaceRaised` / `surfaceMuted` | Page, cards and inputs, sheets and menus, quiet fills |
| `text` / `textSecondary` / `textTertiary` | Primary, supporting and least important text (all ≥ 4.5:1) |
| `primary` / `primarySoft` / `primarySoftText` | Actions, links, selection / tinted backgrounds and their text |
| `brand` | Bright cyan for map pins and illustrations (not for text) |
| `success*` | Available, completed, paid, clean energy |
| `warning*` | Busy, pending, needs attention |
| `danger*` | Errors, cancel, destructive actions |
| `solar*` | Solar share, solar-powered chargers |
| `border` / `borderStrong` | Dividers / outlines of inputs and controls (≥ 3:1) |

All pairs are contrast-checked in both themes.

## Components (`@/ui`)

| Need | Component |
| --- | --- |
| Screen frame | `Screen` (`header`, `footer`, `scroll`, `padded`, `width`, `onRefresh`), `TopBar` (`title`, `back`, `actions`, `large`), `SectionHeader` |
| Tab header | `AppHeader` from `@/components/AppHeader`: brand, driver/host switch, notifications |
| Layout | `Stack`, `Row`, `Spacer`, `Divider` |
| Text and icons | `Text`, `Icon` |
| Actions | `Button` (primary, secondary, outline, ghost, danger; sm/md/lg), `IconButton` |
| Containers | `Card` (elevated, outlined, filled; pressable), `ListItem` |
| Forms | `TextField`, `PhoneField`, `OtpInput`, `Select`, `Switch`, `Stepper`, `Chip`, `SegmentedControl`, `StarInput` |
| Status | `Badge`, `Rating`, `ProgressBar`, `StepIndicator`, `Avatar` |
| Feedback | `useToast`, `useConfirm`, `Dialog`, `Sheet` (bottom sheet), `Skeleton`, `EmptyState`, `ErrorState` |

Role switching goes through `useRoleSwitch()` (saves to the server). Sign-out goes through `useSignOut()`.

## Checking a screen

1. `npx tsc --noEmit` in `apps/mobile`: no errors in your files.
2. With the app running on `:8081`, screenshot your routes in both themes at phone size, then look at every screenshot: overlap, clipping, unreadable text, misalignment, empty gaps, things hidden behind bars.
3. Check that no browser errors appear (the screenshot script reports them).
4. Go through the pre-delivery checklist in the UI/UX Pro Max skill (`references/pro-rules.md`).
