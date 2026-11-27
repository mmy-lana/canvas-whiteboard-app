# Blueprint — Technical Drawing Board

A vector drawing and technical diagramming whiteboard built with React 19, TypeScript, HTML5 Canvas, and Tailwind CSS. Styled with blueprint aesthetics and engineered for architectural diagrams, system wireframes, and freehand drafting.

---

## Features

- **Vector & Freehand Tools**:
  - Selection, translation, rotation, and multi-handle resizing
  - Freehand brush with heuristic shape recognition (auto-detects rectangles, circles, lines, and arrows)
  - Primitives: Rectangle, Ellipse, Diamond, Line, Arrow, Text, and Dimension lines
  - Architecture & UI Stamp Library (Drag-and-drop or click-to-place)
  - Freeform polygon lasso and rectangular marquee selection
- **Magnetic Snapping**: Dynamic snapping to connection points on nearby shapes with persistent connector tracking.
- **Presentation Mode**: Create, frame, and sequence viewport slides with smooth camera interpolation.
- **Export & Portability**:
  - Clean vector SVG export
  - High-DPI raster export (PNG / WebP at 1×, 2×, 4×)
  - Portable `.blueprint` JSON save/load format
  - LocalStorage autosave with recovery
- **Theming & Display**:
  - Dark Navy Blueprint, Chalkboard Black, and Technical Grid Paper themes
  - Square, Dot, and Isometric grid modes with offscreen canvas caching
  - Responsive layout with collapsible panels and mobile touch support

---

## Tech Stack

- **Framework**: React 19, Vite 8
- **Styling**: Tailwind CSS v4
- **UI Components**: Radix UI Primitives (`@radix-ui/react-dialog`, `@radix-ui/react-slider`, `@radix-ui/react-switch`, `@radix-ui/react-tooltip`, `@radix-ui/react-popover`)
- **State & Rendering**: Custom `requestAnimationFrame` render loop with transient interaction buffers and React context
- **Testing**: Vitest + Testing Library + jsdom

---

## Getting Started

### Prerequisites

- Node.js `>=20.19.0 || >=22.12.0` (20.19+ or 22.12+; matches `engines` in `package.json`)
- pnpm (or npm / yarn)

### Installation

```bash
# Install dependencies
pnpm install
```

### Development

```bash
# Start Vite development server
pnpm dev
```

### Testing & Linting

```bash
# Run unit & geometry tests
pnpm test

# Run Vitest UI
pnpm test:ui

# Lint TypeScript and React sources
pnpm lint
```

### Production Build

```bash
# Type check and build bundle
pnpm build

# Preview production build locally
pnpm preview
```

---

---

## Feature verification

Each headline behavior was exercised against the real engine/UI (see the test
suite, `pnpm test`):

| Claim | Status |
| --- | --- |
| Stamp library inserts stamps | PASS |
| Magnetic snapping aligns shapes | PASS |
| Presentation playback navigates frames with camera interpolation | PASS |
| PNG/WebP downloads at 2× and 4× | PASS |
| `.blueprint` file round-trip (save → load) | PASS |
| localStorage autosave recovery after reload | PASS |

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `V` | Select tool |
| `B` | Brush tool |
| `L` | Line tool |
| `R` | Rectangle tool |
| `O` | Ellipse tool |
| `D` | Diamond tool |
| `A` | Arrow tool |
| `T` | Text tool |
| `M` | Lasso selection |
| `N` | Dimension tool |
| `H` | Pan tool |
| `Space` + Drag | Pan canvas |
| `Scroll` / Pinch | Zoom anchored at cursor |
| `Ctrl` / `Cmd` + `Z` | Undo |
| `Ctrl` / `Cmd` + `Shift` + `Z` (or `Ctrl` + `Y`) | Redo |
| `Ctrl` / `Cmd` + `D` | Duplicate selection |
| `Ctrl` / `Cmd` + `C` / `V` | Copy / Paste selection |
| `Ctrl` / `Cmd` + `A` | Select all shapes |
| `Del` / `Backspace` | Delete selected shapes |
| `F` | Fit view to content |
| `0` | Reset zoom to 100% |
| `G` | Toggle grid visibility |
| `?` | Open shortcuts help modal |
| `Esc` | Deselect / close dialogs |

---

## License

MIT — declared as `"license": "MIT"` in `package.json` and in the [LICENSE](./LICENSE) file.
