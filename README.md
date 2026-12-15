# Obsidian Ranger

Desktop only. Install it from the [releases page](https://github.com/marek-ryan/Obsidian-ranger/releases/latest).

A Ranger-like file explorer for Obsidian with a three-column layout and vim keybindings.

<img width="2540" height="1384" alt="Ranger with a markdown preview and the marks panel open" src="https://github.com/user-attachments/assets/34c81d45-86ae-4a94-b261-aaf53be73b4e" />

## Features

- **Three-column layout**: parent folder, current folder and a preview pane, Miller-columns style
- **Vim-style navigation**: `h`, `j`, `k`, `l`, `gg` and `G`, plus the arrow keys
- **Fuzzy finder**: jump to any file or folder in the vault by typing part of its name or path; name matches rank above path matches
- **Directory marks**: bookmark a folder with `m` plus a letter and jump back with `'`, kept across sessions
- **File filtering**: narrow the current folder as you type, or toggle between common file types and all files
- **Markdown preview**: rendered markdown and images in the right-hand column
- **File operations**: create, copy, cut, paste, rename and delete files and folders
- **Multi-file selection**: copy, cut or trash a whole selection in one go
- **Sorting**: by name, date added, date modified or size
- **System trash**: deleted files go to the OS trash, so they can be restored

## Installation

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/marek-ryan/Obsidian-ranger/releases/latest)
2. Put them in `<vault>/.obsidian/plugins/obsidian-ranger/`
3. Reload Obsidian, turn on community plugins if needed, and enable "Ranger" in Settings > Community plugins

## Opening Ranger

Use the command palette (`Ctrl/Cmd + P`) and search for **"Ranger: Open file explorer"**.

You can also assign a custom hotkey in Obsidian Settings > Hotkeys.

## Quick reference

| Keys | Action |
|------|--------|
| `j` `k` or `↓` `↑` | Move down, up |
| `h` or `←` | Parent folder |
| `l` or `→` | Enter folder |
| `e` or `Enter` | Open file or folder |
| `gg`, `G`, `gh` | First item, last item, vault root |
| `/` | Fuzzy finder |
| `f` | Filter current folder |
| `m` + letter, `'` + letter | Set mark, jump to mark |
| `Space`, `v` | Toggle selection, select all |
| `yy`, `dd`, `pp` | Copy, cut, paste |
| `dt` | Move to system trash |
| `F2` | Rename |
| `:touch`, `:mkdir` | New file, new folder |
| `o`, `u` | Sort pane, undo pane |
| `zh` | Show or hide all file types |
| `?`, `q` | Help overlay, close Ranger |
| `Space`, `Esc` | Close overlays |

The full key list with every pane follows below.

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
| `/` | Open fuzzy finder (search the whole vault for files and folders) |

#### Fuzzy finder controls

| Key | Action |
|-----|--------|
| `Enter` | Open selected file or navigate to selected folder |
| `Esc` | Close fuzzy finder |
| `↓` / `Ctrl+n` / `Ctrl+j` | Move selection down |
| `↑` / `Ctrl+p` / `Ctrl+k` | Move selection up |

The fuzzy finder searches both files and folders in your vault. When you select:

- **A file**: it opens in the editor and closes the Ranger modal
- **A folder**: it navigates to that folder in the Ranger view (modal stays open)

<img width="2540" height="1384" alt="Fuzzy finder searching the vault" src="https://github.com/user-attachments/assets/881e8acc-70be-4a52-a5fa-3f772fbbc7a5" />

### Marks (bookmarks)

| Key | Action |
|-----|--------|
| `m` + `[a-z]` | Set mark at current directory (for example `ma` sets mark `a`) |
| `'` + `[a-z]` | Jump to mark (for example `'a` jumps to mark `a`) |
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
| `v` | Select all items in the current directory |

Selected items get an accent border. Use a selection to copy, cut or trash several items at once.

### Copy, cut & paste

| Key | Action |
|-----|--------|
| `yy` | Copy selected/current file(s) to clipboard |
| `dd` | Cut selected/current file(s) to clipboard (via action pane) |
| `pp` | Paste files from clipboard to current directory |

- Copied files stay in the clipboard after pasting
- Cut files leave the clipboard after pasting (a move)
- Cut files appear dimmed with strikethrough until pasted
- Status bar shows clipboard contents, for example "Cut: 3" or "Copied: 2"

