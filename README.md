# Obsidian Ranger

A Ranger-like file explorer for Obsidian with a three-column layout and vim keybindings.

<img width="2540" height="1384" alt="Ranger with a markdown preview and the marks panel open" src="https://github.com/user-attachments/assets/34c81d45-86ae-4a94-b261-aaf53be73b4e" />

## Features

- **Three-column layout** - Parent directory, current directory and a preview pane, Miller-columns style
- **Vim-style navigation** - `h`, `j`, `k`, `l`, `gg` and `G`, plus the arrow keys
- **Fuzzy finder** - Jump to any file or folder in the vault by typing part of its name or path, with name matches ranked first
- **Directory marks** - Bookmark a folder with `m` plus a letter and jump back with `'`, kept across sessions
- **File filtering** - Narrow the current directory as you type, or toggle between common file types and all files
- **Markdown preview** - Rendered markdown and images in the right-hand column
- **File operations** - Create, copy, cut, paste, rename and delete files and folders
- **Multi-file selection** - Copy, cut or trash a whole selection in one go
- **Sorting** - By name, date added, date modified or size
- **System trash** - Deleted files go to the OS trash, so they can be restored

## Opening Ranger

Use the command palette (`Ctrl/Cmd + P`) and search for **"Ranger: Open file explorer"**.

You can also assign a custom hotkey in Obsidian Settings > Hotkeys.

## Keybindings

### Navigation

| Key | Action |
|-----|--------|
| `j` / `↓` | Move down in file list |
| `k` / `↑` | Move up in file list |
| `h` / `←` | Go to parent directory |
| `l` / `→` | Enter directory (folders only) |
| `e` / `Enter` | Open file in editor / Enter directory |
| `gg` | Go to first item |
| `G` | Go to last item |
| `gh` | Go to vault root |

### Search & filter

| Key | Action |
|-----|--------|
| `f` | Filter current directory (type to filter, `Enter`/`Esc` to exit) |
| `/` | Open fuzzy finder (search entire vault for files and folders) |

#### Fuzzy finder controls

| Key | Action |
|-----|--------|
| `Enter` | Open selected file or navigate to selected folder |
| `Esc` | Close fuzzy finder |
| `↓` / `Ctrl+n` / `Ctrl+j` | Move selection down |
| `↑` / `Ctrl+p` / `Ctrl+k` | Move selection up |

The fuzzy finder searches both files and folders in your vault. When you select:

- **A file**: It opens in the editor and closes the Ranger modal
- **A folder**: It navigates to that folder in the Ranger view (modal stays open)
<img width="2540" height="1384" alt="Fuzzy finder searching the vault" src="https://github.com/user-attachments/assets/881e8acc-70be-4a52-a5fa-3f772fbbc7a5" />


### Marks (bookmarks)

| Key | Action |
|-----|--------|
| `m` + `[a-z]` | Set mark at current directory (e.g., `ma` sets mark 'a') |
| `'` + `[a-z]` | Jump to mark (e.g., `'a` jumps to mark 'a') |
| `''` | Jump to previous directory |
| `Esc` or `Space` | Close marks panel (when open) |


When you press `m` or `'`, a marks panel appears at the bottom showing:

- All your saved marks with their paths
- The special `''` mark for the previous directory

The panel resizes to fit the number of marks, and marks persist across sessions in localStorage.

### File visibility

| Key | Action |
|-----|--------|
| `zh` | Toggle file visibility filter |

By default, only common file types are shown: `.md`, `.png`, `.jpg`, `.jpeg` and `.pdf`.

Press `zh` to toggle showing all files in the vault.

### File selection

| Key | Action |
|-----|--------|
| `Space` | Toggle selection on current file and move down |
| `v` | Select all files in current directory |

Selected files are highlighted with an accent border. Use selection for batch copy, cut, or trash operations.

### Copy, cut & paste

| Key | Action |
|-----|--------|
| `yy` | Copy selected/current file(s) to clipboard |
| `dd` | Cut selected/current file(s) to clipboard (via action pane) |
| `pp` | Paste files from clipboard to current directory |

