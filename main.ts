import {
    App,
    Plugin,
    Modal,
    TFile,
    TFolder,
    TAbstractFile,
    MarkdownRenderer,
    Notice,
    Component,
} from 'obsidian';

// Constants
const ALLOWED_EXTENSIONS = ['.md', '.png', '.jpg', '.jpeg', '.pdf'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const FUZZY_DEBOUNCE_MS = 150;
const MARKS_STORAGE_KEY = 'obsidian-ranger-marks';

// Types
interface RangerMarks {
    [key: string]: string;
}

interface FileItem {
    file: TAbstractFile;
    name: string;
    path: string;
    isFolder: boolean;
    itemCount?: number;
}

interface FuzzyMatch {
    file: TFile | TFolder;
    name: string;
    path: string;
    nameLower: string;
    pathLower: string;
    score: number;
    isFolder: boolean;
}

// Overlay types for stack-based management
type Overlay = "deleteConfirm" | "clearMarksConfirm" | "command" | "rename" | "actionPane" | "undoPane" | "sortPane" | "fuzzy" | "filter" | "marks" | "help";

// Main Plugin
export default class RangerPlugin extends Plugin {
    async onload() {
        this.addCommand({
            id: 'open-ranger',
            name: 'Open file explorer',
            callback: () => {
                new RangerModal(this.app).open();
            },
        });
    }
}

// Ranger Modal
class RangerModal extends Modal {
    private currentPath: string = '/';
    private selectedIndex: number = 0;
    private items: FileItem[] = [];
    private previousPath: string = '/';
    private showAllFiles: boolean = false;
    private filterMode: boolean = false;
    private filterText: string = '';
    private fuzzyMode: boolean = false;
    private marksMode: 'set' | 'jump' | null = null;
    private marks: RangerMarks = {};
    private pendingKey: string = '';
    private fuzzyResults: FuzzyMatch[] = [];
    private fuzzySelectedIndex: number = 0;
    private allFiles: FuzzyMatch[] = [];
    private fuzzyDebounceTimer: NodeJS.Timeout | null = null;
    private deleteConfirmMode: boolean = false;
    private clearMarksConfirmMode: boolean = false;
    private currentRendererId: number = 0;
    private renderComponent: Component;
    private commandMode: boolean = false;
    private commandInputEl: HTMLInputElement | null = null;
    private commandOverlayEl: HTMLElement | null = null;

    // Rename mode
    private renameMode: boolean = false;
    private renameInputEl: HTMLInputElement | null = null;
    private renameOverlayEl: HTMLElement | null = null;

    // Clipboard and selection state
    private clipboard: { mode: 'copy' | 'cut'; files: string[] } = { mode: 'copy', files: [] };
    private selectedPaths: Set<string> = new Set();
    private visualMode: boolean = false;
    private visualAnchor: number = -1;

    // Action pane (for 'd' key)
    private actionPaneMode: boolean = false;
    private actionPaneEl: HTMLElement | null = null;

    // Undo pane (for 'u' key)
    private undoPaneMode: boolean = false;
    private undoPaneEl: HTMLElement | null = null;

    // Sort pane (for 'o' key)
    private sortPaneMode: boolean = false;
    private sortPaneEl: HTMLElement | null = null;
    private sortMode: 'name' | 'added' | 'changed' | 'size' = 'name';

    // Help pane (for '?' key)
    private helpPaneMode: boolean = false;
    private helpPaneEl: HTMLElement | null = null;
    private helpOverlayEl: HTMLElement | null = null;

    // Overlay stack for ESC handling
    private overlayStack: Overlay[] = [];

    // Pending key timeout
    private pendingKeyTimeout: NodeJS.Timeout | null = null;

    // DOM Elements
    private breadcrumbEl: HTMLElement | null = null;
    private parentColumnEl: HTMLElement | null = null;
    private currentColumnEl: HTMLElement | null = null;
    private previewColumnEl: HTMLElement | null = null;
    private filterBarEl: HTMLElement | null = null;
    private filterInputEl: HTMLInputElement | null = null;
    private marksPanelEl: HTMLElement | null = null;
    private fuzzyOverlayEl: HTMLElement | null = null;
    private fuzzyInputEl: HTMLInputElement | null = null;
    private fuzzyResultsEl: HTMLElement | null = null;
    private statusBarEl: HTMLElement | null = null;
    private confirmOverlayEl: HTMLElement | null = null;
    private clearMarksConfirmOverlayEl: HTMLElement | null = null;

    constructor(app: App) {
        super(app);
        this.loadMarks();
        this.buildFileCache();
        this.renderComponent = new Component();
        this.renderComponent.load();
    }

    onOpen() {
        const { contentEl, modalEl } = this;
        modalEl.addClass('ranger-modal-container');
        contentEl.empty();
        contentEl.addClass('ranger-modal');

        this.createUI();
        this.navigateTo('/');
        this.registerKeyboardHandler();
    }

    onClose() {
        const { contentEl } = this;

        // Clear debounce timer
        if (this.fuzzyDebounceTimer) {
            clearTimeout(this.fuzzyDebounceTimer);
        }

        // Clean up all overlays
        if (this.fuzzyOverlayEl) {
            this.fuzzyOverlayEl.remove();
            this.fuzzyOverlayEl = null;
        }
        if (this.confirmOverlayEl) {
            this.confirmOverlayEl.remove();
            this.confirmOverlayEl = null;
        }
        if (this.clearMarksConfirmOverlayEl) {
            this.clearMarksConfirmOverlayEl.remove();
            this.clearMarksConfirmOverlayEl = null;
        }
        if (this.commandOverlayEl) {
            this.commandOverlayEl.remove();
            this.commandOverlayEl = null;
        }
        if (this.renameOverlayEl) {
            this.renameOverlayEl.remove();
            this.renameOverlayEl = null;
        }
        if (this.actionPaneEl) {
            this.actionPaneEl.remove();
            this.actionPaneEl = null;
        }
        if (this.undoPaneEl) {
            this.undoPaneEl.remove();
            this.undoPaneEl = null;
        }
        if (this.sortPaneEl) {
            this.sortPaneEl.remove();
            this.sortPaneEl = null;
        }
        if (this.helpOverlayEl) {
            this.helpOverlayEl.remove();
            this.helpOverlayEl = null;
        }
        if (this.helpPaneEl) {
            this.helpPaneEl = null;
        }

        // Clear pending key timeout
        if (this.pendingKeyTimeout) {
            clearTimeout(this.pendingKeyTimeout);
            this.pendingKeyTimeout = null;
        }

        // Reset all mode flags
        this.fuzzyMode = false;
        this.filterMode = false;
        this.marksMode = null;
        this.deleteConfirmMode = false;
        this.clearMarksConfirmMode = false;
        this.commandMode = false;
        this.renameMode = false;
        this.actionPaneMode = false;
        this.undoPaneMode = false;
        this.sortPaneMode = false;
        this.helpPaneMode = false;
        this.visualMode = false;

        // Reset input references
        this.fuzzyInputEl = null;
        this.commandInputEl = null;
        this.renameInputEl = null;

        // Clean up render component
        this.renderComponent.unload();

        // Clear overlay stack
        this.overlayStack = [];

        // Empty content last
        contentEl.empty();
    }

    // Overlay stack management
    private pushOverlay(overlay: Overlay) {
        // Avoid duplicates - remove if exists, then push to top
        this.removeOverlay(overlay);
        this.overlayStack.push(overlay);
    }

    private removeOverlay(overlay: Overlay) {
        const index = this.overlayStack.indexOf(overlay);
        if (index !== -1) {
            this.overlayStack.splice(index, 1);
        }
    }

    private popOverlay(): Overlay | undefined {
        return this.overlayStack.pop();
    }

    private topOverlay(): Overlay | undefined {
        return this.overlayStack.length > 0 ? this.overlayStack[this.overlayStack.length - 1] : undefined;
    }

    private createUI() {
        const { contentEl } = this;

        // Breadcrumb
        this.breadcrumbEl = contentEl.createDiv({ cls: 'ranger-breadcrumb' });

        // Columns container
        const columnsEl = contentEl.createDiv({ cls: 'ranger-columns' });

        // Parent column
        const parentCol = columnsEl.createDiv({ cls: 'ranger-column ranger-column-parent' });
        this.parentColumnEl = parentCol.createDiv({ cls: 'ranger-column-content' });

        // Current column
        const currentCol = columnsEl.createDiv({ cls: 'ranger-column ranger-column-current' });
        this.currentColumnEl = currentCol.createDiv({ cls: 'ranger-column-content' });

        // Preview column
        const previewCol = columnsEl.createDiv({ cls: 'ranger-column ranger-column-preview' });
        this.previewColumnEl = previewCol.createDiv({ cls: 'ranger-preview' });

        // Filter bar (hidden by default)
        this.filterBarEl = contentEl.createDiv({ cls: 'ranger-filter-bar' });
        this.filterBarEl.style.display = 'none';
        this.filterBarEl.createEl('label', { text: 'Filter:' });
        this.filterInputEl = this.filterBarEl.createEl('input', {
            type: 'text',
            placeholder: 'Type to filter...',
        });

        // Marks panel (hidden by default)
        this.marksPanelEl = contentEl.createDiv({ cls: 'ranger-marks-panel' });
        this.marksPanelEl.style.display = 'none';

        // Status bar
        this.statusBarEl = contentEl.createDiv({ cls: 'ranger-status-bar' });
    }

    private registerKeyboardHandler() {
        this.contentEl.tabIndex = 0;
        this.contentEl.focus();

        // Use capture phase to intercept Escape before Obsidian's modal handler
        this.contentEl.addEventListener('keydown', (e: KeyboardEvent) => {
            this.handleKeydown(e);
        }, { capture: true });
    }

    private handleKeydown(e: KeyboardEvent) {
        // CRITICAL: Fully suppress Escape to prevent Obsidian's modal close behavior
        // We handle ALL Escape behavior ourselves - NEVER let it close the modal
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.handleEscape();
            return;
        }

        // Handle delete confirmation mode
        if (this.deleteConfirmMode) {
            this.handleDeleteConfirmKey(e);
            return;
        }

        // Handle clear marks confirmation mode
        if (this.clearMarksConfirmMode) {
            this.handleClearMarksConfirmKey(e);
            return;
        }

        // Handle command mode
        if (this.commandMode) {
            this.handleCommandKey(e);
            return;
        }

        // Handle rename mode
        if (this.renameMode) {
            this.handleRenameKey(e);
            return;
        }

        // Handle action pane mode
        if (this.actionPaneMode) {
            this.handleActionPaneKey(e);
            return;
        }

        // Handle undo pane mode
        if (this.undoPaneMode) {
            this.handleUndoPaneKey(e);
            return;
        }

        // Handle sort pane mode
        if (this.sortPaneMode) {
            this.handleSortPaneKey(e);
            return;
        }

        // Handle help pane mode
        if (this.helpPaneMode) {
            this.handleHelpPaneKey(e);
            return;
        }

        // Handle fuzzy mode
        if (this.fuzzyMode) {
            this.handleFuzzyKey(e);
            return;
        }

        // Handle filter mode
        if (this.filterMode) {
            this.handleFilterKey(e);
            return;
        }

        // Handle marks mode
        if (this.marksMode) {
            this.handleMarksKey(e);
            return;
        }

        // Handle pending 'g' or 'd' key
        if (this.pendingKey === 'g') {
            this.handlePendingG(e);
            return;
        }

        if (this.pendingKey === 'y') {
            this.handlePendingY(e);
            return;
        }

        if (this.pendingKey === 'p') {
            this.handlePendingP(e);
            return;
        }

        // Handle pending 'z' key
        if (this.pendingKey === 'z') {
            this.handlePendingZ(e);
            return;
        }

        // Normal mode
        this.handleNormalKey(e);
    }

    // Centralized Escape routing via overlay stack
    private handleEscape() {
        const top = this.topOverlay();

        if (top) {
            // Close only the topmost overlay
            switch (top) {
                case 'deleteConfirm':
                    this.hideDeleteConfirmation();
                    break;
                case 'clearMarksConfirm':
                    this.hideClearMarksConfirmation();
                    break;
                case 'command':
                    this.exitCommandMode();
                    break;
                case 'rename':
                    this.exitRenameMode();
                    break;
                case 'actionPane':
                    this.hideActionPane();
                    break;
                case 'undoPane':
                    this.hideUndoPane();
                    break;
                case 'sortPane':
                    this.hideSortPane();
                    break;
                case 'help':
                    this.hideHelpPane();
                    break;
                case 'fuzzy':
                    this.exitFuzzyMode();
                    break;
                case 'filter':
                    this.exitFilterMode();
                    break;
                case 'marks':
                    this.exitMarksMode();
                    break;
            }
            return;
        }

        // No overlay open - handle "soft escape" behavior (visual mode / selection)
        // but NEVER close the modal (only 'q' closes the modal)
        if (this.visualMode) {
            this.visualMode = false;
            this.visualAnchor = -1;
            this.render();
        } else if (this.selectedPaths.size > 0) {
            this.selectedPaths.clear();
            this.render();
        }
        // If nothing to clear, Escape just does nothing (modal stays open)
    }

    private handleNormalKey(e: KeyboardEvent) {
        switch (e.key) {
            case 'j':
                e.preventDefault();
                this.moveSelection(1);
                break;
            case 'k':
                e.preventDefault();
                this.moveSelection(-1);
                break;
            case 'h':
                e.preventDefault();
                this.goToParent();
                break;
            case 'l':
                e.preventDefault();
                this.enterFolderOnly();
                break;
            case 'ArrowDown':
                e.preventDefault();
                this.moveSelection(1);
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.moveSelection(-1);
                break;
            case 'ArrowLeft':
                e.preventDefault();
                this.goToParent();
                break;
            case 'ArrowRight':
                e.preventDefault();
                this.enterFolderOnly();
                break;
            case 'e':
            case 'Enter':
                e.preventDefault();
                this.enterOrOpen();
                break;
            case 'g':
                e.preventDefault();
                this.pendingKey = 'g';
                break;
            case 'G':
                e.preventDefault();
                this.goToLast();
                break;
            case 'f':
                e.preventDefault();
                this.enterFilterMode();
                break;
            case '/':
                e.preventDefault();
                this.enterFuzzyMode();
                break;
            case 'm':
                e.preventDefault();
                this.enterSetMarkMode();
                break;
            case "'":
                e.preventDefault();
                this.enterJumpMarkMode();
                break;
            case 'z':
                e.preventDefault();
                this.setPendingKey('z');
                break;
            case 'd':
                e.preventDefault();
                this.showActionPane();
                break;
            case 'y':
                e.preventDefault();
                this.setPendingKey('y');
                break;
            case 'p':
                e.preventDefault();
                this.setPendingKey('p');
                break;
            case ' ':
                e.preventDefault();
                this.toggleSelection();
                break;
            case 'v':
                e.preventDefault();
                this.selectAllFiles();
                break;
            case 'u':
                e.preventDefault();
                this.showUndoPane();
                break;
            case 'o':
                e.preventDefault();
                this.showSortPane();
                break;
            case 'q':
                e.preventDefault();
                this.close();
                break;
            case ':':
                e.preventDefault();
                this.enterCommandMode();
                break;
            case 'F2':
                e.preventDefault();
                this.enterRenameMode();
                break;
            case '?':
                e.preventDefault();
                this.showHelpPane();
                break;
            // Note: Escape is handled centrally in handleEscape() via overlay stack
        }
    }

    private handlePendingG(e: KeyboardEvent) {
        e.preventDefault();
        this.clearPendingKey();

        switch (e.key) {
            case 'g':
                this.goToFirst();
                break;
            case 'h':
                this.goToRoot();
                break;
        }
    }

    private handlePendingZ(e: KeyboardEvent) {
        e.preventDefault();
        this.clearPendingKey();

        if (e.key === 'h') {
            this.toggleFileVisibility();
        }
    }

    private handlePendingY(e: KeyboardEvent) {
        e.preventDefault();
        this.clearPendingKey();

        if (e.key === 'y') {
            // yy - copy
            this.executeCopy();
        }
    }

    private handlePendingP(e: KeyboardEvent) {
        e.preventDefault();
        this.clearPendingKey();

        if (e.key === 'p') {
            // pp - paste
            this.executePaste();
        }
    }

    private setPendingKey(key: string) {
        this.pendingKey = key;
        // Auto-clear after 1.5 seconds if no second key pressed
        if (this.pendingKeyTimeout) {
            clearTimeout(this.pendingKeyTimeout);
        }
        this.pendingKeyTimeout = setTimeout(() => {
            this.pendingKey = '';
            this.pendingKeyTimeout = null;
        }, 1500);
    }

    private clearPendingKey() {
        this.pendingKey = '';
        if (this.pendingKeyTimeout) {
            clearTimeout(this.pendingKeyTimeout);
            this.pendingKeyTimeout = null;
        }
    }

    // Action pane methods (d key menu)
    private showActionPane() {
        if (this.actionPaneEl) {
            this.hideActionPane();
        }

        this.actionPaneMode = true;
        this.pushOverlay('actionPane');
        this.actionPaneEl = this.contentEl.createDiv({ cls: 'ranger-action-pane' });

        const title = this.actionPaneEl.createDiv({ cls: 'ranger-action-title' });
        title.textContent = 'Action:';

        const actions = [
            { key: 't', label: 'Move to System Trash' },
            { key: 'd', label: 'Cut (move to clipboard)' },
            { key: 'm', label: 'Clear all marks' },
        ];

        for (const action of actions) {
            const item = this.actionPaneEl.createDiv({ cls: 'ranger-action-item' });
            const keySpan = item.createSpan({ cls: 'ranger-action-key' });
            keySpan.textContent = action.key;
            const labelSpan = item.createSpan({ cls: 'ranger-action-label' });
            labelSpan.textContent = action.label;
        }

        const hint = this.actionPaneEl.createDiv({ cls: 'ranger-action-hint' });
        hint.textContent = 'Press key or SPACE to cancel';
    }

    private hideActionPane() {
        this.actionPaneMode = false;
        this.removeOverlay('actionPane');
        if (this.actionPaneEl) {
            this.actionPaneEl.remove();
            this.actionPaneEl = null;
        }
        this.contentEl.focus();
    }

    private handleActionPaneKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        e.preventDefault();
        e.stopPropagation();

        const key = e.key;
        this.hideActionPane();

        // Space just cancels without action
        if (key === ' ') {
            return;
        }

        switch (key) {
            case 't':
                this.executeSystemTrash();
                break;
            case 'd':
                this.executeCut();
                break;
            case 'm':
                this.showClearMarksConfirmation();
                break;
            default:
                // Unknown key, do nothing
                break;
        }
    }

    // Undo pane methods (u key menu)
    private showUndoPane() {
        if (this.undoPaneEl) {
            this.hideUndoPane();
        }

        this.undoPaneMode = true;
        this.pushOverlay('undoPane');
        this.undoPaneEl = this.contentEl.createDiv({ cls: 'ranger-undo-panel' });

        const title = this.undoPaneEl.createDiv({ cls: 'ranger-undo-title' });
        title.textContent = 'Undo:';

        const actions = [
            { key: 'v', label: 'Undo selection (clear all selected)' },
            { key: 'd', label: 'Undo cut (clear clipboard)' },
        ];

        for (const action of actions) {
            const item = this.undoPaneEl.createDiv({ cls: 'ranger-undo-item' });
            const keySpan = item.createSpan({ cls: 'ranger-undo-key' });
            keySpan.textContent = action.key;
            const labelSpan = item.createSpan({ cls: 'ranger-undo-label' });
            labelSpan.textContent = action.label;
        }

        const hint = this.undoPaneEl.createDiv({ cls: 'ranger-undo-hint' });
        hint.textContent = 'Press key or SPACE to cancel';
    }

    private hideUndoPane() {
        this.undoPaneMode = false;
        this.removeOverlay('undoPane');
        if (this.undoPaneEl) {
            this.undoPaneEl.remove();
            this.undoPaneEl = null;
        }
        this.contentEl.focus();
    }

    private handleUndoPaneKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        e.preventDefault();
        e.stopPropagation();

        const key = e.key;
        this.hideUndoPane();

        // Space just cancels without action
        if (key === ' ') {
            return;
        }

        switch (key) {
            case 'v':
                // Undo selection - clear all selected paths
                if (this.selectedPaths.size > 0) {
                    this.selectedPaths.clear();
                    this.visualMode = false;
                    this.visualAnchor = -1;
                    new Notice('Selection cleared');
                    this.render();
                } else {
                    new Notice('No selection to clear');
                }
                break;
            case 'd':
                // Undo cut - clear clipboard if mode is cut
                if (this.clipboard.mode === 'cut' && this.clipboard.files.length > 0) {
                    this.clipboard = { mode: 'copy', files: [] };
                    new Notice('Cut operation undone');
                    this.render();
                } else {
                    new Notice('No cut operation to undo');
                }
                break;
            default:
                // Unknown key, do nothing
                break;
        }
    }

    // Sort pane methods (o key menu)
    private showSortPane() {
        if (this.sortPaneEl) {
            this.hideSortPane();
        }

        this.sortPaneMode = true;
        this.pushOverlay('sortPane');
        this.sortPaneEl = this.contentEl.createDiv({ cls: 'ranger-sort-panel' });

        const title = this.sortPaneEl.createDiv({ cls: 'ranger-sort-title' });
        title.textContent = 'Sort by:';

        const actions = [
            { key: 'a', label: 'Time added (creation time)', mode: 'added' as const },
            { key: 'c', label: 'Time changed (modification time)', mode: 'changed' as const },
            { key: 'b', label: 'Name (alphabetical)', mode: 'name' as const },
            { key: 's', label: 'Size', mode: 'size' as const },
        ];

        for (const action of actions) {
            const item = this.sortPaneEl.createDiv({ cls: 'ranger-sort-item' });
            const keySpan = item.createSpan({ cls: 'ranger-sort-key' });
            keySpan.textContent = action.key;
            const labelSpan = item.createSpan({ cls: 'ranger-sort-label' });
            labelSpan.textContent = action.label;

            // Highlight current sort mode
            if (this.sortMode === action.mode) {
                item.addClass('ranger-sort-active');
            }
        }

        const hint = this.sortPaneEl.createDiv({ cls: 'ranger-sort-hint' });
        hint.textContent = 'Press key or SPACE to cancel';
    }

    private hideSortPane() {
        this.sortPaneMode = false;
        this.removeOverlay('sortPane');
        if (this.sortPaneEl) {
            this.sortPaneEl.remove();
            this.sortPaneEl = null;
        }
        this.contentEl.focus();
    }

    private handleSortPaneKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        e.preventDefault();
        e.stopPropagation();

        const key = e.key.toLowerCase();
        this.hideSortPane();

        // Space just cancels without action
        if (key === ' ') {
            return;
        }

        switch (key) {
            case 'a':
                this.sortMode = 'added';
                new Notice('Sorting by time added');
                this.loadItems();
                this.render();
                break;
            case 'c':
                this.sortMode = 'changed';
                new Notice('Sorting by time changed');
                this.loadItems();
                this.render();
                break;
            case 'b':
                this.sortMode = 'name';
                new Notice('Sorting by name');
                this.loadItems();
                this.render();
                break;
            case 's':
                this.sortMode = 'size';
                new Notice('Sorting by size');
                this.loadItems();
                this.render();
                break;
            default:
                // Unknown key, do nothing
                break;
        }
    }

    // Help pane methods (? key) - FLOATING CHEAT SHEET VERSION
    private showHelpCheatSheet() {
        // Toggle behavior: if help is already visible, hide it
        if (this.helpPaneMode) {
            this.hideHelpCheatSheet();
            return;
        }

        this.helpPaneMode = true;
        this.pushOverlay('help');

        // Create help overlay (centered, matching other overlays)
        this.helpOverlayEl = this.contentEl.createDiv({ cls: 'ranger-help-overlay' });
        this.helpPaneEl = this.helpOverlayEl.createDiv({ cls: 'ranger-help-cheatsheet' });

        // Header
        const header = this.helpPaneEl.createDiv({ cls: 'ranger-help-cheatsheet-header' });
        header.textContent = 'Keyboard Shortcuts';
        const closeHint = header.createSpan({ cls: 'ranger-help-cheatsheet-close' });
        closeHint.textContent = '?, Space, or ESC to close';

        // Content grid (4 columns for ultra-compact layout)
        const grid = this.helpPaneEl.createDiv({ cls: 'ranger-help-cheatsheet-grid' });

        // Navigation
        this.addCheatSheetSection(grid, 'NAV', [
            ['j/↓', 'Down'],
            ['k/↑', 'Up'],
            ['h/←', 'Parent'],
            ['l/→', 'Folder'],
            ['e/↵', 'Open'],
            ['gg', 'First'],
            ['G', 'Last'],
            ['gh', 'Root'],
        ]);

        // Search
        this.addCheatSheetSection(grid, 'SEARCH', [
            ['/', 'Fuzzy'],
            ['f', 'Filter'],
            ['zh', 'Hidden'],
        ]);

        // Selection
        this.addCheatSheetSection(grid, 'SELECT', [
            ['SPC', 'Toggle'],
            ['v', 'All'],
            ['ESC', 'Clear'],
        ]);

        // Clipboard
        this.addCheatSheetSection(grid, 'CLIP', [
            ['yy', 'Copy'],
            ['dd', 'Cut'],
            ['pp', 'Paste'],
        ]);

        // File Ops
        this.addCheatSheetSection(grid, 'FILE OPS', [
            ['d', 'Menu'],
            ['dt', 'Trash'],
            ['F2', 'Rename'],
            [':touch', 'New'],
            [':mkdir', 'Dir'],
        ]);

        // Marks
        this.addCheatSheetSection(grid, 'MARKS', [
            ['m*', 'Set'],
            ["'*", 'Jump'],
            ["''", 'Prev'],
            ['dm', 'Clear'],
        ]);

        // Sort
        this.addCheatSheetSection(grid, 'SORT', [
            ['o', 'Menu'],
            ['ob', 'Name'],
            ['oa', 'Added'],
            ['oc', 'Mod'],
            ['os', 'Size'],
        ]);

        // Undo
        this.addCheatSheetSection(grid, 'UNDO', [
            ['u', 'Menu'],
            ['uv', 'Select'],
            ['ud', 'Cut'],
        ]);

        // General
        this.addCheatSheetSection(grid, 'GENERAL', [
            [':', 'Cmd'],
            ['?', 'Help'],
            ['q', 'Quit'],
            ['SPC', 'Close'],
            ['ESC', 'Close'],
        ]);

        // Fuzzy mode shortcuts
        this.addCheatSheetSection(grid, 'FUZZY', [
            ['↓/^j', 'Down'],
            ['↑/^k', 'Up'],
            ['↵', 'Open'],
            ['ESC', 'Exit'],
        ]);
    }

    // Helper method to add a compact cheat sheet section
    private addCheatSheetSection(grid: HTMLElement, title: string, items: [string, string][]) {
        const section = grid.createDiv({ cls: 'ranger-help-section' });

        // Section title
        const titleEl = section.createDiv({ cls: 'ranger-help-section-title' });
        titleEl.textContent = title;

        // Items list
        for (const [key, desc] of items) {
            const item = section.createDiv({ cls: 'ranger-help-item' });
            const keySpan = item.createSpan({ cls: 'ranger-help-key' });
            keySpan.textContent = key;
            const descSpan = item.createSpan({ cls: 'ranger-help-desc' });
            descSpan.textContent = desc;
        }
    }

    private hideHelpCheatSheet() {
        this.helpPaneMode = false;
        this.removeOverlay('help');
        if (this.helpOverlayEl) {
            this.helpOverlayEl.remove();
            this.helpOverlayEl = null;
        }
        if (this.helpPaneEl) {
            this.helpPaneEl = null;
        }
        this.contentEl.focus();
    }

    // Convenience aliases
    private showHelpPane() {
        this.showHelpCheatSheet();
    }

    private hideHelpPane() {
        this.hideHelpCheatSheet();
    }

    private handleHelpPaneKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        e.preventDefault();
        e.stopPropagation();

        const key = e.key;

        // Close on 'q', '?', or Space
        if (key === 'q' || key === '?' || key === ' ') {
            this.hideHelpPane();
        }
    }

    // Clipboard and selection methods
    private getFilesForOperation(): TAbstractFile[] {
        // If there are selected files, use them
        if (this.selectedPaths.size > 0) {
            const files: TAbstractFile[] = [];
            for (const path of this.selectedPaths) {
                const file = this.app.vault.getAbstractFileByPath(path);
                if (file) {
                    files.push(file);
                }
            }
            return files;
        }

        // Otherwise, use the currently highlighted file
        const items = this.getDisplayItems();
        if (this.selectedIndex >= 0 && this.selectedIndex < items.length) {
            return [items[this.selectedIndex]];
        }

        return [];
    }

    private executeCopy() {
        const files = this.getFilesForOperation();
        if (files.length === 0) {
            new Notice('No files to copy');
            return;
        }

        this.clipboard = {
            mode: 'copy',
            files: files.map(f => f.path)
        };
        this.selectedPaths.clear();
        this.visualMode = false;
        this.visualAnchor = -1;

        new Notice(`Copied ${files.length} item(s) to clipboard`);
        this.render();
    }

    private executeCut() {
        const files = this.getFilesForOperation();
        if (files.length === 0) {
            new Notice('No files to cut');
            return;
        }

        this.clipboard = {
            mode: 'cut',
            files: files.map(f => f.path)
        };
        this.selectedPaths.clear();
        this.visualMode = false;
        this.visualAnchor = -1;

        new Notice(`Cut ${files.length} item(s) to clipboard`);
        this.render();
    }

    private async executePaste() {
        if (!this.clipboard || this.clipboard.files.length === 0) {
            new Notice('Clipboard is empty');
            return;
        }

        const targetFolder = this.currentPath === '/' ? '' : this.currentPath;
        let successCount = 0;
        let errorCount = 0;

        for (const sourcePath of this.clipboard.files) {
            const sourceFile = this.app.vault.getAbstractFileByPath(sourcePath);
            if (!sourceFile) {
                errorCount++;
                continue;
            }

            const fileName = sourceFile.name;
            let newPath = targetFolder ? `${targetFolder}/${fileName}` : fileName;

            // Check for conflicts and generate unique name
            let counter = 1;
            while (this.app.vault.getAbstractFileByPath(newPath)) {
                const ext = fileName.includes('.') ? '.' + fileName.split('.').pop() : '';
                const baseName = ext ? fileName.slice(0, -ext.length) : fileName;
                newPath = targetFolder
                    ? `${targetFolder}/${baseName}_${counter}${ext}`
                    : `${baseName}_${counter}${ext}`;
                counter++;
            }

            try {
                if (this.clipboard.mode === 'copy') {
                    if (sourceFile instanceof TFile) {
                        const content = await this.app.vault.read(sourceFile);
                        await this.app.vault.create(newPath, content);
                    } else if (sourceFile instanceof TFolder) {
                        await this.copyFolderRecursive(sourceFile, newPath);
                    }
                } else {
                    // Move (cut)
                    await this.app.vault.rename(sourceFile, newPath);
                }
                successCount++;
            } catch (err) {
                console.error('Paste error:', err);
                errorCount++;
            }
        }

        // Clear clipboard after cut
        if (this.clipboard.mode === 'cut') {
            this.clipboard = { mode: 'copy', files: [] };
        }

        if (successCount > 0) {
            new Notice(`Pasted ${successCount} item(s)${errorCount > 0 ? `, ${errorCount} failed` : ''}`);
        } else {
            new Notice('Paste failed');
        }

        this.loadItems();
        this.render();
    }

    private async copyFolderRecursive(folder: TFolder, newPath: string) {
        await this.app.vault.createFolder(newPath);

        for (const child of folder.children) {
            const childNewPath = `${newPath}/${child.name}`;
            if (child instanceof TFile) {
                const content = await this.app.vault.read(child);
                await this.app.vault.create(childNewPath, content);
            } else if (child instanceof TFolder) {
                await this.copyFolderRecursive(child, childNewPath);
            }
        }
    }

    private toggleSelection() {
        const items = this.getDisplayItems();
        if (this.selectedIndex < 0 || this.selectedIndex >= items.length) return;

        const item = items[this.selectedIndex];
        if (this.selectedPaths.has(item.path)) {
            this.selectedPaths.delete(item.path);
        } else {
            this.selectedPaths.add(item.path);
        }

        // Move down after toggling
        this.moveSelection(1);
    }

    private selectAllFiles() {
        const items = this.getDisplayItems();
        if (items.length === 0) {
            new Notice('No files to select');
            return;
        }

        // Add all files in current directory to selectedPaths
        this.selectedPaths.clear();
        for (const item of items) {
            this.selectedPaths.add(item.path);
        }

        new Notice(`Selected ${items.length} item(s)`);
        this.render();
    }

    private updateVisualSelection() {
        if (!this.visualMode || this.visualAnchor < 0) return;

        const items = this.getDisplayItems();
        const start = Math.min(this.visualAnchor, this.selectedIndex);
        const end = Math.max(this.visualAnchor, this.selectedIndex);

        // Clear and re-select range
        this.selectedPaths.clear();
        for (let i = start; i <= end; i++) {
            if (i >= 0 && i < items.length) {
                this.selectedPaths.add(items[i].path);
            }
        }
    }

    // System trash methods
    private async executeSystemTrash() {
        const files = this.getFilesForOperation();
        if (files.length === 0) {
            new Notice('No files to trash');
            return;
        }

        const fs = require('fs');
        const path = require('path');

        const trashPath = path.join(process.env.HOME || '', '.local/share/Trash');
        const trashFilesPath = path.join(trashPath, 'files');
        const trashInfoPath = path.join(trashPath, 'info');

        // Ensure trash directories exist
        try {
            if (!fs.existsSync(trashFilesPath)) {
                fs.mkdirSync(trashFilesPath, { recursive: true });
            }
            if (!fs.existsSync(trashInfoPath)) {
                fs.mkdirSync(trashInfoPath, { recursive: true });
            }
        } catch (err) {
            new Notice('Failed to create trash directories');
            console.error('Trash directory error:', err);
            return;
        }

        const basePath = (this.app.vault.adapter as any).basePath;
        let successCount = 0;
        let errorCount = 0;

        for (const file of files) {
            const absolutePath = path.join(basePath, file.path);
            const fileName = file.name;

            // Generate unique trash filename
            let trashFileName = fileName;
            let counter = 1;
            while (fs.existsSync(path.join(trashFilesPath, trashFileName))) {
                const ext = fileName.includes('.') ? '.' + fileName.split('.').pop() : '';
                const base = ext ? fileName.slice(0, -ext.length) : fileName;
                trashFileName = `${base}.${counter}${ext}`;
                counter++;
            }

            const trashFileDest = path.join(trashFilesPath, trashFileName);
            const trashInfoDest = path.join(trashInfoPath, `${trashFileName}.trashinfo`);

            // Create .trashinfo file
            const deletionDate = new Date().toISOString().replace(/\.\d{3}Z$/, '');
            const trashInfoContent = `[Trash Info]\nPath=${absolutePath}\nDeletionDate=${deletionDate}\n`;

            try {
                // Write .trashinfo first
                fs.writeFileSync(trashInfoDest, trashInfoContent);
                // Move file to trash
                fs.renameSync(absolutePath, trashFileDest);
                successCount++;
            } catch (err) {
                console.error('Trash error:', err);
                errorCount++;
                // Clean up .trashinfo if move failed
                try {
                    fs.unlinkSync(trashInfoDest);
                } catch { }
            }
        }

        // Clear selection after operation
        this.selectedPaths.clear();
        this.visualMode = false;
        this.visualAnchor = -1;

        if (successCount > 0) {
            new Notice(`Moved ${successCount} item(s) to trash${errorCount > 0 ? `, ${errorCount} failed` : ''}`);
        } else {
            new Notice('Failed to move files to trash');
        }

        this.loadItems();
        this.render();
    }

    private handleFilterKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        if (e.key === 'Enter') {
            e.preventDefault();
            this.exitFilterMode();
            return;
        }
        // Let the input handle other keys
    }

    private handleFuzzyKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        if (e.key === 'Enter') {
            e.preventDefault();
            this.openFuzzySelection();
            return;
        }

        if (e.key === 'ArrowDown' || (e.ctrlKey && (e.key === 'n' || e.key === 'j'))) {
            e.preventDefault();
            this.moveFuzzySelection(1);
            return;
        }

        if (e.key === 'ArrowUp' || (e.ctrlKey && (e.key === 'p' || e.key === 'k'))) {
            e.preventDefault();
            this.moveFuzzySelection(-1);
            return;
        }
    }

    private handleMarksKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        // Space exits marks mode without action
        if (e.key === ' ') {
            e.preventDefault();
            this.exitMarksMode();
            return;
        }

        if (e.key === "'") {
            e.preventDefault();
            if (this.marksMode === 'jump') {
                // Jump to previous directory
                this.jumpToPreviousDirectory();
            }
            return;
        }

        const key = e.key.toLowerCase();
        if (/^[a-z]$/.test(key)) {
            e.preventDefault();
            if (this.marksMode === 'set') {
                this.setMark(key);
            } else if (this.marksMode === 'jump') {
                this.jumpToMark(key);
            }
        }
    }

    private handleDeleteConfirmKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        if (e.key === 'n' || e.key === 'N') {
            e.preventDefault();
            e.stopPropagation();
            this.hideDeleteConfirmation();
        } else if (e.key === 'y' || e.key === 'Y' || e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            this.executeDelete();
        }
    }

    private handleClearMarksConfirmKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        if (e.key === 'n' || e.key === 'N') {
            e.preventDefault();
            e.stopPropagation();
            this.hideClearMarksConfirmation();
        } else if (e.key === 'y' || e.key === 'Y' || e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            this.executeClearMarks();
        }
    }

    // Navigation methods
    private navigateTo(path: string) {
        if (this.currentPath !== path) {
            this.previousPath = this.currentPath;
        }
        this.currentPath = path;
        this.selectedIndex = 0;
        this.filterText = '';
        this.loadItems();
        this.render();
    }

    private loadItems() {
        const folder = this.getFolderByPath(this.currentPath);
        if (!folder && this.currentPath !== '/') {
            this.navigateTo('/');
            return;
        }

        let children: TAbstractFile[];
        if (this.currentPath === '/') {
            children = this.app.vault.getRoot().children;
        } else {
            const folderObj = this.app.vault.getAbstractFileByPath(this.currentPath.slice(1));
            if (folderObj instanceof TFolder) {
                children = folderObj.children;
            } else {
                children = [];
            }
        }

        // Filter and sort items
        this.items = children
            .filter((file) => this.shouldShowFile(file))
            .map((file) => this.createFileItem(file))
            .sort((a, b) => {
                // Folders always come first
                if (a.isFolder && !b.isFolder) return -1;
                if (!a.isFolder && b.isFolder) return 1;

                // For folders, always sort alphabetically
                if (a.isFolder && b.isFolder) {
                    return a.name.localeCompare(b.name);
                }

                // For files, sort based on sortMode
                const fileA = a.file as TFile;
                const fileB = b.file as TFile;

                switch (this.sortMode) {
                    case 'added':
                        // Sort by creation time (newest first)
                        return fileB.stat.ctime - fileA.stat.ctime;
                    case 'changed':
                        // Sort by modification time (newest first)
                        return fileB.stat.mtime - fileA.stat.mtime;
                    case 'size':
                        // Sort by size (largest first)
                        return fileB.stat.size - fileA.stat.size;
                    case 'name':
                    default:
                        // Sort alphabetically
                        return a.name.localeCompare(b.name);
                }
            });

        // Apply filter if active
        if (this.filterText) {
            const lowerFilter = this.filterText.toLowerCase();
            this.items = this.items.filter((item) =>
                item.name.toLowerCase().includes(lowerFilter)
            );
        }

        // Ensure selectedIndex is valid
        if (this.selectedIndex >= this.items.length) {
            this.selectedIndex = Math.max(0, this.items.length - 1);
        }
    }

    private shouldShowFile(file: TAbstractFile): boolean {
        if (file instanceof TFolder) return true;
        if (this.showAllFiles) return true;

        const ext = this.getExtension(file.name);
        return ALLOWED_EXTENSIONS.includes(ext);
    }

    private createFileItem(file: TAbstractFile): FileItem {
        const isFolder = file instanceof TFolder;
        let itemCount: number | undefined;

        if (isFolder) {
            const folder = file as TFolder;
            itemCount = folder.children.filter((f) => this.shouldShowFile(f)).length;
        }

        return {
            file,
            name: file.name,
            path: file.path,
            isFolder,
            itemCount,
        };
    }

    private getExtension(filename: string): string {
        const lastDot = filename.lastIndexOf('.');
        if (lastDot === -1) return '';
        return filename.slice(lastDot).toLowerCase();
    }

    private getFolderByPath(path: string): TFolder | null {
        if (path === '/') {
            return this.app.vault.getRoot();
        }
        const abstractFile = this.app.vault.getAbstractFileByPath(path.slice(1));
        if (abstractFile instanceof TFolder) {
            return abstractFile;
        }
        return null;
    }

    private getParentPath(): string {
        if (this.currentPath === '/') return '/';
        const parts = this.currentPath.split('/').filter(Boolean);
        if (parts.length <= 1) return '/';
        parts.pop();
        return '/' + parts.join('/');
    }

    private getDisplayItems(): TAbstractFile[] {
        return this.items.map(item => {
            const file = this.app.vault.getAbstractFileByPath(item.path);
            return file;
        }).filter((f): f is TAbstractFile => f !== null);
    }

    private moveSelection(delta: number) {
        const newIndex = this.selectedIndex + delta;
        if (newIndex >= 0 && newIndex < this.items.length) {
            this.selectedIndex = newIndex;

            // Update visual selection if in visual mode
            if (this.visualMode) {
                this.updateVisualSelection();
            }

            this.render();
        }
    }

    private goToFirst() {
        this.selectedIndex = 0;
        this.render();
    }

    private goToLast() {
        this.selectedIndex = Math.max(0, this.items.length - 1);
        this.render();
    }

    private goToParent() {
        const parentPath = this.getParentPath();
        if (parentPath !== this.currentPath) {
            // Find the current folder in parent to select it
            const currentFolderName = this.currentPath.split('/').filter(Boolean).pop();
            this.navigateTo(parentPath);

            // Select the folder we came from
            if (currentFolderName) {
                const idx = this.items.findIndex((item) => item.name === currentFolderName);
                if (idx !== -1) {
                    this.selectedIndex = idx;
                    this.render();
                }
            }
        }
    }

    private goToRoot() {
        this.navigateTo('/');
    }

    private enterOrOpen() {
        const selectedItem = this.items[this.selectedIndex];
        if (!selectedItem) return;

        if (selectedItem.isFolder) {
            const newPath =
                this.currentPath === '/'
                    ? '/' + selectedItem.name
                    : this.currentPath + '/' + selectedItem.name;
            this.navigateTo(newPath);
        } else {
            this.openFile(selectedItem.file as TFile);
        }
    }

    private enterFolderOnly() {
        const selectedItem = this.items[this.selectedIndex];
        if (!selectedItem) return;

        // Only navigate into folders, do nothing for files
        if (selectedItem.isFolder) {
            const newPath =
                this.currentPath === '/'
                    ? '/' + selectedItem.name
                    : this.currentPath + '/' + selectedItem.name;
            this.navigateTo(newPath);
        }
    }

    private openFile(file: TFile) {
        this.close();
        this.app.workspace.openLinkText(file.path, '', false);
    }

    // Rendering methods
    private render() {
        this.renderBreadcrumb();
        this.renderParentColumn();
        this.renderCurrentColumn();
        this.renderPreview();
        this.renderStatusBar();
    }

    private renderBreadcrumb() {
        if (!this.breadcrumbEl) return;
        this.breadcrumbEl.empty();

        const parts = this.currentPath.split('/').filter(Boolean);

        const rootSpan = this.breadcrumbEl.createSpan({ text: '/' });
        rootSpan.style.cursor = 'pointer';
        rootSpan.addEventListener('click', () => this.navigateTo('/'));

        parts.forEach((part, index) => {
            this.breadcrumbEl!.createSpan({
                cls: 'ranger-breadcrumb-separator',
                text: ' > ',
            });
            const pathSpan = this.breadcrumbEl!.createSpan({ text: part });
            pathSpan.style.cursor = 'pointer';
            const pathToHere = '/' + parts.slice(0, index + 1).join('/');
            pathSpan.addEventListener('click', () => this.navigateTo(pathToHere));
        });
    }

    private renderParentColumn() {
        if (!this.parentColumnEl) return;
        this.parentColumnEl.empty();

        // Special case: when at root, show vault root indicator
        if (this.currentPath === '/') {
            const itemEl = this.parentColumnEl.createDiv({
                cls: 'ranger-item current-dir',
            });
            itemEl.createSpan({ cls: 'ranger-item-icon', text: '📁' });
            itemEl.createSpan({ cls: 'ranger-item-name', text: this.app.vault.getName() });
            // Clicking does nothing since we're already at root
            return;
        }

        const parentPath = this.getParentPath();
        const parentFolder = this.getFolderByPath(parentPath);
        if (!parentFolder) return;

        let parentItems: TAbstractFile[];
        if (parentPath === '/') {
            parentItems = this.app.vault.getRoot().children;
        } else {
            parentItems = parentFolder.children;
        }

        const currentFolderName = this.currentPath.split('/').filter(Boolean).pop() || '';

        parentItems
            .filter((f) => f instanceof TFolder)
            .sort((a, b) => a.name.localeCompare(b.name))
            .forEach((file) => {
                const itemEl = this.parentColumnEl!.createDiv({
                    cls: 'ranger-item',
                });

                if (file.name === currentFolderName) {
                    itemEl.addClass('current-dir');
                }

                itemEl.createSpan({ cls: 'ranger-item-icon', text: '📁' });
                itemEl.createSpan({ cls: 'ranger-item-name', text: file.name });

                itemEl.addEventListener('click', () => {
                    const newPath =
                        parentPath === '/'
                            ? '/' + file.name
                            : parentPath + '/' + file.name;
                    this.navigateTo(newPath);
                });
            });
    }

    private renderCurrentColumn() {
        if (!this.currentColumnEl) return;
        this.currentColumnEl.empty();

        this.items.forEach((item, index) => {
            const itemEl = this.currentColumnEl!.createDiv({
                cls: 'ranger-item',
            });

            if (index === this.selectedIndex) {
                itemEl.addClass('selected');
            }

            // Check if item is selected (multi-select)
            if (this.selectedPaths.has(item.path)) {
                itemEl.addClass('ranger-selected');
            }

            // Check if item is in clipboard for cut (dim it)
            if (this.clipboard.mode === 'cut' && this.clipboard.files.includes(item.path)) {
                itemEl.addClass('ranger-cut');
            }

            const icon = item.isFolder ? '📁' : this.getFileIcon(item.name);
            itemEl.createSpan({ cls: 'ranger-item-icon', text: icon });

            const nameEl = itemEl.createSpan({ cls: 'ranger-item-name' });
            nameEl.textContent = item.name;

            if (item.isFolder && item.itemCount !== undefined) {
                itemEl.createSpan({
                    cls: 'ranger-item-count',
                    text: `(${item.itemCount})`,
                });
            }

            itemEl.addEventListener('click', () => {
                this.selectedIndex = index;
                this.render();
            });

            itemEl.addEventListener('dblclick', () => {
                this.selectedIndex = index;
                this.enterOrOpen();
            });
        });

        // Scroll selected into view
        const selectedEl = this.currentColumnEl.querySelector('.selected');
        if (selectedEl) {
            selectedEl.scrollIntoView({ block: 'nearest' });
        }
    }

    private getFileIcon(filename: string): string {
        const ext = this.getExtension(filename);
        switch (ext) {
            case '.md':
                return '📝';
            case '.png':
            case '.jpg':
            case '.jpeg':
            case '.gif':
            case '.svg':
                return '🖼️';
            case '.pdf':
                return '📄';
            case '.mp3':
            case '.wav':
            case '.ogg':
                return '🎵';
            case '.mp4':
            case '.webm':
                return '🎬';
            case '.js':
            case '.ts':
                return '📜';
            case '.json':
                return '⚙️';
            case '.css':
                return '🎨';
            default:
                return '📃';
        }
    }

    private async renderPreview() {
        if (!this.previewColumnEl) return;

        // Skip rendering preview if help sidebar is visible
        if (this.helpPaneMode) return;

        const selectedItem = this.items[this.selectedIndex];
        if (!selectedItem) {
            this.previewColumnEl.empty();
            this.previewColumnEl.createDiv({
                cls: 'ranger-preview-empty',
                text: 'No items',
            });
            return;
        }

        const renderId = ++this.currentRendererId;

        if (selectedItem.isFolder) {
            this.renderFolderPreview(selectedItem.file as TFolder);
        } else {
            await this.renderFilePreview(selectedItem.file as TFile, renderId);
        }
    }

    private renderFolderPreview(folder: TFolder) {
        if (!this.previewColumnEl) return;
        this.previewColumnEl.empty();

        const previewDiv = this.previewColumnEl.createDiv({
            cls: 'ranger-preview-folder',
        });

        const children = folder.children
            .filter((f) => this.shouldShowFile(f))
            .sort((a, b) => {
                if (a instanceof TFolder && !(b instanceof TFolder)) return -1;
                if (!(a instanceof TFolder) && b instanceof TFolder) return 1;
                return a.name.localeCompare(b.name);
            });

        if (children.length === 0) {
            previewDiv.createDiv({
                cls: 'ranger-preview-empty',
                text: 'Empty folder',
            });
            return;
        }

        children.forEach((file) => {
            const itemEl = previewDiv.createDiv({
                cls: 'ranger-preview-folder-item',
            });
            const icon = file instanceof TFolder ? '📁' : this.getFileIcon(file.name);
            itemEl.createSpan({ cls: 'ranger-preview-folder-icon', text: icon });
            itemEl.createSpan({ text: file.name });
        });
    }

    private async renderFilePreview(file: TFile, renderId: number) {
        if (!this.previewColumnEl) return;
        this.previewColumnEl.empty();

        const ext = this.getExtension(file.name);

        // Check file size
        if (file.stat.size > MAX_FILE_SIZE) {
            this.previewColumnEl.createDiv({
                cls: 'ranger-preview-error',
                text: 'File too large to preview',
            });
            return;
        }

        // Handle images
        if (['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'].includes(ext)) {
            const resourcePath = this.app.vault.getResourcePath(file);
            const img = this.previewColumnEl.createEl('img', {
                cls: 'ranger-preview-image',
            });
            img.src = resourcePath;
            return;
        }

        // Handle PDF
        if (ext === '.pdf') {
            this.previewColumnEl.createDiv({
                cls: 'ranger-preview-empty',
                text: 'PDF preview not available',
            });
            return;
        }

        try {
            const content = await this.app.vault.cachedRead(file);

            // Check if still the current render
            if (renderId !== this.currentRendererId) return;

            // Handle markdown
            if (ext === '.md') {
                const previewDiv = this.previewColumnEl.createDiv({
                    cls: 'ranger-preview-markdown',
                });
                await MarkdownRenderer.renderMarkdown(
                    content,
                    previewDiv,
                    file.path,
                    this.renderComponent
                );
            } else {
                // Plain text preview
                this.previewColumnEl.createDiv({
                    cls: 'ranger-preview-text',
                    text: content,
                });
            }
        } catch (error) {
            if (renderId === this.currentRendererId) {
                this.previewColumnEl.createDiv({
                    cls: 'ranger-preview-error',
                    text: 'Unable to preview file',
                });
            }
        }
    }

    private renderStatusBar() {
        if (!this.statusBarEl) return;
        this.statusBarEl.empty();

        const leftEl = this.statusBarEl.createDiv({ cls: 'ranger-status-left' });
        const rightEl = this.statusBarEl.createDiv({ cls: 'ranger-status-right' });

        // Item count
        leftEl.createSpan({
            text: `${this.items.length} items`,
        });

        // Current position
        if (this.items.length > 0) {
            leftEl.createSpan({
                text: `${this.selectedIndex + 1}/${this.items.length}`,
            });
        }

        // Selection count
        if (this.selectedPaths.size > 0) {
            leftEl.createSpan({
                cls: 'ranger-selection-count',
                text: `[${this.selectedPaths.size} selected]`,
            });
        }

        // Visual mode indicator
        if (this.visualMode) {
            leftEl.createSpan({
                cls: 'ranger-visual-indicator',
                text: 'VISUAL',
            });
        }

        // Clipboard indicator
        if (this.clipboard.files.length > 0) {
            const clipboardText = this.clipboard.mode === 'cut'
                ? `Cut: ${this.clipboard.files.length}`
                : `Copied: ${this.clipboard.files.length}`;
            rightEl.createSpan({
                cls: 'ranger-clipboard-indicator',
                text: clipboardText,
            });
        }

        // Sort mode indicator
        const sortModeLabels: Record<typeof this.sortMode, string> = {
            'name': 'Name',
            'added': 'Added',
            'changed': 'Changed',
            'size': 'Size',
        };
        rightEl.createSpan({
            cls: 'ranger-sort-indicator',
            text: `Sort: ${sortModeLabels[this.sortMode]}`,
        });

        // File visibility indicator
        if (!this.showAllFiles) {
            rightEl.createSpan({
                cls: 'ranger-visibility-indicator',
                text: 'Filtered (.md, .png, .jpg, .pdf)',
            });
        } else {
            rightEl.createSpan({
                text: 'All files',
            });
        }
    }

    // Filter mode
    private filterInputHandler = () => {
        this.filterText = this.filterInputEl!.value;
        this.loadItems();
        this.render();
    };

    private enterFilterMode() {
        this.filterMode = true;
        this.pushOverlay('filter');
        if (this.filterBarEl) {
            this.filterBarEl.style.display = 'flex';
        }
        if (this.filterInputEl) {
            this.filterInputEl.value = this.filterText;
            this.filterInputEl.focus();
            this.filterInputEl.removeEventListener('input', this.filterInputHandler);
            this.filterInputEl.addEventListener('input', this.filterInputHandler);
        }
    }

    private exitFilterMode() {
        this.filterMode = false;
        this.removeOverlay('filter');
        if (this.filterBarEl) {
            this.filterBarEl.style.display = 'none';
        }
        this.contentEl.focus();
    }

    // File visibility toggle
    private toggleFileVisibility() {
        this.showAllFiles = !this.showAllFiles;
        this.loadItems();
        this.render();
        new Notice(this.showAllFiles ? 'Showing all files' : 'Showing common files only');
    }

    // Fuzzy finder
    private getAllFolders(): TFolder[] {
        const folders: TFolder[] = [];
        const collectFolders = (folder: TFolder) => {
            folder.children.forEach((child) => {
                if (child instanceof TFolder) {
                    folders.push(child);
                    collectFolders(child);
                }
            });
        };
        collectFolders(this.app.vault.getRoot());
        return folders;
    }

    private buildFileCache() {
        this.allFiles = [];
        const files = this.app.vault.getFiles();
        files.forEach((file) => {
            this.allFiles.push({
                file,
                name: file.name,
                path: file.path,
                nameLower: file.name.toLowerCase(),
                pathLower: file.path.toLowerCase(),
                score: 0,
                isFolder: false,
            });
        });

        const folders = this.getAllFolders();
        folders.forEach((folder) => {
            this.allFiles.push({
                file: folder,
                name: folder.name,
                path: folder.path,
                nameLower: folder.name.toLowerCase(),
                pathLower: folder.path.toLowerCase(),
                score: 0,
                isFolder: true,
            });
        });
    }

    private enterFuzzyMode() {
        this.fuzzyMode = true;
        this.pushOverlay('fuzzy');
        this.fuzzyResults = [...this.allFiles].slice(0, 50);
        this.fuzzySelectedIndex = 0;

        // Create fuzzy overlay
        this.fuzzyOverlayEl = this.contentEl.createDiv({ cls: 'ranger-fuzzy-overlay' });
        const container = this.fuzzyOverlayEl.createDiv({ cls: 'ranger-fuzzy-container' });

        // Input
        const inputContainer = container.createDiv({ cls: 'ranger-fuzzy-input-container' });
        this.fuzzyInputEl = inputContainer.createEl('input', {
            cls: 'ranger-fuzzy-input',
            type: 'text',
            placeholder: 'Search files and folders...',
        });

        // Results
        this.fuzzyResultsEl = container.createDiv({ cls: 'ranger-fuzzy-results' });

        this.fuzzyInputEl.focus();
        this.fuzzyInputEl.addEventListener('input', () => this.onFuzzyInput());

        this.renderFuzzyResults();
    }

    private exitFuzzyMode() {
        this.fuzzyMode = false;
        this.removeOverlay('fuzzy');
        if (this.fuzzyOverlayEl) {
            this.fuzzyOverlayEl.remove();
            this.fuzzyOverlayEl = null;
        }
        this.contentEl.focus();
    }

    private onFuzzyInput() {
        if (this.fuzzyDebounceTimer) {
            clearTimeout(this.fuzzyDebounceTimer);
        }

        this.fuzzyDebounceTimer = setTimeout(() => {
            this.performFuzzySearch();
        }, FUZZY_DEBOUNCE_MS);
    }

    private performFuzzySearch() {
        const query = this.fuzzyInputEl?.value.toLowerCase() || '';

        if (!query) {
            this.fuzzyResults = [...this.allFiles].slice(0, 50);
        } else {
            // Simple fuzzy matching
            this.fuzzyResults = this.allFiles
                .map((item) => {
                    let score = 0;

                    // Exact match in name
                    if (item.nameLower.includes(query)) {
                        score += 100;
                        if (item.nameLower.startsWith(query)) {
                            score += 50;
                        }
                    }

                    // Match in path
                    if (item.pathLower.includes(query)) {
                        score += 50;
                    }

                    // Fuzzy character matching
                    let queryIdx = 0;
                    for (let i = 0; i < item.nameLower.length && queryIdx < query.length; i++) {
                        if (item.nameLower[i] === query[queryIdx]) {
                            queryIdx++;
                            score += 1;
                        }
                    }
                    if (queryIdx === query.length) {
                        score += 30;
                    }

                    return { ...item, score };
                })
                .filter((item) => item.score > 0)
                .sort((a, b) => {
                    // Subtle folder preference: 10% score boost
                    // Ensures highly relevant files still rank above poor folder matches
                    const scoreA = a.isFolder ? a.score * 1.10 : a.score;
                    const scoreB = b.isFolder ? b.score * 1.10 : b.score;
                    return scoreB - scoreA;
                })
                .slice(0, 50);
        }

        this.fuzzySelectedIndex = 0;
        this.renderFuzzyResults();
    }

    private renderFuzzyResults() {
        if (!this.fuzzyResultsEl) return;
        this.fuzzyResultsEl.empty();

        if (this.fuzzyResults.length === 0) {
            this.fuzzyResultsEl.createDiv({
                cls: 'ranger-fuzzy-empty',
                text: 'No matching files or folders',
            });
            return;
        }

        const query = this.fuzzyInputEl?.value.toLowerCase() || '';

        this.fuzzyResults.forEach((item, index) => {
            const itemEl = this.fuzzyResultsEl!.createDiv({
                cls: 'ranger-fuzzy-item',
            });

            if (item.isFolder) {
                itemEl.addClass('ranger-fuzzy-folder');
            }

            if (index === this.fuzzySelectedIndex) {
                itemEl.addClass('selected');
            }

            // Icon and name container
            const nameEl = itemEl.createDiv({ cls: 'ranger-fuzzy-item-name' });

            // Add icon
            const icon = item.isFolder ? '📁' : this.getFileIcon(item.name);
            const iconSpan = nameEl.createSpan({ cls: 'ranger-fuzzy-item-icon', text: icon + ' ' });

            // Highlight matching parts in name
            const nameSpan = nameEl.createSpan();
            if (query) {
                this.highlightMatches(nameSpan, item.name, query);
            } else {
                nameSpan.textContent = item.name;
            }

            // Add folder badge
            if (item.isFolder) {
                nameEl.createSpan({ cls: 'ranger-fuzzy-item-badge', text: ' [folder]' });
            }

            // Path (directory only)
            const pathParts = item.path.split('/');
            pathParts.pop();
            const dirPath = pathParts.join('/') || '/';
            itemEl.createDiv({
                cls: 'ranger-fuzzy-item-path',
                text: dirPath,
            });

            itemEl.addEventListener('click', () => {
                this.fuzzySelectedIndex = index;
                this.openFuzzySelection();
            });

            itemEl.addEventListener('mouseover', () => {
                this.fuzzySelectedIndex = index;
                this.renderFuzzyResults();
            });
        });

        // Scroll selected into view
        const selectedEl = this.fuzzyResultsEl.querySelector('.selected');
        if (selectedEl) {
            selectedEl.scrollIntoView({ block: 'nearest' });
        }
    }

    private highlightMatches(el: HTMLElement, text: string, query: string) {
        const lowerText = text.toLowerCase();
        const idx = lowerText.indexOf(query);

        if (idx !== -1) {
            el.appendText(text.slice(0, idx));
            el.createSpan({
                cls: 'ranger-fuzzy-match',
                text: text.slice(idx, idx + query.length),
            });
            el.appendText(text.slice(idx + query.length));
        } else {
            el.textContent = text;
        }
    }

    private moveFuzzySelection(delta: number) {
        const newIndex = this.fuzzySelectedIndex + delta;
        if (newIndex >= 0 && newIndex < this.fuzzyResults.length) {
            this.fuzzySelectedIndex = newIndex;
            this.renderFuzzyResults();
        }
    }

    private openFuzzySelection() {
        const selected = this.fuzzyResults[this.fuzzySelectedIndex];
        if (selected) {
            this.exitFuzzyMode();
            if (selected.isFolder) {
                this.navigateTo('/' + selected.path);
            } else {
                this.openFile(selected.file as TFile);
            }
        }
    }

    // Marks
    private loadMarks() {
        try {
            const stored = localStorage.getItem(MARKS_STORAGE_KEY);
            if (stored) {
                this.marks = JSON.parse(stored);
            }
        } catch (e) {
            this.marks = {};
        }
    }

    private saveMarks() {
        localStorage.setItem(MARKS_STORAGE_KEY, JSON.stringify(this.marks));
    }

    private enterSetMarkMode() {
        this.marksMode = 'set';
        this.pushOverlay('marks');
        this.showMarksPanel('Set mark (press a-z):');
    }

    private enterJumpMarkMode() {
        this.marksMode = 'jump';
        this.pushOverlay('marks');
        this.showMarksPanel("Jump to mark (press a-z or ' for previous):");
    }

    private showMarksPanel(header: string) {
        if (!this.marksPanelEl) return;
        this.marksPanelEl.empty();
        this.marksPanelEl.style.display = 'block';

        this.marksPanelEl.createDiv({
            cls: 'ranger-marks-header',
            text: header,
        });

        const listEl = this.marksPanelEl.createDiv({ cls: 'ranger-marks-list' });

        // Show previous mark
        const prevEl = listEl.createDiv({ cls: 'ranger-mark-item' });
        prevEl.createSpan({ cls: 'ranger-mark-key', text: "''" });
        prevEl.createSpan({ cls: 'ranger-mark-path', text: this.previousPath || '/' });

        // Show all marks
        const sortedKeys = Object.keys(this.marks).sort();
        sortedKeys.forEach((key) => {
            const markEl = listEl.createDiv({ cls: 'ranger-mark-item' });
            markEl.createSpan({ cls: 'ranger-mark-key', text: key });
            markEl.createSpan({ cls: 'ranger-mark-path', text: this.marks[key] });
        });

        if (sortedKeys.length === 0) {
            const emptyEl = listEl.createDiv({ cls: 'ranger-mark-item' });
            emptyEl.createSpan({
                cls: 'ranger-mark-path',
                text: 'No marks set (press m + a-z to set)',
            });
        }
    }

    private hideMarksPanel() {
        if (this.marksPanelEl) {
            this.marksPanelEl.style.display = 'none';
        }
    }

    private exitMarksMode() {
        this.marksMode = null;
        this.removeOverlay('marks');
        this.hideMarksPanel();
        this.contentEl.focus();
    }

    private setMark(key: string) {
        this.marks[key] = this.currentPath;
        this.saveMarks();
        this.exitMarksMode();
        new Notice(`Mark '${key}' set to ${this.currentPath}`);
    }

    private jumpToMark(key: string) {
        const path = this.marks[key];
        if (path) {
            this.exitMarksMode();
            this.navigateTo(path);
        } else {
            new Notice(`Mark '${key}' not set`);
        }
    }

    private jumpToPreviousDirectory() {
        this.exitMarksMode();
        if (this.previousPath && this.previousPath !== this.currentPath) {
            const tempPath = this.currentPath;
            this.navigateTo(this.previousPath);
            this.previousPath = tempPath;
        }
    }

    // Delete functionality
    private showDeleteConfirmation() {
        const selectedItem = this.items[this.selectedIndex];
        if (!selectedItem) return;

        this.deleteConfirmMode = true;
        this.pushOverlay('deleteConfirm');

        this.confirmOverlayEl = this.contentEl.createDiv({
            cls: 'ranger-confirm-overlay',
        });

        const dialog = this.confirmOverlayEl.createDiv({
            cls: 'ranger-confirm-dialog',
        });

        dialog.createDiv({
            cls: 'ranger-confirm-title',
            text: selectedItem.isFolder ? 'Delete Folder' : 'Delete File',
        });

        dialog.createDiv({
            cls: 'ranger-confirm-message',
            text: `Are you sure you want to delete "${selectedItem.name}"?${selectedItem.isFolder ? ' This will delete all contents!' : ''
                }`,
        });

        const buttonsEl = dialog.createDiv({ cls: 'ranger-confirm-buttons' });

        const cancelBtn = buttonsEl.createEl('button', {
            cls: 'ranger-confirm-button ranger-confirm-button-cancel',
            text: 'Cancel (n/Esc)',
        });
        cancelBtn.addEventListener('click', () => this.hideDeleteConfirmation());

        const deleteBtn = buttonsEl.createEl('button', {
            cls: 'ranger-confirm-button ranger-confirm-button-delete',
            text: 'Delete (y/Enter)',
        });
        deleteBtn.addEventListener('click', () => this.executeDelete());
    }

    private hideDeleteConfirmation() {
        this.deleteConfirmMode = false;
        this.removeOverlay('deleteConfirm');
        if (this.confirmOverlayEl) {
            this.confirmOverlayEl.remove();
            this.confirmOverlayEl = null;
        }
        this.contentEl.focus();
    }

    private async executeDelete() {
        const selectedItem = this.items[this.selectedIndex];
        if (!selectedItem) {
            this.hideDeleteConfirmation();
            return;
        }

        try {
            await this.app.vault.trash(selectedItem.file, false);  // Use Obsidian's .trash folder
            new Notice(`Deleted: ${selectedItem.name}`);

            this.hideDeleteConfirmation();
            this.loadItems();
            this.render();

            // Rebuild file cache for fuzzy finder
            this.buildFileCache();
        } catch (error) {
            new Notice(`Failed to delete: ${error}`);
            this.hideDeleteConfirmation();
        }
    }

    // Clear marks functionality
    private showClearMarksConfirmation() {
        const markCount = Object.keys(this.marks).length;
        if (markCount === 0) {
            new Notice('No marks to clear');
            return;
        }

        this.clearMarksConfirmMode = true;
        this.pushOverlay('clearMarksConfirm');

        this.clearMarksConfirmOverlayEl = this.contentEl.createDiv({
            cls: 'ranger-confirm-overlay',
        });

        const dialog = this.clearMarksConfirmOverlayEl.createDiv({
            cls: 'ranger-confirm-dialog',
        });

        dialog.createDiv({
            cls: 'ranger-confirm-title',
            text: 'Clear All Marks',
        });

        dialog.createDiv({
            cls: 'ranger-confirm-message',
            text: `Are you sure you want to clear all ${markCount} mark${markCount > 1 ? 's' : ''}? This cannot be undone.`,
        });

        const buttonsEl = dialog.createDiv({ cls: 'ranger-confirm-buttons' });

        const cancelBtn = buttonsEl.createEl('button', {
            cls: 'ranger-confirm-button ranger-confirm-button-cancel',
            text: 'Cancel (n/Esc)',
        });
        cancelBtn.addEventListener('click', () => this.hideClearMarksConfirmation());

        const clearBtn = buttonsEl.createEl('button', {
            cls: 'ranger-confirm-button ranger-confirm-button-delete',
            text: 'Clear (y/Enter)',
        });
        clearBtn.addEventListener('click', () => this.executeClearMarks());
    }

    private hideClearMarksConfirmation() {
        this.clearMarksConfirmMode = false;
        this.removeOverlay('clearMarksConfirm');
        if (this.clearMarksConfirmOverlayEl) {
            this.clearMarksConfirmOverlayEl.remove();
            this.clearMarksConfirmOverlayEl = null;
        }
        this.contentEl.focus();
    }

    private executeClearMarks() {
        this.marks = {};
        this.saveMarks();
        this.hideClearMarksConfirmation();
        new Notice('All marks cleared');
    }

    // Command mode
    private handleCommandKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            this.executeCommand();
            return;
        }
        // Let other keys pass to the input
    }

    private enterCommandMode() {
        this.commandMode = true;
        this.pushOverlay('command');

        // Create command overlay
        this.commandOverlayEl = this.contentEl.createDiv({ cls: 'ranger-command-overlay' });
        const container = this.commandOverlayEl.createDiv({ cls: 'ranger-command-container' });

        // Input with ':' prefix
        const inputContainer = container.createDiv({ cls: 'ranger-command-input-container' });
        inputContainer.createSpan({ cls: 'ranger-command-prefix', text: ':' });
        this.commandInputEl = inputContainer.createEl('input', {
            cls: 'ranger-command-input',
            type: 'text',
            placeholder: 'Enter command...',
        });

        this.commandInputEl.focus();
    }

    private exitCommandMode() {
        this.commandMode = false;
        this.removeOverlay('command');
        if (this.commandOverlayEl) {
            this.commandOverlayEl.remove();
            this.commandOverlayEl = null;
        }
        this.commandInputEl = null;
        this.contentEl.focus();
    }

    private executeCommand() {
        const input = this.commandInputEl?.value.trim() || '';
        if (!input) {
            this.exitCommandMode();
            return;
        }

        // Parse command
        const parts = input.split(/\s+/);
        const command = parts[0].toLowerCase();
        const args = parts.slice(1).join(' ');

        switch (command) {
            case 'touch':
                if (args) {
                    this.executeTouch(args);
                } else {
                    new Notice('Usage: touch {filename}');
                    this.exitCommandMode();
                }
                break;
            case 'mkdir':
                if (args) {
                    this.executeMkdir(args);
                } else {
                    new Notice('Usage: mkdir {foldername}');
                    this.exitCommandMode();
                }
                break;
            default:
                new Notice(`Unknown command: ${command}`);
                this.exitCommandMode();
        }
    }

    private async executeTouch(filename: string) {
        // Add .md extension if not present
        if (!filename.includes('.')) {
            filename = filename + '.md';
        }

        // Construct full path
        let fullPath: string;
        if (this.currentPath === '/') {
            fullPath = filename;
        } else {
            fullPath = this.currentPath.slice(1) + '/' + filename;
        }

        // Check if file already exists
        const existingFile = this.app.vault.getAbstractFileByPath(fullPath);
        if (existingFile) {
            new Notice(`File already exists: ${filename}`);
            this.exitCommandMode();
            return;
        }

        try {
            await this.app.vault.create(fullPath, '');
            new Notice(`Created file: ${filename}`);
            this.exitCommandMode();
            this.buildFileCache();
            this.loadItems();
            this.render();
        } catch (error) {
            new Notice(`Failed to create file: ${error}`);
            this.exitCommandMode();
        }
    }

    private async executeMkdir(foldername: string) {
        // Construct full path
        let fullPath: string;
        if (this.currentPath === '/') {
            fullPath = foldername;
        } else {
            fullPath = this.currentPath.slice(1) + '/' + foldername;
        }

        // Check if folder already exists
        const existingFolder = this.app.vault.getAbstractFileByPath(fullPath);
        if (existingFolder) {
            new Notice(`Folder already exists: ${foldername}`);
            this.exitCommandMode();
            return;
        }

        try {
            await this.app.vault.createFolder(fullPath);
            new Notice(`Created folder: ${foldername}`);
            this.exitCommandMode();
            this.buildFileCache();
            this.loadItems();
            this.render();
        } catch (error) {
            new Notice(`Failed to create folder: ${error}`);
            this.exitCommandMode();
        }
    }

    // Rename mode
    private handleRenameKey(e: KeyboardEvent) {
        // Note: Escape is handled centrally in handleEscape()
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            this.executeRename();
            return;
        }
        // Let other keys pass to the input
    }

    private enterRenameMode() {
        // Get currently selected item
        const selectedItem = this.items[this.selectedIndex];
        if (!selectedItem) {
            new Notice('No file or folder selected');
            return;
        }

        this.renameMode = true;
        this.pushOverlay('rename');

        // Create rename overlay
        this.renameOverlayEl = this.contentEl.createDiv({ cls: 'ranger-rename-overlay' });
        const container = this.renameOverlayEl.createDiv({ cls: 'ranger-rename-container' });

        // Title
        const title = container.createDiv({ cls: 'ranger-rename-title' });
        title.textContent = selectedItem.isFolder ? 'Rename Folder' : 'Rename File';

        // Input container
        const inputContainer = container.createDiv({ cls: 'ranger-rename-input-container' });
        this.renameInputEl = inputContainer.createEl('input', {
            cls: 'ranger-rename-input',
            type: 'text',
            value: selectedItem.name,
        });

        // Focus and select text
        this.renameInputEl.focus();

        // For files, select name without extension
        if (!selectedItem.isFolder) {
            const lastDot = selectedItem.name.lastIndexOf('.');
            if (lastDot > 0) {
                this.renameInputEl.setSelectionRange(0, lastDot);
            } else {
                this.renameInputEl.select();
            }
        } else {
            this.renameInputEl.select();
        }

        // Hint
        const hint = container.createDiv({ cls: 'ranger-rename-hint' });
        hint.textContent = 'Enter to confirm, SPACE to cancel';
    }

    private exitRenameMode() {
        this.renameMode = false;
        this.removeOverlay('rename');
        if (this.renameOverlayEl) {
            this.renameOverlayEl.remove();
            this.renameOverlayEl = null;
        }
        this.renameInputEl = null;
        this.contentEl.focus();
    }

    private async executeRename() {
        const newName = this.renameInputEl?.value.trim() || '';
        const selectedItem = this.items[this.selectedIndex];

        if (!selectedItem) {
            this.exitRenameMode();
            return;
        }

        if (!newName) {
            new Notice('Name cannot be empty');
            return;
        }

        // Validate name - check for invalid characters
        const invalidChars = /[\\/:*?"<>|]/;
        if (invalidChars.test(newName)) {
            new Notice('Name contains invalid characters: \\ / : * ? " < > |');
            return;
        }

        // If name unchanged, just exit
        if (newName === selectedItem.name) {
            this.exitRenameMode();
            return;
        }

        // Construct new path
        const file = selectedItem.file;
        const parentPath = file.parent?.path || '';
        const newPath = parentPath ? `${parentPath}/${newName}` : newName;

        // Check if target already exists
        const existingFile = this.app.vault.getAbstractFileByPath(newPath);
        if (existingFile) {
            new Notice(`A file or folder named "${newName}" already exists`);
            return;
        }

        try {
            await this.app.vault.rename(file, newPath);
            new Notice(`Renamed to: ${newName}`);
            this.exitRenameMode();
            this.buildFileCache();
            this.loadItems();

            // Try to keep selection on the renamed item
            const newIndex = this.items.findIndex(item => item.name === newName);
            if (newIndex >= 0) {
                this.selectedIndex = newIndex;
            }

            this.render();
        } catch (error) {
            new Notice(`Failed to rename: ${error}`);
        }
    }
}
