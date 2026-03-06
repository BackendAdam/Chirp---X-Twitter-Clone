# Twitter/X Design System Reference

## Color Palette

### Dark Mode (Default)

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg-primary` | `#000000` | Main background |
| `--bg-secondary` | `#16181C` | Cards, panels, hover states |
| `--bg-tertiary` | `#1D1F23` | Elevated surfaces, modals |
| `--bg-hover` | `rgba(231,233,234,0.1)` | Row/item hover overlay |
| `--border` | `#2F3336` | Dividers, borders |
| `--text-primary` | `#E7E9EA` | Headings, body text |
| `--text-secondary` | `#71767B` | Timestamps, metadata, placeholders |
| `--accent-blue` | `#1D9BF0` | Links, primary buttons, active states |
| `--accent-blue-hover` | `#1A8CD8` | Primary button hover |
| `--accent-green` | `#00BA7C` | Retweet active |
| `--accent-red` | `#F91880` | Like active (pink) |
| `--accent-red-delete` | `#F4212E` | Destructive actions |
| `--accent-gold` | `#FFD400` | Twitter Gold / premium |
| `--overlay` | `rgba(91,112,131,0.4)` | Modal backdrop |

### Light Mode

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg-primary` | `#FFFFFF` | Main background |
| `--bg-secondary` | `#F7F9F9` | Cards, search bar, panels |
| `--bg-tertiary` | `#EFF3F4` | Elevated surfaces |
| `--bg-hover` | `rgba(15,20,25,0.1)` | Row/item hover overlay |
| `--border` | `#EFF3F4` | Dividers, borders |
| `--text-primary` | `#0F1419` | Headings, body text |
| `--text-secondary` | `#536471` | Timestamps, metadata |
| `--accent-blue` | `#1D9BF0` | Same across modes |
| `--accent-blue-hover` | `#1A8CD8` | Same across modes |

### Dim Mode (Optional third theme)

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg-primary` | `#15202B` | Main background |
| `--bg-secondary` | `#1E2732` | Cards, panels |
| `--border` | `#38444D` | Dividers |
| `--text-primary` | `#FFFFFF` | Body text |
| `--text-secondary` | `#8B98A5` | Metadata |

---

## Typography

Twitter/X uses the system font stack with specific size ramps.

### Font Family

```css
font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
  Helvetica, Arial, sans-serif;
```

### Type Scale

| Token | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| `display` | 31px | 800 | 36px | Page titles ("Home", "Explore") |
| `title-lg` | 23px | 700 | 28px | Profile display name, modal titles |
| `title` | 20px | 700 | 24px | Section headers, sidebar nav items |
| `body` | 15px | 400 | 20px | Tweet text, default body copy |
| `body-bold` | 15px | 700 | 20px | Bold inline text, counts |
| `caption` | 13px | 400 | 16px | Timestamps, "Replying to", metadata |
| `small` | 12px | 400 | 16px | Badges, micro labels |

### Key Rules
- Tweet text is always **15px / 400 weight / 20px line height**
- Display names are **15px / 700** in tweet cards, **23px / 800** on profiles
- Usernames (@handles) are **15px / 400** in `--text-secondary`
- No font size ever drops below **12px**
- Letter spacing is default (0) everywhere

---

## Spacing System

Twitter/X uses a **4px base unit** grid.

| Token | Value | Common Usage |
|-------|-------|--------------|
| `xs` | 4px | Inline icon-to-text gap |
| `sm` | 8px | Tight padding (icon buttons) |
| `md` | 12px | Inner padding (tweet card content) |
| `lg` | 16px | Standard padding (containers, cards) |
| `xl` | 20px | Section gaps |
| `2xl` | 32px | Major section spacing |
| `3xl` | 48px | Page-level margins |

### Common Measurements
- **Sidebar width:** 275px (desktop), collapses to 68px (tablet)
- **Feed column max-width:** 600px
- **Right sidebar (trending/who to follow):** 350px
- **Tweet card padding:** 12px horizontal, 12px vertical
- **Avatar to content gap:** 12px
- **Between action icons (reply, retweet, like, share):** evenly spaced across full width
- **Avatar sizes:** 40px (tweet), 48px (conversation starter), 134px (profile page), 32px (notification/small)

---

## Border Radius

| Element | Radius |
|---------|--------|
| Buttons (filled) | 9999px (pill) |
| Buttons (outlined) | 9999px (pill) |
| Avatars | 50% (circle) |
| Cards / panels | 16px |
| Images in tweets | 16px |
| Compose box | 0 (flat top-level), 16px (modal) |
| Tooltips | 4px |
| Search input | 9999px (pill) |

---

## Component Patterns

### Tweet Card