- Copied files stay in the clipboard after pasting
- Cut files leave the clipboard after pasting (a move)
- Cut files appear dimmed with strikethrough until pasted
- Status bar shows clipboard contents (e.g., "Cut: 3" or "Copied: 2")

### File operations (action pane)

Press `d` to open the action pane:

| Key | Action |
|-----|--------|
| `d` | Open action pane |
| `t` | Move to system trash |
| `d` | Cut file(s) to clipboard |
| `m` | Clear all marks (with confirmation) |
| `Esc` or `Space` | Close action pane |

#### System trash

Files go to the OS trash (Trash on Linux and macOS, Recycle Bin on Windows) and can be restored from there.

### Undo operations

Press `u` to open the undo pane:

| Key | Action |
|-----|--------|
| `u` | Open undo pane |
| `v` | Undo selection (clear all selected files) |
| `d` | Undo cut (clear clipboard if in cut mode) |
| `Esc` or `Space` | Close undo pane |

### Sorting

Press `o` to open the sort pane:

| Key | Action |
|-----|--------|
| `o` | Open sort pane |
| `a` | Sort by time added (creation time, newest first) |
| `c` | Sort by time changed (modification time, newest first) |
| `b` | Sort alphabetically by name (default) |
| `s` | Sort by file size (largest first) |
| `Esc` or `Space` | Close sort pane |

The current sort mode is displayed in the status bar. Folders are always sorted first, then files according to the selected sort mode.

<img width="2540" height="1384" alt="Vault root in the three-column view, sorted by name" src="https://github.com/user-attachments/assets/d7c5a8fb-3e7d-414f-bd82-bb848cfb7b87" />

### Rename

| Key | Action |
|-----|--------|
| `F2` | Rename current file or folder |
| `Enter` | Confirm rename |
| `Esc` | Cancel rename |

The rename dialog pre-fills with the current name. For files, the name (without extension) is pre-selected for easy editing.

### Command console

| Key | Action |
|-----|--------|
| `:` | Open command console (similar to Ranger/vim) |

#### Available commands

| Command | Action |
|---------|--------|
| `touch {filename}` | Create a new file in current directory (adds .md if no extension) |
| `mkdir {foldername}` | Create a new folder in current directory |

### Close

| Key | Action |
|-----|--------|
| `?` | Show keyboard shortcuts help overlay |
| `q` | Close Ranger |
| `Esc` | Close any open panel/overlay and return to main view, or clear selection |
| `Space` | Close overlays (help, marks, action/undo/sort panes) - does not work in fuzzy/filter modes |

**Space key behavior:**

- In normal mode: Toggles selection on current file
- In overlay panes (help `?`, marks `m`/`'`, action `d`, undo `u`, sort `o`): Closes the overlay
- In fuzzy finder `/` and filter `f`: Space is used for typing (does not close)

### Help

| Key | Action |
|-----|--------|
| `?` | Toggle keyboard shortcuts help overlay |

Press `?` at any time to display a centered help overlay showing all available keyboard shortcuts organized by category. The overlay can be closed by pressing `?`, `Space`, `Esc`, or `q`.

<img width="2540" height="1384" alt="Help overlay listing all keybindings" src="https://github.com/user-attachments/assets/1cee20a2-c44a-4a11-bd4a-4df50e25865a" />

## Interface

```
┌─────────────────────────────────────────────────────────────┐
│ Breadcrumb: / > folder > subfolder                          │
├─────────────────────────────────────────────────────────────┤
│ Parent Dir  │ Current Dir     │ Preview                     │
│             │                 │                             │
│ folder1     │ > file1.md      │ # File Content              │
│ folder2     │   file2.md      │                             │
│ [current]   │   subfolder/    │ This is the preview of      │
│ folder4     │   image.png     │ the selected file...        │
│             │                 │                             │
├─────────────────────────────────────────────────────────────┤
│ Status: 15 items | 3/15 | [2 selected] | Cut: 1 | Sort: name│
├─────────────────────────────────────────────────────────────┤
│ Marks/Sort/Undo Panel: (context-sensitive, shown when       │
│ m, ', o, u, or d is pressed)                                │
└─────────────────────────────────────────────────────────────┘
```

### Columns

