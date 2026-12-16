# Obsidian Ranger

A keyboard-driven file explorer for Obsidian, modeled on Ranger, the terminal file manager. It opens as a popup over your note, with three columns and vim keybindings.

Desktop only. Install it from the [releases page](https://github.com/marek-ryan/Obsidian-ranger/releases/latest).

<img width="2540" height="1384" alt="Ranger with a markdown preview and the marks panel open" src="https://github.com/user-attachments/assets/34c81d45-86ae-4a94-b261-aaf53be73b4e" />

## Features

- **Three-column layout**: parent folder, current folder and a preview pane
- **Vim-style navigation**: `h`, `j`, `k`, `l`, `gg` and `G`, plus the arrow keys
- **Fuzzy finder**: jump to any file or folder in the vault by typing part of its name or path
- **Folder marks**: bookmark a folder with `m` plus a letter and jump back with `'` plus that letter. Marks are kept across sessions.
- **Filter**: narrow the current folder as you type
- **File-type filter**: shows `.md`, `.png`, `.jpg`, `.jpeg` and `.pdf` files by default. Press `zh` to show all files.
- **Markdown preview**: rendered markdown and images in the right-hand column
- **File operations**: create, copy, cut, paste, rename and trash files and folders, one at a time or as a selection. Trashed items go to the OS trash and can be restored.
- **Sorting**: by name, date added, date modified or size

## Installation

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/marek-ryan/Obsidian-ranger/releases/latest)
2. Put them in `<vault>/.obsidian/plugins/obsidian-ranger/`
3. Reload Obsidian and turn on community plugins if needed. Enable "Ranger" in Settings > Community plugins.

## Opening Ranger

Use the command palette (`Ctrl/Cmd + P`) and search for **"Ranger: Open file explorer"**, or assign a hotkey in Obsidian Settings > Hotkeys.

## Interface

- **Left column**: the parent folder, with the current folder highlighted. At the vault root it shows the vault name.
- **Middle column**: the current folder. The current item is highlighted with the accent color, and folders show their item count in parentheses.
- **Right column**: a preview of the current item
  - Files: rendered markdown, images and plain text (PDFs show a placeholder, files over 5 MB show "File too large to preview")
  - Folders: list of contents
- **Status bar**: item count, position, selection count, clipboard status, sort mode and file-type filter

## Keybindings

### Navigation

| Key | Action |
|-----|--------|
| `j` / `↓` | Move down in file list |
| `k` / `↑` | Move up in file list |
| `h` / `←` | Go to the parent folder |
| `l` / `→` | Enter the folder (does not open files) |
| `e` / `Enter` | Open the file in the editor, or enter the folder |
| `gg` | Go to first item |
| `G` | Go to last item |
| `gh` | Go to vault root |

### Search & filter

| Key | Action |
|-----|--------|
| `f` | Filter the current folder as you type. `Enter` or `Esc` closes the filter box and keeps the list filtered. |
| `/` | Open the fuzzy finder to search the whole vault for files and folders |

#### Fuzzy finder controls

| Key | Action |
|-----|--------|
| `Enter` | Open selected file or navigate to selected folder |
| `Esc` | Close fuzzy finder |
| `↓` / `Ctrl+n` / `Ctrl+j` | Move selection down |
| `↑` / `Ctrl+p` / `Ctrl+k` | Move selection up |

Picking a file opens it in the editor and closes Ranger. Picking a folder jumps to it and Ranger stays open.

<img width="2540" height="1384" alt="Fuzzy finder searching the vault" src="https://github.com/user-attachments/assets/881e8acc-70be-4a52-a5fa-3f772fbbc7a5" />

### Marks (bookmarks)

| Key | Action |
|-----|--------|
| `m` + `[a-z]` | Mark the current folder (for example `ma` sets mark `a`) |
| `'` + `[a-z]` | Jump to mark (for example `'a` jumps to mark `a`) |
| `''` | Jump back to the folder you were in before |
| `Esc` or `Space` | Close the marks pane |

Pressing `m` or `'` opens a pane at the bottom with your saved marks, their paths and the `''` mark for the previous folder. Marks are kept across sessions.

### File-type filter

| Key | Action |
|-----|--------|
| `zh` | Switch between the default file types and all files |

By default only `.md`, `.png`, `.jpg`, `.jpeg` and `.pdf` files are shown.

### File selection

| Key | Action |
|-----|--------|
| `Space` | Select or deselect the current item and move down |
| `v` | Select all items in the current folder |

Selected items get an accent border. Use a selection to copy, cut or trash several items at once.

### Copy, cut & paste

| Key | Action |
|-----|--------|
| `yy` | Copy the selected items, or the current one if nothing is selected |
| `dd` | Cut the selected items, or the current one if nothing is selected |
| `pp` | Paste into the current folder |

- Ranger has its own clipboard, separate from the system one
- Copied files stay in the clipboard after pasting, so you can paste them again
- Pasting cut files moves them and empties the clipboard
- Cut files appear dimmed with strikethrough until pasted
- Status bar shows clipboard contents, for example "Cut: 3" or "Copied: 2"

### File operations (action pane)

Press `d` to open the action pane:

| Key | Action |
|-----|--------|
| `t` | Move to system trash |
| `d` | Cut to the clipboard |
| `m` | Clear all marks (asks first) |
| `Esc` or `Space` | Close action pane |

Trashed files go to the OS trash (Trash on Linux and macOS, Recycle Bin on Windows) and can be restored from there.

### Deselect or cancel a cut

Press `u` to open the undo pane. It only clears the selection or cancels a pending cut:

| Key | Action |
|-----|--------|
| `u` | Open undo pane |
| `v` | Deselect everything (no files are touched) |
| `d` | Cancel a pending cut |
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

Folders always come first, then files in the selected order.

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
| `touch {filename}` | Create a new file in the current folder (adds .md if no extension) |
| `mkdir {foldername}` | Create a new folder in the current folder |

### Help and closing

| Key | Action |
|-----|--------|
| `?` | Show the help overlay with all shortcuts |
| `q` | Close Ranger |
| `Esc` | Close the topmost open pane, or clear the selection if none is open |
| `Space` | Close the help, marks, action, undo or sort pane. It does not close the fuzzy finder or the filter. |

`?` opens a help overlay with the shortcuts grouped by category. Close it with `?`, `Space`, `Esc` or `q`.

<img width="2540" height="1384" alt="Help overlay listing all keybindings" src="https://github.com/user-attachments/assets/1cee20a2-c44a-4a11-bd4a-4df50e25865a" />

## Development

```bash
npm install
npm run build     # type-check and production build
```

## Changelog

Release notes are on the [releases page](https://github.com/marek-ryan/Obsidian-ranger/releases).

## License

MIT, see [LICENSE](LICENSE).