```
┌─────────────────────────────────────────────────┐
│ 12px padding                                     │
│ ┌──────┐  DisplayName (@handle) · 2h            │
│ │Avatar│  Tweet body text goes here and can      │
│ │ 40px │  span multiple lines up to 280 chars    │
│ └──────┘                                         │
│           ┌─────────────────────────────┐        │
│           │  Media (image/video)         │        │
│           │  aspect-ratio preserved      │        │
│           │  border-radius: 16px         │        │
│           │  border: 1px solid --border  │        │
│           └─────────────────────────────┘        │
│                                                   │
│           💬 12    🔄 5    ❤️ 48    📤           │
│           (reply) (RT)  (like) (share)            │
│                                                   │
├─────────────────────────────────────────────────┤ ← 1px --border
```

**Specs:**
- Avatar: 40px circle, left-aligned
- Content area: fills remaining width
- Header row: `DisplayName` (15px/700) + `@handle` (15px/400, secondary) + `·` + `timestamp` (13px/400, secondary)
- Body: 15px/400, `--text-primary`, white-space preserved
- Media: max 4 images in grid (2x2), 16px radius, 1px border
- Actions row: 4 icons evenly distributed, 13px caption counts, each icon 34.75px hit target
- Hover on card: `--bg-hover` background
- Bottom border: 1px solid `--border`

### Profile Header

```
┌─────────────────────────────────────────────────┐
│  Banner image (200px height, full width)         │
│                                                   │
├─────────────────────────────────────────────────┤
│  ┌────────┐                     [Edit Profile]   │
│  │ Avatar │                     or [Follow]       │
│  │ 134px  │                     pill button       │
│  └────────┘                                       │
│  Display Name (23px/800)                          │
│  @handle (15px/400, secondary)                    │
│  Bio text (15px/400)                              │
│  📍 Location · 🔗 website · 📅 Joined Mar 2020  │
│  **120** Following   **3.4K** Followers           │
├─────────────────────────────────────────────────┤
│  Posts | Replies | Highlights | Media | Likes     │
│  ═══════                                          │ ← active tab underline (blue, 4px)
└─────────────────────────────────────────────────┘
```

**Specs:**
- Banner: 200px height, full bleed
- Avatar: 134px circle, -67px margin-top (overlaps banner), 4px solid `--bg-primary` border
- Follow button: pill, outlined (`--border`) when unfollowed, filled (`--text-primary` on dark) when following
- Stats: bold count + regular label, separated by 20px gap
- Tab bar: even width tabs, active = blue underline (4px thick), text blue; inactive = `--text-secondary`

### Left Sidebar (Desktop)

```
┌─────────────┐
│  𝕏 Logo     │  28px, links to home
│              │
│  🏠 Home    │  active: bold + filled icon
│  🔍 Explore │  inactive: regular weight + outline icon
│  🔔 Notifs  │  badge: blue dot (top-right of icon)
│  ✉️ Messages │
│  👤 Profile  │
│  ••• More    │
│              │
│  [  Post  ]  │  pill button, full width, blue bg
│              │
│  ┌────┐      │
│  │pfp │ Name │  bottom-left, account switcher
│  └────┘ @usr │
└─────────────┘
```

**Specs:**
- Width: 275px (full), 68px (collapsed/tablet)
- Nav items: 20px/400 (inactive), 20px/700 (active)
- Icon size: 26px
- Item padding: 12px vertical, 12px horizontal
- Item border-radius: 9999px (pill shape on hover)
- Post button: 52px height, full width minus padding, `--accent-blue` bg, white text, 700 weight
- Notification badge: 16px min-width circle, `--accent-blue` bg, white text, 11px font
- Position: fixed, left-aligned, full viewport height

### Compose Box (In-feed)

```
┌─────────────────────────────────────────────────┐
│  ┌──────┐  What is happening?!                   │
│  │Avatar│  (placeholder, 20px, secondary)         │
│  │ 40px │                                         │
│  └──────┘                                         │
│           ─────────────────────────────           │ ← thin divider
│           🌐 Everyone can reply                   │ ← 13px, blue text
│           ─────────────────────────────           │
│  🖼️ GIF 📊 😀 📅 📍      [Post]                │
│  (media toolbar)          pill, blue, disabled    │
│                           until text entered      │
└─────────────────────────────────────────────────┘
```

**Specs:**
- Textarea: no visible border, auto-expanding, 20px font
- Character counter: circular progress ring appears at 260+ chars, turns yellow at 260, red at 280
- Post button: disabled state = 50% opacity
- Media toolbar icons: 20px, `--accent-blue`
- Top border: 1px solid `--border` separating from feed

### Compose Modal

- Centered, max-width 600px
- 16px border-radius
- Overlay: `--overlay` backdrop
- Close (X) button top-left
- Same compose layout as in-feed but inside modal

---

## Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|------------|-------|----------------|
| Desktop XL | ≥1265px | Full 3-column: sidebar (275px) + feed (600px) + right panel (350px) |
| Desktop | 1005px–1264px | Sidebar collapses to icons (68px), right panel visible |
| Tablet | 688px–1004px | Sidebar icons only (68px), no right panel |
| Mobile | <688px | No sidebar, bottom tab navigation (5 items), feed full-width |

### Bottom Navigation (Mobile)

```
┌─────┬─────┬─────┬─────┬─────┐
│ Home│Search│Notif│ DMs │     │
│  🏠 │  🔍 │  🔔 │  ✉️ │     │
└─────┴─────┴─────┴─────┴─────┘
```

- Height: 53px
- Background: `--bg-primary` with top border 1px `--border`
- Icons: 26px, centered
- Active indicator: filled icon (no text label change)
- Fixed to bottom of viewport

---

## Interaction Patterns

### Optimistic Updates
- **Like:** Heart fills immediately (pink `#F91880`), count increments. Revert on error.
- **Retweet:** Icon turns green (`#00BA7C`), count increments. Revert on error.
- **Follow:** Button text changes immediately to "Following". Revert on error.
- **Tweet post:** Tweet appears at top of feed instantly with local data. Replace with server response when available.
- **Delete tweet:** Remove from DOM immediately, toast "Your post was deleted".

### Loading Skeletons
Used everywhere data is being fetched. Matches the exact layout of the content being loaded.

```
Tweet skeleton:
┌─────────────────────────────────────────────────┐
│  ○ (40px circle)  ████████ ░░░░░░  (name line)  │
│                   ████████████████████           │
│                   ██████████████                  │
│                                                   │
│                   ░░░░ ░░░░ ░░░░ ░░░░            │
└─────────────────────────────────────────────────┘
```

- Skeleton color: `--bg-secondary` (static block) with shimmer animation
- Shimmer: linear-gradient sweep, left-to-right, 1.5s duration, infinite loop
- Skeleton border-radius matches target element's radius

### Toasts / Snackbars
- Position: bottom-center, 20px from bottom
- Background: `--accent-blue`
- Text: white, 15px/400
- Border-radius: 4px
- Auto-dismiss: 5 seconds
- Max-width: 600px (matches feed width)

### Hover States
- Tweet card: full row `--bg-hover`
- Buttons (text): background circle expands on hover (8px padding)
- Action icons:
  - Reply: blue tint on hover
  - Retweet: green tint on hover
  - Like: pink tint on hover
  - Share: blue tint on hover
- Sidebar nav items: pill-shaped `--bg-hover` background

### Transitions
- Color changes: `150ms ease`
- Background hover: `200ms ease`
- Modal enter: fade in 200ms + scale from 0.95
- Modal exit: fade out 150ms
- Skeleton shimmer: `1.5s ease-in-out infinite`
- Heart like animation: scale pop `0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)`

---

## Iconography

- Icon set: Outline (inactive) / Filled (active) dual-style
- Size: 24–26px for nav, 18–20px for in-content actions
- Stroke width: 2px (outline variants)
- Source: Custom SVG set matching Twitter/X's icon style (similar to Remix Icon or custom)

---

## Shadows & Elevation

| Level | Shadow | Usage |
|-------|--------|-------|
| None | `none` | Default (flat design) |
| Dropdown | `0 0 15px rgba(255,255,255,0.2)` (dark) / `0 0 15px rgba(0,0,0,0.1)` (light) | Dropdown menus, popovers |
| Modal | `0 0 15px rgba(255,255,255,0.2)` (dark) | Compose modal, dialogs |
| Tooltip | `0 0 8px rgba(255,255,255,0.15)` (dark) | Hover tooltips on avatars |

Note: Twitter/X uses minimal shadows. Dark mode relies on surface color differentiation rather than shadows.

---

## Z-Index Scale

| Layer | z-index | Element |
|-------|---------|---------|
| Base | 0 | Feed, content |
| Sticky | 10 | Top bar, tab headers |
| Sidebar | 100 | Left sidebar (desktop) |
| Dropdown | 200 | Menus, popovers |
| Modal backdrop | 300 | Overlay |
| Modal | 400 | Dialogs, compose modal |
| Toast | 500 | Snackbar notifications |
| Tooltip | 600 | Hover cards |

---

## Accessibility

- Focus ring: 2px solid `--accent-blue`, 2px offset
- Minimum touch target: 44px × 44px (mobile)
- All icons have `aria-label`
- Color contrast ratios meet WCAG AA:
  - `--text-primary` on `--bg-primary`: ≥15:1 (dark), ≥16:1 (light)
  - `--text-secondary` on `--bg-primary`: ≥4.6:1 (dark), ≥4.5:1 (light)
  - `--accent-blue` on `--bg-primary`: ≥4.5:1
- Keyboard navigation: Tab through all interactive elements
- Screen reader: meaningful alt text on all images, `role` attributes on custom widgets