- **Left column (25%)** - Parent directory contents, highlights current folder. When at root, shows the vault name as the root indicator.
- **Middle column (30%)** - Current directory contents with selection
- **Right column (45%)** - Preview of selected item:
  - Files: Rendered content (markdown rendered, images displayed, text shown)
  - Folders: List of contents

### Visual indicators

- **Selected item** - Highlighted with accent color
- **Multi-selected items** - Left border accent indicator
- **Cut files** - Dimmed with strikethrough
- **Folders** - Show item count in parentheses
- **Status bar** - Shows item count, position, selection count, clipboard status, and sort mode

## Quick reference card

| Category | Keys | Action |
|----------|------|--------|
| **Move** | `j`/`k` or `↓`/`↑` | Down/Up |
| **Move** | `h`/`←` | Parent |
| **Move** | `l`/`→` | Enter folder |
| **Move** | `e`/`Enter` | Open file/folder |
| **Move** | `gg`/`G` | First/Last |
| **Search** | `/` | Fuzzy find |
| **Filter** | `f` | Filter directory |
| **Marks** | `m[a-z]` | Set mark |
| **Marks** | `'[a-z]` | Jump to mark |
| **Select** | `Space` | Toggle selection |
| **Select** | `v` | Select all |
| **Copy** | `yy` | Copy to clipboard |
| **Cut** | `d` → `d` | Cut to clipboard |
| **Paste** | `pp` | Paste from clipboard |
| **Trash** | `d` → `t` | Move to system trash |
| **Rename** | `F2` | Rename file/folder |
| **Sort** | `o[a/c/b/s]` | Change sort order |
| **Undo** | `u[v/d]` | Undo selection/cut |
| **Create** | `:touch` | New file |
| **Create** | `:mkdir` | New folder |
| **Help** | `?` | Show shortcuts |
| **Toggle** | `zh` | Show/hide all files |
| **Exit** | `q` | Close Ranger |
| **Close Panes** | `Space` | Close overlays |

## Performance

- **Fuzzy search** - Debounced input (150ms) with pre-computed lowercase caching
- **Large files** - Files over 5MB show "File too large to preview" instead of loading
- **Race conditions** - Async rendering tracked to prevent stale previews

## Installation

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/marek-ryan/Obsidian-ranger/releases/latest)
2. Put them in `<vault>/.obsidian/plugins/obsidian-ranger/`
3. Reload Obsidian, turn on community plugins if needed, and enable "Ranger" in Settings > Community plugins

Desktop only.

## Development

```bash
npm install
npm run dev       # watch mode
npm run build     # type-check and production build
OBSIDIAN_VAULT=~/path/to/vault npm run deploy   # build and copy into a vault
```

## Files

| File | Description |
|------|-------------|
| `main.ts` | Plugin source code |
| `main.js` | Compiled plugin (generated) |
| `manifest.json` | Plugin metadata |
| `styles.css` | UI styling |
| `package.json` | NPM dependencies |
| `tsconfig.json` | TypeScript configuration |
| `esbuild.config.mjs` | Build configuration |
| `deploy.mjs` | Copies the build into a vault |

## Changelog

### 2.0.0

- **`l` only enters folders**: The `l` key now navigates into folders and no longer opens files, which makes navigation more predictable and closer to Ranger.
- **Open key**: `e` or `Enter` opens files in the editor. Both keys also enter folders.
- **Arrow keys**: The arrow keys mirror the vim keys:
  - `↑` = `k` (move up)
  - `↓` = `j` (move down)
  - `←` = `h` (go to parent directory)
  - `→` = `l` (enter folder)
- **Pane hints and `Space` to close**: Action, undo and sort panes show a "Press key or SPACE to cancel" hint. `Space` closes the help, marks, action, undo and sort overlays (not the fuzzy finder, filter, rename, command console or confirm dialogs).
- **Larger help overlay**: The `?` popup is bigger and easier to read, and documents more of the keybindings.
- **System trash on every OS**: `d` then `t` moves files to the Trash or Recycle Bin through Obsidian, not only to the Linux freedesktop trash.

## License

MIT, see [LICENSE](LICENSE).