### File operations (action pane)

Press `d` to open the action pane:

| Key | Action |
|-----|--------|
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

The status bar shows the current sort mode. Folders always come first, then files in the selected order.

<img width="2540" height="1384" alt="Vault root in the three-column view, sorted by name" src="https://github.com/user-attachments/assets/d7c5a8fb-3e7d-414f-bd82-bb848cfb7b87" />

### Rename

| Key | Action |
|-----|--------|
| `F2` | Rename current file or folder |
| `Enter` | Confirm rename |
| `Esc` | Cancel rename |

The rename dialog pre-fills the current name. For files, the name without the extension is pre-selected.

### Command console

| Key | Action |
|-----|--------|
| `:` | Open command console (as in Ranger and vim) |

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
| `Space` | Close overlays (help, marks, action, undo and sort panes), not in fuzzy or filter mode |

**Space key behavior:**

- In normal mode: Toggles selection on current file
- In overlay panes (help `?`, marks `m`/`'`, action `d`, undo `u`, sort `o`): Closes the overlay
- In fuzzy finder `/` and filter `f`: Space is used for typing (does not close)

### Help

| Key | Action |
|-----|--------|
| `?` | Toggle keyboard shortcuts help overlay |

Press `?` at any time for a centered help overlay with the keyboard shortcuts grouped by category. Close it with `?`, `Space`, `Esc` or `q`.

<img width="2540" height="1384" alt="Help overlay listing all keybindings" src="https://github.com/user-attachments/assets/1cee20a2-c44a-4a11-bd4a-4df50e25865a" />

## Interface

```
┌─────────────────────────────────────────────────────────────┐
│ Breadcrumb: / > folder > subfolder                          │
├─────────────────────────────────────────────────────────────┤
│ Parent dir  │ Current dir     │ Preview                     │
│             │                 │                             │
│ folder1     │ > file1.md      │ # File Content              │
│ folder2     │   file2.md      │                             │
│ [current]   │   subfolder/    │ This is the preview of      │
│ folder4     │   image.png     │ the selected file...        │
│             │                 │                             │
├─────────────────────────────────────────────────────────────┤
│ Status: 15 items | 3/15 | [2 selected] | Cut: 1 | Sort: Name│
├─────────────────────────────────────────────────────────────┤
│ Marks, sort or undo panel (context-sensitive, shown when    │
│ m, ', o, u, or d is pressed)                                │
└─────────────────────────────────────────────────────────────┘
```

### Columns

- **Left column (25%)**: parent directory contents, with the current folder highlighted. At the vault root it shows the vault name.
- **Middle column (30%)**: current directory contents with selection
- **Right column (45%)**: preview of the selected item
  - Files: rendered markdown, images and plain text (PDFs show a placeholder)
  - Folders: list of contents

### Visual indicators

- **Selected item**: highlighted with the accent color
- **Multi-selected items**: accent border on the left
- **Cut files**: dimmed with strikethrough
- **Folders**: item count in parentheses
- **Status bar**: item count, position, selection count, clipboard status, sort mode and file filter

## Performance

- **Fuzzy search**: input debounced by 150 ms, with lowercase names and paths cached up front
- **Large files**: files over 5 MB show "File too large to preview" instead of loading
- **Race conditions**: each async preview render is tracked, so a stale preview never replaces a newer one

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
| `manifest.json` | Plugin metadata |
| `styles.css` | UI styling |
| `package.json` | Build scripts and dev dependencies |
| `tsconfig.json` | TypeScript configuration |
| `esbuild.config.mjs` | Build configuration |
| `deploy.mjs` | Copies the build into a vault |

`main.js` is the build output. It is not tracked in the repo and ships as a release asset.

## Changelog

### 2.0.1

- **Binary copy**: `yy` then `pp` copies images, PDFs and other binary files byte for byte. Before, they were read as text and the copy came out corrupted.
- **Tighter fuzzy finder**: results must contain the query or match all its letters in order, so a search no longer lists every item that shares one letter with it.
- **Fresh search results**: the fuzzy finder sees pasted files and drops trashed ones without reopening Ranger.
- **Help overlay**: `:touch` and `:mkdir` show in full, and the header lists `q` as a close key.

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
