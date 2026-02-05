# Help Sidebar - Visual Layout Reference

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Breadcrumb: / > Documents > Notes                                        │
├─────────────┬─────────────────┬──────────────────────────────────────────┤
│   PARENT    │    CURRENT      │         HELP SIDEBAR (4th Column)        │
│             │                 │                                          │
│ ../         │ > file1.md      │ Keyboard Shortcuts                       │
│ Documents/  │   file2.md      │ ? to close                               │
│             │   folder/       │ ──────────────────────────────────────── │
│             │   notes.md      │ ┌──────────────┬──────────────┐          │
│             │                 │ │ Navigation   │ Search       │          │
│             │                 │ │ j/k   Down/Up│ /    Fuzzy   │          │
│             │                 │ │ h     Parent │ f    Filter  │          │
│             │                 │ │ l/↵   Enter  │ zh   Hidden  │          │
│             │                 │ │ gg    First  │              │          │
│             │                 │ │ G     Last   │              │          │
│             │                 │ │ gh    Root   │              │          │
│             │                 │ └──────────────┴──────────────┘          │
│             │                 │ ┌──────────────┬──────────────┐          │
│             │                 │ │ Selection    │ Clipboard    │          │
│             │                 │ │ Space Toggle │ yy    Copy   │          │
│             │                 │ │ v     All    │ dd    Cut    │          │
│             │                 │ │ ESC   Clear  │ pp    Paste  │          │
│             │                 │ └──────────────┴──────────────┘          │
│             │                 │ ┌──────────────┬──────────────┐          │
│             │                 │ │ File Ops     │ Marks        │          │
│             │                 │ │ d     Menu   │ m{a-z} Set   │          │
│             │                 │ │ dt    Trash  │ '{a-z} Jump  │          │
│             │                 │ │ F2    Rename │ ''     Prev  │          │
│             │                 │ │ :touch New   │ dm     Clear │          │
│             │                 │ │ :mkdir Dir   │              │          │
│             │                 │ └──────────────┴──────────────┘          │
│             │                 │ ┌──────────────┬──────────────┐          │
│             │                 │ │ Sorting      │ Undo         │          │
│             │                 │ │ o     Menu   │ u     Menu   │          │
│             │                 │ │ ob    Name   │ uv    Select │          │
│             │                 │ │ oa    Added  │ ud    Cut    │          │
│             │                 │ │ oc    Changed│              │          │
│             │                 │ │ os    Size   │              │          │
│             │                 │ └──────────────┴──────────────┘          │
│             │                 │ ┌──────────────┬──────────────┐          │
│             │                 │ │ Commands     │ Fuzzy Nav    │          │
│             │                 │ │ :     Mode   │ ↓/^j  Down   │          │
│             │                 │ │              │ ↑/^k  Up     │          │
│             │                 │ │              │ ↵     Open   │          │
│             │                 │ │              │ ESC   Close  │          │
│             │                 │ └──────────────┴──────────────┘          │
│             │                 │ ┌──────────────────────────────┐          │
│             │                 │ │ General                      │          │
│             │                 │ │ ?     Toggle help            │          │
│             │                 │ │ q     Quit                   │          │
│             │                 │ │ ESC   Close/Clear            │          │
│             │                 │ └──────────────────────────────┘          │
└─────────────┴─────────────────┴──────────────────────────────────────────┘
  Status: 3 items | Filter: none | Sort: name
```

## Layout Characteristics

### Header

- Title: "Keyboard Shortcuts" (14px, bold)
- Hint: "? to close" (11px, italic, muted)
- 2px accent border bottom

### Grid Layout

- 2 columns for sections
- 8px gap between sections
- Each section has:
  - Title (11px, uppercase, bold, accent color)
  - Items list (10px font size)
  - Compact 3px vertical spacing

### Shortcut Items

- Key: Monospace, 10px, centered in 50px box
- Description: Regular, 10px, abbreviated
- 6px gap between key and description
- Hover effect for better visibility

### Scrolling

- Content area is scrollable
- Header stays fixed at top
- Smooth scroll behavior

## Color Scheme

Uses Obsidian's native CSS variables:

- `--background-primary`: Main background
- `--background-secondary`: Section backgrounds
- `--text-normal`: Primary text
- `--text-muted`: Descriptions
- `--text-accent`: Keys
- `--interactive-accent`: Borders and titles
- `--background-modifier-border`: Subtle borders
- `--background-modifier-hover`: Item hover state

## Space Optimization

- 2-column grid reduces vertical scrolling by ~50%
- Abbreviated descriptions save horizontal space
- Minimal padding/margins throughout
- Small font sizes maximize information density
- Uppercase section titles save vertical space
