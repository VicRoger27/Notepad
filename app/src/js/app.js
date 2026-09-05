/**
 * Cross Notepad Application Controller
 * Tab management, File I/O, VS Code Studio Layouts, Themes, Live Document Outline,
 * Dual-Mode Unicode Symbol Inserter, and Native Format Support (.txt, .md, .vie, .rtf)
 */
class CrossNotepadApp {
  constructor() {
    this.tabs = [];
    this.activeTabId = null;
    this.tabCounter = 1;
    this.currentViewMode = 'edit'; // 'edit', 'split', 'preview'
    this.isElectron = typeof window.electronAPI !== 'undefined';
    this.isWelcomeActive = false;
    this.selectedUnicodeChar = '→';

    this.cacheDOMElements();
    this.initEditor();
    this.initTheme();
    this.initCustomAccent();
    this.initActivityBar();
    this.initWelcomeScreen();
    this.initUnicodeViewer();
    this.initSettingsModal();
    this.initTabs();
    this.initEventListeners();
    this.initShortcuts();
    this.initFileDrop();
    this.initResizers();

    if (this.isElectron) {
      this.initElectronListeners();
    }
  }

  cacheDOMElements() {
    this.dom = {
      app: document.getElementById('app'),
      appBrand: document.getElementById('app-brand-btn'),
      tabsList: document.getElementById('tabs-list'),
      btnNewTab: document.getElementById('btn-new-tab'),
      btnOpen: document.getElementById('btn-open'),
      btnSave: document.getElementById('btn-save'),
      btnSaveAs: document.getElementById('btn-save-as'),
      
      // View Controls
      btnViewEditor: document.getElementById('btn-view-editor'),
      btnViewSplit: document.getElementById('btn-view-split'),
      btnViewPreview: document.getElementById('btn-view-preview'),
      
      // Panes
      workspace: document.getElementById('workspace'),
      welcomeScreen: document.getElementById('welcome-screen'),
      editorPane: document.getElementById('editor-pane'),
      previewPane: document.getElementById('preview-pane'),
      previewContent: document.getElementById('preview-content'),
      resizerDivider: document.getElementById('resizer-divider'),
      
      // Welcome Screen Elements
      welcomeBtnNewTxt: document.getElementById('welcome-btn-new-txt'),
      welcomeBtnNewMd: document.getElementById('welcome-btn-new-md'),
      welcomeBtnNewRtf: document.getElementById('welcome-btn-new-rtf'),
      welcomeBtnNewVie: document.getElementById('welcome-btn-new-vie'),
      welcomeBtnOpen: document.getElementById('welcome-btn-open'),
      welcomeBtnUnicodeCard: document.getElementById('welcome-btn-unicode-card'),
      welcomeRecentList: document.getElementById('welcome-recent-list'),
      welcomeClearRecent: document.getElementById('welcome-clear-recent'),
      welcomeBtnShortcuts: document.getElementById('welcome-btn-shortcuts'),
      welcomeBtnMarkdownGuide: document.getElementById('welcome-btn-markdown-guide'),
      welcomeBtnTheme: document.getElementById('welcome-btn-theme'),
      welcomeShowStartup: document.getElementById('welcome-show-startup'),
      
      // Unicode Modal Elements
      btnOpenUnicode: document.getElementById('btn-open-unicode'),
      modalUnicode: document.getElementById('modal-unicode'),
      btnCloseUnicode: document.getElementById('btn-close-unicode'),
      tabModeLocal: document.getElementById('tab-mode-local'),
      tabModeCompart: document.getElementById('tab-mode-compart'),
      viewUnicodeLocal: document.getElementById('view-unicode-local'),
      viewUnicodeCompart: document.getElementById('view-unicode-compart'),
      unicodeSearch: document.getElementById('unicode-search'),
      unicodeCategories: document.getElementById('unicode-categories'),
      unicodeGridContainer: document.getElementById('unicode-grid-container'),
      inspectChar: document.getElementById('inspect-char'),
      inspectName: document.getElementById('inspect-name'),
      inspectCode: document.getElementById('inspect-code'),
      btnUnicodeInsert: document.getElementById('btn-unicode-insert'),
      btnUnicodeCopy: document.getElementById('btn-unicode-copy'),
      compartIframe: document.getElementById('compart-iframe'),
      compartPasteInput: document.getElementById('compart-paste-input'),
      btnCompartInsert: document.getElementById('btn-compart-insert'),

      // Editor & Line Numbers
      lineNumbers: document.getElementById('line-numbers'),
      textarea: document.getElementById('main-textarea'),
      
      // Formatting Toolbars
      fmtToolbar: document.getElementById('fmt-toolbar'),
      fmtHeadingSelect: document.getElementById('fmt-heading-select'),
      rtfToolbar: document.getElementById('rtf-toolbar'),
      rtfFontFamily: document.getElementById('rtf-font-select'),
      rtfFontSize: document.getElementById('rtf-size-select'),
      vieToolbar: document.getElementById('vie-toolbar'),
      vieHeadingSelect: document.getElementById('vie-heading-select'),
      vieTaskSelect: document.getElementById('vie-task-select'),
      vieBlockSelect: document.getElementById('vie-block-select'),
      vieInsertSelect: document.getElementById('vie-insert-select'),
      btnToggleFormatting: document.getElementById('btn-toggle-formatting'),
      
      // Find & Replace
      findReplaceBar: document.getElementById('find-replace-bar'),
      btnFindToggle: document.getElementById('btn-find-toggle'),
      findInput: document.getElementById('find-input'),
      replaceInput: document.getElementById('replace-input'),
      matchCount: document.getElementById('match-count'),
      btnFindPrev: document.getElementById('btn-find-prev'),
      btnFindNext: document.getElementById('btn-find-next'),
      btnMatchCase: document.getElementById('btn-match-case'),
      btnRegex: document.getElementById('btn-regex'),
      btnCloseFind: document.getElementById('btn-close-find'),
      btnReplace: document.getElementById('btn-replace'),
      btnReplaceAll: document.getElementById('btn-replace-all'),
      
      // Header Toggles & Tools
      btnToggleWrap: document.getElementById('btn-toggle-wrap'),
      btnToggleLinenums: document.getElementById('btn-toggle-linenums'),
      btnInsertDateTime: document.getElementById('btn-insert-datetime'),
      btnToolsMenu: document.getElementById('btn-tools-menu'),
      toolsDropdown: document.getElementById('tools-dropdown'),
      statusZoom: document.getElementById('status-zoom'),
      statusIndent: document.getElementById('status-indent'),
      statusEol: document.getElementById('status-eol'),
      btnHelpModal: document.getElementById('btn-help-modal'),
      modalHelp: document.getElementById('modal-help'),
      btnCloseHelp: document.getElementById('btn-close-help'),
      
      // Settings & Preferences Modal
      btnSettingsModal: document.getElementById('btn-settings-modal'),
      modalSettings: document.getElementById('modal-settings'),
      btnCloseSettings: document.getElementById('btn-close-settings'),
      settingRainbowCaret: document.getElementById('setting-rainbow-caret'),
      settingShowCaretStatus: document.getElementById('setting-show-caret-status'),
      settingFontSizeSlider: document.getElementById('setting-fontsize-slider'),
      settingFontSizeVal: document.getElementById('setting-fontsize-val'),
      modalAccentPicker: document.getElementById('modal-accent-picker'),
      modalCustomHexPicker: document.getElementById('modal-custom-hex-picker'),
      modalCustomHexText: document.getElementById('modal-custom-hex-text'),
      
      // Status Bar
      formatBadge: document.getElementById('format-badge'),
      fileFormatLabel: document.getElementById('file-format-label'),
      saveStatusDisplay: document.getElementById('save-status-display'),
      cursorPos: document.getElementById('cursor-pos'),
      wordCount: document.getElementById('word-count'),
      charCount: document.getElementById('char-count'),
      readingTime: document.getElementById('reading-time'),
      caretHueDisplay: document.getElementById('caret-hue-display'),
      
      // Actions
      btnCopyHtml: document.getElementById('btn-copy-html'),
      btnExportMd: document.getElementById('btn-export-md')
    };
  }

  initEditor() {
    this.editor = new EditorController(this.dom.textarea, this.dom.lineNumbers, {
      cursorPos: this.dom.cursorPos,
      wordCount: this.dom.wordCount,
      charCount: this.dom.charCount,
      readingTime: this.dom.readingTime,
      caretHueDisplay: this.dom.caretHueDisplay
    });

    if (typeof MarkdownManager !== 'undefined') {
      MarkdownManager.init();
      if (this.dom.textarea && this.dom.previewContent) {
        MarkdownManager.setupScrollSync(this.dom.textarea, this.dom.previewContent);
      }
    }

    this.dom.textarea.addEventListener('input', () => {
      const activeTab = this.getActiveTab();
      if (activeTab && !activeTab.isWelcome) {
        activeTab.content = this.dom.textarea.value;
        if (!activeTab.isDirty) {
          activeTab.isDirty = true;
          this.updateTabElement(activeTab);
          this.updateSidebarOpenEditors();
          this.updateSaveStatus('Unsaved');
        }
      }
      this.updateMarkdownPreview();
      this.updateDocumentOutline();
      this.scheduleSessionSave();
    });
  }

  initTheme() {
    const savedTheme = localStorage.getItem('cross-notepad-theme') || 'dark';
    this.setTheme(savedTheme);
  }

  setTheme(themeName) {
    document.documentElement.setAttribute('data-theme', themeName);
    localStorage.setItem('cross-notepad-theme', themeName);

    const themeGrid = document.getElementById('sidebar-theme-grid');
    if (themeGrid) {
      themeGrid.querySelectorAll('.theme-pick-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-theme-val') === themeName);
      });
    }

    if (this.editor) {
      this.editor.updateTheme(themeName);
    }
  }

  initCustomAccent() {
    const savedAccent = localStorage.getItem('cross-notepad-custom-accent');
    if (savedAccent) {
      this.applyCustomAccent(savedAccent);
    }
  }

  applyCustomAccent(hexColor) {
    if (!hexColor) {
      document.documentElement.style.removeProperty('--accent');
      document.documentElement.style.removeProperty('--accent-glow');
      localStorage.removeItem('cross-notepad-custom-accent');
      return;
    }

    document.documentElement.style.setProperty('--accent', hexColor);
    document.documentElement.style.setProperty('--accent-glow', `${hexColor}40`);
    localStorage.setItem('cross-notepad-custom-accent', hexColor);

    // Sync swatches in sidebar and modal
    ['sidebar-accent-picker', 'modal-accent-picker'].forEach(id => {
      const picker = document.getElementById(id);
      if (picker) {
        picker.querySelectorAll('.accent-color-swatch').forEach(swatch => {
          swatch.classList.toggle('active', swatch.getAttribute('data-color').toLowerCase() === hexColor.toLowerCase());
        });
      }
    });

    ['sidebar-custom-hex-picker', 'modal-custom-hex-picker'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = hexColor;
    });

    ['sidebar-custom-hex-text', 'modal-custom-hex-text'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = hexColor;
    });
  }

  setAccentColor(hexColor) {
    this.applyCustomAccent(hexColor);
  }

  // --------------------------------------------------
  // Settings & Preferences
  // --------------------------------------------------
  initSettingsModal() {
    if (!this.dom.modalSettings) return;

    if (this.dom.btnSettingsModal) {
      this.dom.btnSettingsModal.addEventListener('click', () => this.openSettingsModal());
    }
    if (this.dom.btnCloseSettings) {
      this.dom.btnCloseSettings.addEventListener('click', () => this.dom.modalSettings.close());
    }

    // Caret Controls in Modal
    if (this.dom.settingRainbowCaret) {
      this.dom.settingRainbowCaret.checked = this.editor.rainbowCaretEnabled;
      this.dom.settingRainbowCaret.addEventListener('change', () => {
        const enabled = this.dom.settingRainbowCaret.checked;
        this.editor.setRainbowCaretEnabled(enabled);
        const sidebarToggle = document.getElementById('sidebar-rainbow-caret');
        if (sidebarToggle) sidebarToggle.checked = enabled;
      });
    }

    if (this.dom.settingShowCaretStatus) {
      this.dom.settingShowCaretStatus.checked = this.editor.showCaretInStatusBar;
      this.dom.settingShowCaretStatus.addEventListener('change', () => {
        const show = this.dom.settingShowCaretStatus.checked;
        this.editor.setShowCaretInStatusBar(show);
        const sidebarCheck = document.getElementById('sidebar-show-caret-status');
        if (sidebarCheck) sidebarCheck.checked = show;
      });
    }

    // Font Scaling in Modal
    if (this.dom.settingFontSizeSlider) {
      this.dom.settingFontSizeSlider.value = this.editor.fontSize;
      if (this.dom.settingFontSizeVal) this.dom.settingFontSizeVal.textContent = `${this.editor.fontSize}px`;
      this.dom.settingFontSizeSlider.addEventListener('input', (e) => {
        const size = parseInt(e.target.value, 10);
        this.editor.setFontSize(size);
        if (this.dom.settingFontSizeVal) this.dom.settingFontSizeVal.textContent = `${size}px`;
        const sidebarSlider = document.getElementById('sidebar-fontsize-slider');
        const sidebarVal = document.getElementById('sidebar-fontsize-val');
        if (sidebarSlider) sidebarSlider.value = size;
        if (sidebarVal) sidebarVal.textContent = `${size}px`;
      });
    }

    // Modal Accent Swatches
    if (this.dom.modalAccentPicker) {
      this.dom.modalAccentPicker.querySelectorAll('.accent-color-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
          this.setAccentColor(swatch.getAttribute('data-color'));
        });
      });
    }

    if (this.dom.modalCustomHexPicker) {
      this.dom.modalCustomHexPicker.addEventListener('input', (e) => {
        this.setAccentColor(e.target.value);
      });
    }

    if (this.dom.modalCustomHexText) {
      this.dom.modalCustomHexText.addEventListener('change', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
          this.setAccentColor(e.target.value);
        }
      });
    }
  }

  openSettingsModal() {
    if (this.dom.modalSettings) {
      if (this.dom.settingRainbowCaret) this.dom.settingRainbowCaret.checked = this.editor.rainbowCaretEnabled;
      if (this.dom.settingShowCaretStatus) this.dom.settingShowCaretStatus.checked = this.editor.showCaretInStatusBar;
      if (this.dom.settingFontSizeSlider) this.dom.settingFontSizeSlider.value = this.editor.fontSize;
      this.dom.modalSettings.showModal();
    }
  }

  // --------------------------------------------------
  // Unicode Viewer & Inserter
  // --------------------------------------------------
  initUnicodeViewer() {
    this.unicodeData = [
      // Arrows
      { char: '→', name: 'Rightwards Arrow', cat: 'arrows', code: 'U+2192' },
      { char: '←', name: 'Leftwards Arrow', cat: 'arrows', code: 'U+2190' },
      { char: '↑', name: 'Upwards Arrow', cat: 'arrows', code: 'U+2191' },
      { char: '↓', name: 'Downwards Arrow', cat: 'arrows', code: 'U+2193' },
      { char: '↔', name: 'Left Right Arrow', cat: 'arrows', code: 'U+2194' },
      { char: '⇒', name: 'Rightwards Double Arrow', cat: 'arrows', code: 'U+21D2' },
      { char: '⇐', name: 'Leftwards Double Arrow', cat: 'arrows', code: 'U+21D0' },
      { char: '⇔', name: 'Left Right Double Arrow', cat: 'arrows', code: 'U+21D4' },
      { char: '↗', name: 'North East Arrow', cat: 'arrows', code: 'U+2197' },
      { char: '↘', name: 'South East Arrow', cat: 'arrows', code: 'U+2198' },

      // Math
      { char: '±', name: 'Plus-Minus Sign', cat: 'math', code: 'U+00B1' },
      { char: '×', name: 'Multiplication Sign', cat: 'math', code: 'U+00D7' },
      { char: '÷', name: 'Division Sign', cat: 'math', code: 'U+00F7' },
      { char: '≠', name: 'Not Equal To', cat: 'math', code: 'U+2260' },
      { char: '≈', name: 'Almost Equal To', cat: 'math', code: 'U+2248' },
      { char: '≤', name: 'Less-Than or Equal To', cat: 'math', code: 'U+2264' },
      { char: '≥', name: 'Greater-Than or Equal To', cat: 'math', code: 'U+2265' },
      { char: '∞', name: 'Infinity', cat: 'math', code: 'U+221E' },
      { char: '∑', name: 'N-Ary Summation', cat: 'math', code: 'U+2211' },
      { char: '√', name: 'Square Root', cat: 'math', code: 'U+221A' },
      { char: '∫', name: 'Integral', cat: 'math', code: 'U+222B' },
      { char: '∂', name: 'Partial Differential', cat: 'math', code: 'U+2202' },
      { char: '∇', name: 'Nabla', cat: 'math', code: 'U+2207' },
      { char: '∈', name: 'Element Of', cat: 'math', code: 'U+2208' },
      { char: '∉', name: 'Not An Element Of', cat: 'math', code: 'U+2209' },

      // Greek
      { char: 'α', name: 'Greek Small Letter Alpha', cat: 'greek', code: 'U+03B1' },
      { char: 'β', name: 'Greek Small Letter Beta', cat: 'greek', code: 'U+03B2' },
      { char: 'γ', name: 'Greek Small Letter Gamma', cat: 'greek', code: 'U+03B3' },
      { char: 'δ', name: 'Greek Small Letter Delta', cat: 'greek', code: 'U+03B4' },
      { char: 'ε', name: 'Greek Small Letter Epsilon', cat: 'greek', code: 'U+03B5' },
      { char: 'θ', name: 'Greek Small Letter Theta', cat: 'greek', code: 'U+03B8' },
      { char: 'λ', name: 'Greek Small Letter Lamda', cat: 'greek', code: 'U+03BB' },
      { char: 'μ', name: 'Greek Small Letter Mu', cat: 'greek', code: 'U+03BC' },
      { char: 'π', name: 'Greek Small Letter Pi', cat: 'greek', code: 'U+03C0' },
      { char: 'σ', name: 'Greek Small Letter Sigma', cat: 'greek', code: 'U+03C3' },
      { char: 'Ω', name: 'Greek Capital Letter Omega', cat: 'greek', code: 'U+03A9' },
      { char: 'Δ', name: 'Greek Capital Letter Delta', cat: 'greek', code: 'U+0394' },

      // Currency
      { char: '$', name: 'Dollar Sign', cat: 'currency', code: 'U+0024' },
      { char: '€', name: 'Euro Sign', cat: 'currency', code: 'U+20AC' },
      { char: '£', name: 'Pound Sign', cat: 'currency', code: 'U+00A3' },
      { char: '¥', name: 'Yen Sign', cat: 'currency', code: 'U+00A5' },
      { char: '₹', name: 'Indian Rupee Sign', cat: 'currency', code: 'U+20B9' },
      { char: '₿', name: 'Bitcoin Sign', cat: 'currency', code: 'U+20BF' },
      { char: '¢', name: 'Cent Sign', cat: 'currency', code: 'U+00A2' },

      // Box & Shapes
      { char: '■', name: 'Black Square', cat: 'box', code: 'U+25A0' },
      { char: '□', name: 'White Square', cat: 'box', code: 'U+25A1' },
      { char: '◆', name: 'Black Diamond', cat: 'box', code: 'U+25C6' },
      { char: '◇', name: 'White Diamond', cat: 'box', code: 'U+25C7' },
      { char: '▲', name: 'Black Up-Pointing Triangle', cat: 'box', code: 'U+25B2' },
      { char: '▼', name: 'Black Down-Pointing Triangle', cat: 'box', code: 'U+25BC' },
      { char: '●', name: 'Black Circle', cat: 'box', code: 'U+25CF' },
      { char: '○', name: 'White Circle', cat: 'box', code: 'U+25CB' },
      { char: '░', name: 'Light Shade', cat: 'box', code: 'U+2591' },
      { char: '▒', name: 'Medium Shade', cat: 'box', code: 'U+2592' },
      { char: '▓', name: 'Dark Shade', cat: 'box', code: 'U+2593' },
      { char: '█', name: 'Full Block', cat: 'box', code: 'U+2588' },

      // Dingbats & Badges
      { char: '✓', name: 'Check Mark', cat: 'dingbats', code: 'U+2713' },
      { char: '✔', name: 'Heavy Check Mark', cat: 'dingbats', code: 'U+2714' },
      { char: '✕', name: 'Multiplication X', cat: 'dingbats', code: 'U+2715' },
      { char: '✖', name: 'Heavy Multiplication X', cat: 'dingbats', code: 'U+2716' },
      { char: '★', name: 'Black Star', cat: 'dingbats', code: 'U+2605' },
      { char: '☆', name: 'White Star', cat: 'dingbats', code: 'U+2606' },
      { char: '✦', name: 'Black Four Pointed Star', cat: 'dingbats', code: 'U+2726' },
      { char: '✧', name: 'White Four Pointed Star', cat: 'dingbats', code: 'U+2727' },
      { char: '⚡', name: 'High Voltage Sign', cat: 'dingbats', code: 'U+26A1' },
      { char: '🔥', name: 'Fire', cat: 'dingbats', code: 'U+1F525' },
      { char: '💡', name: 'Light Bulb', cat: 'dingbats', code: 'U+1F4A1' },
      { char: '🚀', name: 'Rocket', cat: 'dingbats', code: 'U+1F680' }
    ];

    if (this.dom.btnOpenUnicode) this.dom.btnOpenUnicode.addEventListener('click', () => this.openUnicodeModal());
    if (this.dom.welcomeBtnUnicodeCard) this.dom.welcomeBtnUnicodeCard.addEventListener('click', () => this.openUnicodeModal());
    if (this.dom.btnCloseUnicode) this.dom.btnCloseUnicode.addEventListener('click', () => this.dom.modalUnicode.close());

    if (this.dom.tabModeLocal) this.dom.tabModeLocal.addEventListener('click', () => this.switchUnicodeMode('local'));
    if (this.dom.tabModeCompart) this.dom.tabModeCompart.addEventListener('click', () => this.switchUnicodeMode('compart'));

    if (this.dom.unicodeSearch) this.dom.unicodeSearch.addEventListener('input', () => this.filterUnicodeGrid());

    if (this.dom.unicodeCategories) {
      this.dom.unicodeCategories.querySelectorAll('.cat-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          this.dom.unicodeCategories.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          this.filterUnicodeGrid();
        });
      });
    }

    if (this.dom.btnUnicodeInsert) {
      this.dom.btnUnicodeInsert.addEventListener('click', () => {
        if (this.selectedUnicodeChar) this.insertUnicodeChar(this.selectedUnicodeChar);
      });
    }

    if (this.dom.btnUnicodeCopy) {
      this.dom.btnUnicodeCopy.addEventListener('click', () => {
        if (this.selectedUnicodeChar) {
          navigator.clipboard.writeText(this.selectedUnicodeChar).then(() => {
            const span = this.dom.btnUnicodeCopy.querySelector('span');
            if (span) span.textContent = 'Copied!';
            setTimeout(() => { if (span) span.textContent = 'Copy Symbol'; }, 1500);
          });
        }
      });
    }

    if (this.dom.btnCompartInsert) {
      this.dom.btnCompartInsert.addEventListener('click', () => {
        const val = this.dom.compartPasteInput.value.trim();
        if (val) {
          this.insertUnicodeChar(val);
          this.dom.compartPasteInput.value = '';
        }
      });
    }

    this.renderUnicodeGrid(this.unicodeData);
  }

  openUnicodeModal() {
    if (this.dom.modalUnicode) {
      this.dom.modalUnicode.showModal();
      if (this.dom.unicodeSearch) this.dom.unicodeSearch.focus();
    }
  }

  switchUnicodeMode(mode) {
    const isLocal = (mode === 'local');
    if (this.dom.tabModeLocal) this.dom.tabModeLocal.classList.toggle('active', isLocal);
    if (this.dom.tabModeCompart) this.dom.tabModeCompart.classList.toggle('active', !isLocal);

    if (this.dom.viewUnicodeLocal) this.dom.viewUnicodeLocal.classList.toggle('hidden', !isLocal);
    if (this.dom.viewUnicodeCompart) this.dom.viewUnicodeCompart.classList.toggle('hidden', isLocal);

    if (!isLocal && this.dom.compartIframe && (!this.dom.compartIframe.src || this.dom.compartIframe.src === 'about:blank')) {
      this.dom.compartIframe.src = 'https://www.compart.com/en/unicode';
    }
  }

  renderUnicodeGrid(items) {
    const container = this.dom.unicodeGridContainer;
    if (!container) return;
    container.innerHTML = '';

    items.forEach(item => {
      const tile = document.createElement('button');
      tile.className = 'unicode-tile' + (item.char === this.selectedUnicodeChar ? ' active' : '');
      tile.textContent = item.char;
      tile.title = `${item.name} (${item.code})`;

      tile.addEventListener('click', () => {
        container.querySelectorAll('.unicode-tile').forEach(t => t.classList.remove('active'));
        tile.classList.add('active');
        this.inspectUnicode(item);
        this.insertUnicodeChar(item.char);
      });

      tile.addEventListener('mouseenter', () => {
        this.inspectUnicode(item);
      });

      container.appendChild(tile);
    });

    if (items.length > 0) {
      this.inspectUnicode(items[0]);
    }
  }

  inspectUnicode(item) {
    this.selectedUnicodeChar = item.char;
    if (this.dom.inspectChar) this.dom.inspectChar.textContent = item.char;
    if (this.dom.inspectName) this.dom.inspectName.textContent = item.name;
    const hex = item.char.codePointAt(0).toString(16).toUpperCase();
    if (this.dom.inspectCode) this.dom.inspectCode.textContent = `Code: ${item.code || 'U+' + hex} | Hex: 0x${hex} | HTML: &#x${hex};`;
  }

  filterUnicodeGrid() {
    const query = this.dom.unicodeSearch ? this.dom.unicodeSearch.value.trim().toLowerCase() : '';
    const activeCatEl = this.dom.unicodeCategories ? this.dom.unicodeCategories.querySelector('.cat-pill.active') : null;
    const activeCat = activeCatEl ? activeCatEl.getAttribute('data-cat') : 'all';

    const filtered = this.unicodeData.filter(item => {
      const matchesCat = (activeCat === 'all' || item.cat === activeCat);
      const matchesQuery = !query ||
        item.char.includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.code.toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });

    this.renderUnicodeGrid(filtered);
  }

  insertUnicodeChar(character) {
    if (this.isWelcomeActive) {
      this.createTab({ format: 'md' });
    }
    this.editor.insertAtCursor(character);
  }

  // --------------------------------------------------
  // Welcome Screen
  // --------------------------------------------------
  initWelcomeScreen() {
    const showStartup = localStorage.getItem('cross-notepad-show-welcome') !== 'false';
    if (this.dom.welcomeShowStartup) {
      this.dom.welcomeShowStartup.checked = showStartup;
      this.dom.welcomeShowStartup.addEventListener('change', () => {
        localStorage.setItem('cross-notepad-show-welcome', this.dom.welcomeShowStartup.checked);
      });
    }

    if (this.dom.welcomeBtnNewTxt) this.dom.welcomeBtnNewTxt.addEventListener('click', () => this.createTab({ format: 'txt' }));
    if (this.dom.welcomeBtnNewMd) this.dom.welcomeBtnNewMd.addEventListener('click', () => this.createTab({ format: 'md' }));
    if (this.dom.welcomeBtnNewVie) this.dom.welcomeBtnNewVie.addEventListener('click', () => this.createTab({ format: 'vie' }));
    if (this.dom.welcomeBtnNewRtf) this.dom.welcomeBtnNewRtf.addEventListener('click', () => this.createTab({ format: 'rtf' }));
    if (this.dom.welcomeBtnOpen) this.dom.welcomeBtnOpen.addEventListener('click', () => this.openFile());
    if (this.dom.welcomeClearRecent) this.dom.welcomeClearRecent.addEventListener('click', () => this.clearRecentFiles());

    if (this.dom.welcomeBtnShortcuts) this.dom.welcomeBtnShortcuts.addEventListener('click', () => this.dom.modalHelp.showModal());
    if (this.dom.welcomeBtnMarkdownGuide) this.dom.welcomeBtnMarkdownGuide.addEventListener('click', () => this.dom.modalHelp.showModal());
    if (this.dom.welcomeBtnTheme) this.dom.welcomeBtnTheme.addEventListener('click', () => this.openSettingsModal());
  }

  showWelcomeScreen() {
    this.isWelcomeActive = true;
    this.dom.welcomeScreen.classList.remove('hidden');
    this.dom.editorPane.classList.add('hidden');
    this.dom.previewPane.classList.add('hidden');
    this.dom.resizerDivider.classList.add('hidden');
    this.renderRecentFiles();
    this.updateBreadcrumbs();
    this.updateFormatBadgeUI('welcome');
    this.updateSaveStatus('');
  }

  hideWelcomeScreen() {
    this.isWelcomeActive = false;
    this.dom.welcomeScreen.classList.add('hidden');
    this.dom.editorPane.classList.remove('hidden');
    this.setViewMode(this.currentViewMode || 'edit');
  }

  // --------------------------------------------------
  // Recent Files
  // --------------------------------------------------
  getRecentFiles() {
    try {
      return JSON.parse(localStorage.getItem('cross-notepad-recent-files') || '[]');
    } catch (e) {
      return [];
    }
  }

  addRecentFile(filePath, fileName) {
    if (!filePath) return;
    let recent = this.getRecentFiles().filter(item => item.path !== filePath);
    recent.unshift({ name: fileName || filePath.split(/[\\/]/).pop(), path: filePath });
    recent = recent.slice(0, 15);
    localStorage.setItem('cross-notepad-recent-files', JSON.stringify(recent));
    this.renderRecentFiles();
  }

  clearRecentFiles() {
    localStorage.removeItem('cross-notepad-recent-files');
    this.renderRecentFiles();
  }

  renderRecentFiles() {
    const recent = this.getRecentFiles();
    const listEl = this.dom.welcomeRecentList;
    const sidebarList = document.getElementById('sidebar-recent-list');

    if (listEl) {
      listEl.innerHTML = '';
      if (recent.length === 0) {
        listEl.innerHTML = '<div class="welcome-empty-recent">No recent documents yet</div>';
      } else {
        recent.forEach(item => {
          const btn = document.createElement('button');
          btn.className = 'recent-item-btn';
          btn.innerHTML = `
            <span class="recent-item-title">${this.escapeHtml(item.name)}</span>
            <span class="recent-item-path" title="${this.escapeHtml(item.path)}">${this.escapeHtml(item.path)}</span>
          `;
          btn.addEventListener('click', async () => {
            if (this.isElectron && item.path) {
              try {
                const res = await window.electronAPI.readFile(item.path);
                this.loadFileIntoTab(res.fileName || res.name, res.filePath || res.path, res.content);
              } catch (e) {
                alert('Could not open recent file: ' + e.message);
              }
            }
          });
          listEl.appendChild(btn);
        });
      }
    }

    if (sidebarList) {
      sidebarList.innerHTML = '';
      if (recent.length === 0) {
        sidebarList.innerHTML = '<div class="sidebar-empty-msg">No recent files</div>';
      } else {
        recent.forEach(item => {
          const treeItem = document.createElement('div');
          treeItem.className = 'sidebar-tree-item';
          treeItem.innerHTML = `
            <span class="tree-item-icon"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path></svg></span>
            <span class="tree-item-title" title="${this.escapeHtml(item.path)}">${this.escapeHtml(item.name)}</span>
          `;
          treeItem.addEventListener('click', async () => {
            if (this.isElectron && item.path) {
              try {
                const res = await window.electronAPI.readFile(item.path);
                this.loadFileIntoTab(res.fileName || res.name, res.filePath || res.path, res.content);
              } catch (e) {
                alert('Could not open recent file: ' + e.message);
              }
            }
          });
          sidebarList.appendChild(treeItem);
        });
      }
    }
  }

  // --------------------------------------------------
  // Session Persistence
  // --------------------------------------------------
  scheduleSessionSave() {
    clearTimeout(this._sessionSaveTimer);
    this._sessionSaveTimer = setTimeout(() => {
      this.persistSessionState();
    }, 250);
  }

  exportSessionState() {
    const currentActiveTab = this.getActiveTab();
    if (currentActiveTab && !currentActiveTab.isWelcome) {
      currentActiveTab.content = this.dom.textarea.value;
      currentActiveTab.cursorPos = this.dom.textarea.selectionStart || 0;
      currentActiveTab.scrollTop = this.dom.textarea.scrollTop || 0;
    }

    return {
      version: 1,
      savedAt: Date.now(),
      activeTabId: this.activeTabId,
      currentViewMode: this.currentViewMode || 'edit',
      tabs: this.tabs
        .filter(t => !t.isWelcome)
        .map(t => ({
          id: t.id,
          title: t.title,
          filePath: t.filePath || null,
          content: t.content !== undefined ? t.content : '',
          format: t.format || 'txt',
          isDirty: !!t.isDirty,
          cursorPos: t.cursorPos || 0,
          scrollTop: t.scrollTop || 0
        }))
    };
  }

  async persistSessionState() {
    const state = this.exportSessionState();
    try {
      localStorage.setItem('cross-notepad-session-state', JSON.stringify(state));
    } catch (e) {}

    if (this.isElectron && window.electronAPI && window.electronAPI.saveSession) {
      try {
        await window.electronAPI.saveSession(state);
      } catch (e) {}
    }
  }

  persistSessionStateSync() {
    const state = this.exportSessionState();
    try {
      localStorage.setItem('cross-notepad-session-state', JSON.stringify(state));
    } catch (e) {}
    if (this.isElectron && window.electronAPI && window.electronAPI.saveSession) {
      window.electronAPI.saveSession(state);
    }
  }

  async restoreSessionState() {
    let state = null;
    if (this.isElectron && window.electronAPI && window.electronAPI.loadSession) {
      try {
        state = await window.electronAPI.loadSession();
      } catch (e) {}
    }

    if (!state) {
      try {
        const raw = localStorage.getItem('cross-notepad-session-state');
        if (raw) state = JSON.parse(raw);
      } catch (e) {}
    }

    if (state && Array.isArray(state.tabs) && state.tabs.length > 0) {
      this.tabs = [];
      this.dom.tabsList.innerHTML = '';

      for (const tabData of state.tabs) {
        let content = tabData.content || '';
        if (tabData.filePath && this.isElectron && window.electronAPI.readFile) {
          try {
            const diskFile = await window.electronAPI.readFile(tabData.filePath);
            if (!tabData.isDirty) {
              content = diskFile.content;
            }
          } catch (e) {}
        }

        const tab = {
          id: tabData.id,
          title: tabData.title,
          isWelcome: false,
          filePath: tabData.filePath,
          content: content,
          format: tabData.format || 'txt',
          isDirty: !!tabData.isDirty,
          cursorPos: tabData.cursorPos || 0,
          scrollTop: tabData.scrollTop || 0
        };

        this.tabs.push(tab);
        this.renderTabElement(tab);
      }

      this.tabCounter = this.tabs.length + 1;
      const targetTabId = state.activeTabId && this.tabs.some(t => t.id === state.activeTabId)
        ? state.activeTabId
        : this.tabs[0].id;

      this.switchTab(targetTabId);

      if (state.currentViewMode) {
        this.setViewMode(state.currentViewMode);
      }
      return true;
    }
    return false;
  }

  // --------------------------------------------------
  // Tab Management
  // --------------------------------------------------
  async initTabs() {
    const hasRestored = await this.restoreSessionState();
    if (hasRestored) return;

    const showStartup = localStorage.getItem('cross-notepad-show-welcome') !== 'false';
    this.createWelcomeTab();

    if (!showStartup) {
      this.createTab({ format: 'md' });
    }
  }

  getActiveTab() {
    return this.tabs.find(t => t.id === this.activeTabId) || null;
  }

  createWelcomeTab() {
    const welcomeTab = {
      id: 'tab-welcome',
      title: 'Welcome',
      isWelcome: true,
      filePath: null,
      content: '',
      format: 'welcome',
      isDirty: false
    };

    this.tabs.push(welcomeTab);
    this.renderTabElement(welcomeTab);
    this.switchTab(welcomeTab.id);
  }

  createTab(options = {}) {
    const currentActiveTab = this.getActiveTab();
    if (currentActiveTab && !currentActiveTab.isWelcome) {
      currentActiveTab.content = this.dom.textarea.value;
      currentActiveTab.cursorPos = this.dom.textarea.selectionStart || 0;
      currentActiveTab.scrollTop = this.dom.textarea.scrollTop || 0;
    }

    const format = options.format || 'txt';
    const ext = format === 'rtf' ? '.rtf' : (format === 'md' ? '.md' : (format === 'vie' ? '.vie' : '.txt'));
    const id = options.id || ('tab-' + Date.now() + '-' + Math.floor(Math.random() * 1000));
    const title = options.title || `Untitled-${this.tabCounter++}${ext}`;

    const newTab = {
      id,
      title,
      isWelcome: false,
      filePath: options.filePath || null,
      content: options.content !== undefined ? options.content : '',
      format: options.format || (title.endsWith('.rtf') ? 'rtf' : (title.endsWith('.md') ? 'md' : (title.endsWith('.vie') ? 'vie' : 'txt'))),
      isDirty: !!options.isDirty,
      cursorPos: options.cursorPos || 0,
      scrollTop: options.scrollTop || 0
    };

    this.tabs.push(newTab);
    this.renderTabElement(newTab);
    this.switchTab(newTab.id);
    this.updateSidebarOpenEditors();
    this.scheduleSessionSave();
    return newTab;
  }

  getTabIconSvg(tab) {
    if (tab.isWelcome) {
      return `<svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none" class="tab-type-icon"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>`;
    }
    if (tab.format === 'vie' || tab.title.endsWith('.vie')) {
      return `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#c084fc" stroke-width="2" class="tab-type-icon"><polygon points="6 2 18 2 18 6 6 6"/><path d="m3 7 9 15 9-15"/></svg>`;
    }
    if (tab.format === 'rtf' || tab.title.endsWith('.rtf')) {
      return `<span style="color:#38bdf8;font-weight:bold;font-size:10px;" class="tab-type-icon">RTF</span>`;
    }
    if (tab.format === 'md' || tab.title.endsWith('.md')) {
      return `<svg viewBox="0 0 32 32" width="12" height="12" fill="none" class="tab-type-icon"><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M27 7H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h22a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 20v-8l-4 4-4-4v8M19 16.5l3.5 3.5 3.5-3.5M22.5 20v-9"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" class="tab-type-icon"><path d="M18.4,0H4v9h2V2h10v6h6v14H4v2h20V5.6L18.4,0z M18,2.4L21.6,6H18V2.4z"/><path d="M6,14H4v6H2v-6H0v-2h2h2h2V14z M20,12h-2h-2h-2v2h2v6h2v-6h2V12z M13.6,20L11,15.8l2.4-3.8h-2.2l-1.3,2.1L8.6,12H6.4 l2.4,3.8L6.2,20h2.2l1.5-2.4l1.5,2.4H13.6z"/></svg>`;
  }

  renderTabElement(tab) {
    const tabEl = document.createElement('div');
    tabEl.className = 'tab-item' + (tab.isDirty ? ' is-dirty' : '') + (tab.isWelcome ? ' is-welcome-tab' : '');
    tabEl.id = tab.id;
    tabEl.innerHTML = `
      <span class="tab-dirty-indicator"></span>
      ${this.getTabIconSvg(tab)}
      <span class="tab-title" title="${this.escapeHtml(tab.filePath || tab.title)}">${this.escapeHtml(tab.title)}</span>
      <button class="tab-close-btn" title="Close Tab (Ctrl+W)">
        <svg viewBox="0 0 24 24" width="10" height="10" stroke="currentColor" stroke-width="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    `;

    tabEl.addEventListener('click', (e) => {
      if (e.target.closest('.tab-close-btn')) {
        e.stopPropagation();
        this.closeTab(tab.id);
      } else {
        this.switchTab(tab.id);
      }
    });

    this.dom.tabsList.appendChild(tabEl);
  }

  updateTabElement(tab) {
    const tabEl = document.getElementById(tab.id);
    if (!tabEl) return;
    tabEl.classList.toggle('is-dirty', !!tab.isDirty);
    const titleEl = tabEl.querySelector('.tab-title');
    if (titleEl) {
      titleEl.textContent = tab.title;
      titleEl.title = tab.filePath || tab.title;
    }
  }

  switchTab(tabId) {
    const currentActiveTab = this.getActiveTab();
    if (currentActiveTab && !currentActiveTab.isWelcome) {
      currentActiveTab.content = this.dom.textarea.value;
      currentActiveTab.cursorPos = this.dom.textarea.selectionStart || 0;
      currentActiveTab.scrollTop = this.dom.textarea.scrollTop || 0;
    }

    const targetTab = this.tabs.find(t => t.id === tabId);
    if (!targetTab) return;

    this.activeTabId = tabId;

    this.dom.tabsList.querySelectorAll('.tab-item').forEach(el => {
      el.classList.toggle('active', el.id === tabId);
    });

    if (targetTab.isWelcome) {
      this.showWelcomeScreen();
      this.scheduleSessionSave();
      return;
    }

    this.hideWelcomeScreen();

    this.dom.textarea.value = targetTab.content !== undefined ? targetTab.content : '';
    if (typeof targetTab.cursorPos === 'number') {
      try {
        this.dom.textarea.selectionStart = targetTab.cursorPos;
        this.dom.textarea.selectionEnd = targetTab.cursorPos;
      } catch (e) {}
    }
    if (typeof targetTab.scrollTop === 'number') {
      try {
        this.dom.textarea.scrollTop = targetTab.scrollTop;
      } catch (e) {}
    }

    this.editor.updateLineNumbers();
    this.editor.updateStats();
    this.editor.updateTheme(localStorage.getItem('cross-notepad-theme') || 'dark');

    this.updateFormatBadgeUI(targetTab.format);
    this.updateFormatToolbar(targetTab.format);
    this.updateSaveStatus(targetTab.isDirty ? 'Unsaved' : 'Saved');

    this.updateMarkdownPreview();
    this.updateBreadcrumbs();
    this.updateSidebarOpenEditors();
    this.updateDocumentOutline();
    this.scheduleSessionSave();
  }

  closeTab(tabId) {
    const tabIndex = this.tabs.findIndex(t => t.id === tabId);
    if (tabIndex === -1) return;

    const tab = this.tabs[tabIndex];
    if (tab.isDirty && !this.isElectron) {
      const confirmClose = confirm(`"${tab.title}" has unsaved changes. Close anyway?`);
      if (!confirmClose) return;
    }

    const tabEl = document.getElementById(tab.id);
    if (tabEl) tabEl.remove();

    this.tabs.splice(tabIndex, 1);

    if (this.tabs.length === 0) {
      this.createWelcomeTab();
    } else if (this.activeTabId === tabId) {
      const nextTab = this.tabs[Math.max(0, tabIndex - 1)];
      this.switchTab(nextTab.id);
    }
    this.updateSidebarOpenEditors();
    this.scheduleSessionSave();
  }

  // --------------------------------------------------
  // File I/O & Formatting
  // --------------------------------------------------
  async openFile() {
    if (!this.isElectron) return;
    try {
      const res = await window.electronAPI.openFile();
      if (res && res.path) {
        this.loadFileIntoTab(res.name, res.path, res.content);
      }
    } catch (e) {
      alert('Error opening file: ' + e.message);
    }
  }

  loadFileIntoTab(fileName, filePath, content) {
    const existingTab = this.tabs.find(t => t.filePath === filePath);
    if (existingTab) {
      this.switchTab(existingTab.id);
      return;
    }

    let format = 'txt';
    const lowerName = (fileName || '').toLowerCase();
    if (lowerName.endsWith('.md') || lowerName.endsWith('.markdown')) format = 'md';
    else if (lowerName.endsWith('.vie')) format = 'vie';
    else if (lowerName.endsWith('.rtf')) format = 'rtf';

    const newTab = this.createTab({
      title: fileName,
      filePath: filePath,
      content: content,
      format: format,
      isDirty: false
    });

    if (filePath) {
      this.addRecentFile(filePath, fileName);
    }
  }

  async saveFile(isSaveAs = false) {
    const tab = this.getActiveTab();
    if (!tab || tab.isWelcome) return;

    tab.content = this.dom.textarea.value;

    if (this.isElectron) {
      try {
        let targetPath = tab.filePath;
        if (!targetPath || isSaveAs) {
          targetPath = await window.electronAPI.saveFileAs({
            defaultName: tab.title,
            defaultPath: tab.filePath,
            extension: tab.format
          });
        }

        if (targetPath) {
          await window.electronAPI.saveFile({ filePath: targetPath, content: tab.content });
          tab.filePath = targetPath;
          tab.title = targetPath.split(/[\\/]/).pop();
          tab.isDirty = false;

          let format = 'txt';
          const lowerName = tab.title.toLowerCase();
          if (lowerName.endsWith('.md')) format = 'md';
          else if (lowerName.endsWith('.vie')) format = 'vie';
          else if (lowerName.endsWith('.rtf')) format = 'rtf';
          tab.format = format;

          this.updateTabElement(tab);
          this.updateFormatBadgeUI(tab.format);
          this.updateFormatToolbar(tab.format);
          this.updateSaveStatus('Saved');
          this.addRecentFile(tab.filePath, tab.title);
          this.updateBreadcrumbs();
          this.updateSidebarOpenEditors();
          this.scheduleSessionSave();
        }
      } catch (err) {
        alert('Failed to save file: ' + err.message);
      }
    } else {
      // Browser download fallback
      const blob = new Blob([tab.content], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = tab.title || 'untitled.txt';
      a.click();
      tab.isDirty = false;
      this.updateTabElement(tab);
      this.updateSaveStatus('Saved');
    }
  }

  toggleFormat() {
    const tab = this.getActiveTab();
    if (!tab || tab.isWelcome) return;

    const formats = ['txt', 'md', 'vie', 'rtf'];
    const currentIdx = formats.indexOf(tab.format);
    const nextFormat = formats[(currentIdx + 1) % formats.length];
    tab.format = nextFormat;

    const extMap = { txt: '.txt', md: '.md', vie: '.vie', rtf: '.rtf' };
    const baseName = tab.title.replace(/\.(txt|md|markdown|vie|rtf)$/i, '');
    tab.title = `${baseName}${extMap[nextFormat]}`;

    this.updateTabElement(tab);
    this.updateFormatBadgeUI(nextFormat);
    this.updateFormatToolbar(nextFormat);
    this.updateMarkdownPreview();
    this.updateBreadcrumbs();
    this.updateSidebarOpenEditors();
    this.updateDocumentOutline();
    this.scheduleSessionSave();
  }

  updateFormatBadgeUI(format) {
    if (!this.dom.fileFormatLabel) return;
    const badge = this.dom.formatBadge;

    if (format === 'welcome') {
      this.dom.fileFormatLabel.textContent = 'GET STARTED';
      if (badge) badge.className = 'status-badge format-badge';
      return;
    }

    if (format === 'md') {
      this.dom.fileFormatLabel.textContent = 'MARKDOWN (.md)';
      if (badge) badge.className = 'status-badge format-badge md-badge';
    } else if (format === 'vie') {
      this.dom.fileFormatLabel.textContent = 'VIE MARKUP (.vie)';
      if (badge) badge.className = 'status-badge format-badge vie-badge';
    } else if (format === 'rtf') {
      this.dom.fileFormatLabel.textContent = 'RICH TEXT (.rtf)';
      if (badge) badge.className = 'status-badge format-badge rtf-badge';
    } else {
      this.dom.fileFormatLabel.textContent = 'PLAIN TEXT (.txt)';
      if (badge) badge.className = 'status-badge format-badge';
    }
  }

  updateFormatToolbar(format) {
    if (this.dom.fmtToolbar) this.dom.fmtToolbar.style.display = 'none';
    if (this.dom.rtfToolbar) this.dom.rtfToolbar.style.display = 'none';
    if (this.dom.vieToolbar) this.dom.vieToolbar.style.display = 'none';

    if (this.dom.btnToggleFormatting) {
      if (format === 'rtf') {
        if (this.dom.rtfToolbar) this.dom.rtfToolbar.style.display = 'flex';
        this.dom.btnToggleFormatting.classList.add('active');
      } else if (format === 'vie') {
        if (this.dom.vieToolbar) this.dom.vieToolbar.style.display = 'flex';
        this.dom.btnToggleFormatting.classList.add('active');
      } else if (format === 'md') {
        if (this.dom.fmtToolbar) this.dom.fmtToolbar.style.display = 'flex';
        this.dom.btnToggleFormatting.classList.add('active');
      } else {
        this.dom.btnToggleFormatting.classList.remove('active');
      }
    }
  }

  updateSaveStatus(status) {
    if (this.dom.saveStatusDisplay) {
      this.dom.saveStatusDisplay.textContent = status || '';
    }
  }

  setViewMode(mode) {
    this.currentViewMode = mode;
    [this.dom.btnViewEditor, this.dom.btnViewSplit, this.dom.btnViewPreview].forEach(b => {
      if (b) b.classList.remove('active');
    });

    if (mode === 'split') {
      if (this.dom.btnViewSplit) this.dom.btnViewSplit.classList.add('active');
      this.dom.editorPane.classList.remove('hidden');
      this.dom.previewPane.classList.remove('hidden');
      this.dom.resizerDivider.classList.remove('hidden');
      this.updateMarkdownPreview();
    } else if (mode === 'preview') {
      if (this.dom.btnViewPreview) this.dom.btnViewPreview.classList.add('active');
      this.dom.editorPane.classList.add('hidden');
      this.dom.previewPane.classList.remove('hidden');
      this.dom.resizerDivider.classList.add('hidden');
      this.updateMarkdownPreview();
    } else {
      // Edit only
      if (this.dom.btnViewEditor) this.dom.btnViewEditor.classList.add('active');
      this.dom.editorPane.classList.remove('hidden');
      this.dom.previewPane.classList.add('hidden');
      this.dom.resizerDivider.classList.add('hidden');
    }
  }

  updateMarkdownPreview() {
    if (this.currentViewMode === 'edit' || !this.dom.previewContent) return;
    const tab = this.getActiveTab();
    if (!tab || tab.isWelcome) return;

    const content = this.dom.textarea.value;

    if (tab.format === 'vie') {
      if (typeof VieParser !== 'undefined' && VieParser.parse) {
        this.dom.previewContent.innerHTML = VieParser.parse(content);
      } else {
        this.dom.previewContent.innerHTML = MarkdownManager.render(content);
      }
    } else if (tab.format === 'rtf') {
      this.dom.previewContent.innerHTML = MarkdownManager.render(content);
    } else {
      this.dom.previewContent.innerHTML = MarkdownManager.render(content);
    }
  }

  // --------------------------------------------------
  // Activity Bar & Sidebar Navigation
  // --------------------------------------------------
  initActivityBar() {
    const activityButtons = {
      explorer: document.getElementById('activity-btn-explorer'),
      outline: document.getElementById('activity-btn-outline'),
      unicode: document.getElementById('activity-btn-unicode'),
      settings: document.getElementById('activity-btn-settings')
    };

    const sidebarViews = {
      explorer: document.getElementById('sidebar-view-explorer'),
      outline: document.getElementById('sidebar-view-outline'),
      unicode: document.getElementById('sidebar-view-unicode'),
      settings: document.getElementById('sidebar-view-settings')
    };

    const sidebarTitle = document.getElementById('sidebar-title');
    const primarySidebar = document.getElementById('primary-sidebar');
    const btnCollapseSidebar = document.getElementById('btn-collapse-sidebar');

    let currentView = 'explorer';

    const switchSidebarView = (viewName) => {
      const isCollapsed = !primarySidebar || primarySidebar.classList.contains('collapsed');
      const isSameView = currentView === viewName;

      // If already open and clicked the active button -> close / collapse
      if (!isCollapsed && isSameView) {
        primarySidebar.classList.add('collapsed');
        Object.values(activityButtons).forEach(btn => btn && btn.classList.remove('active'));
        return;
      }

      // Open and activate
      if (primarySidebar) primarySidebar.classList.remove('collapsed');
      currentView = viewName;

      Object.entries(activityButtons).forEach(([name, btn]) => {
        if (btn) btn.classList.toggle('active', name === viewName);
      });

      Object.entries(sidebarViews).forEach(([name, view]) => {
        if (view) view.classList.toggle('hidden', name !== viewName);
      });

      if (sidebarTitle) {
        if (viewName === 'outline') {
          sidebarTitle.textContent = 'OUTLINE';
        } else if (viewName === 'unicode') {
          sidebarTitle.textContent = 'UNICODE SYMBOLS';
        } else if (viewName === 'settings') {
          sidebarTitle.textContent = 'SETTINGS & ACCENTS';
        } else {
          sidebarTitle.textContent = 'EXPLORER';
        }
      }

      if (viewName === 'outline') {
        this.updateDocumentOutline();
      } else if (viewName === 'explorer') {
        this.updateSidebarOpenEditors();
        this.renderRecentFiles();
      }
    };

    Object.entries(activityButtons).forEach(([name, btn]) => {
      if (btn) {
        btn.addEventListener('click', () => switchSidebarView(name));
      }
    });

    if (btnCollapseSidebar && primarySidebar) {
      btnCollapseSidebar.addEventListener('click', () => {
        primarySidebar.classList.add('collapsed');
        Object.values(activityButtons).forEach(btn => btn && btn.classList.remove('active'));
      });
    }

    // Sidebar Section Collapsing
    const secOpened = document.getElementById('sec-header-opened');
    const secRecent = document.getElementById('sec-header-recent');
    if (secOpened) {
      secOpened.addEventListener('click', () => {
        secOpened.closest('.sidebar-section').classList.toggle('collapsed');
      });
    }
    if (secRecent) {
      secRecent.addEventListener('click', (e) => {
        if (!e.target.closest('#btn-sidebar-clear-recent')) {
          secRecent.closest('.sidebar-section').classList.toggle('collapsed');
        }
      });
    }

    const btnClearRecent = document.getElementById('btn-sidebar-clear-recent');
    if (btnClearRecent) {
      btnClearRecent.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearRecentFiles();
      });
    }

    // Sidebar Header Actions
    const sidebarActionNew = document.getElementById('sidebar-action-new');
    const sidebarActionOpen = document.getElementById('sidebar-action-open');
    if (sidebarActionNew) sidebarActionNew.addEventListener('click', () => this.createTab());
    if (sidebarActionOpen) sidebarActionOpen.addEventListener('click', () => this.openFile());

    // Sidebar Resizer Dragging
    const resizer = document.getElementById('sidebar-resizer');
    if (resizer && primarySidebar) {
      let isResizing = false;
      resizer.addEventListener('mousedown', (e) => {
        isResizing = true;
        resizer.classList.add('resizing');
        document.body.style.cursor = 'col-resize';
        e.preventDefault();
      });

      window.addEventListener('mousemove', (e) => {
        if (!isResizing) return;
        const newWidth = Math.max(160, Math.min(500, e.clientX - 48));
        primarySidebar.style.width = newWidth + 'px';
      });

      window.addEventListener('mouseup', () => {
        if (isResizing) {
          isResizing = false;
          resizer.classList.remove('resizing');
          document.body.style.cursor = '';
        }
      });
    }

    this.initSidebarUnicode();
    this.initSidebarSettings();
  }

  initSidebarUnicode() {
    const grid = document.getElementById('sidebar-unicode-grid');
    const search = document.getElementById('sidebar-unicode-search');
    const btnFull = document.getElementById('btn-open-full-unicode');

    if (btnFull) {
      btnFull.addEventListener('click', () => this.openUnicodeModal());
    }

    if (!grid) return;

    const commonSymbols = [
      '→', '←', '↑', '↓', '↔', '⇒', '⇐', '⇑', '⇓', '⇔',
      '★', '☆', '✦', '✧', '✓', '✔', '✕', '✖', '●', '○',
      '■', '□', '◆', '◇', '▲', '▼', '►', '◄', '░', '█',
      '±', '×', '÷', '≠', '≈', '≤', '≥', '∞', '∑', '√',
      'π', 'Ω', 'α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'σ',
      '€', '$', '£', '¥', '₹', '¢', '©', '®', '™', '§',
      '①', '②', '③', '④', '⑤', '❶', '❷', '❸', '❹', '❺',
      '♠', '♣', '♥', '♦', '♪', '♫', '⚡', '🔥', '💡', '🚀'
    ];

    const renderGrid = (symbols) => {
      grid.innerHTML = '';
      symbols.forEach(sym => {
        const tile = document.createElement('div');
        tile.className = 'sidebar-unicode-tile';
        tile.textContent = sym;
        tile.title = `Insert ${sym}`;
        tile.addEventListener('click', () => {
          this.editor.insertAtCursor(sym);
          this.editor.textarea.focus();
        });
        grid.appendChild(tile);
      });
    };

    renderGrid(commonSymbols);

    if (search) {
      search.addEventListener('input', () => {
        const q = search.value.toLowerCase().trim();
        if (!q) {
          renderGrid(commonSymbols);
        } else {
          renderGrid(commonSymbols.filter(s => s.toLowerCase().includes(q)));
        }
      });
    }

    const cats = document.getElementById('sidebar-unicode-cats');
    if (cats) {
      cats.querySelectorAll('.cat-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          cats.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
          pill.classList.add('active');
          const cat = pill.getAttribute('data-cat');
          if (cat === 'all') {
            renderGrid(commonSymbols);
          } else if (cat === 'arrows') {
            renderGrid(['→', '←', '↑', '↓', '↔', '⇒', '⇐', '⇑', '⇓', '⇔', '↗', '↘', '↙', '↖']);
          } else if (cat === 'math') {
            renderGrid(['±', '×', '÷', '≠', '≈', '≤', '≥', '∞', '∑', '√', '∫', '∂', '∇', '∈', '∉', '⊂', '⊆']);
          } else if (cat === 'greek') {
            renderGrid(['α', 'β', 'γ', 'δ', 'ε', 'θ', 'λ', 'μ', 'π', 'σ', 'τ', 'φ', 'ψ', 'ω', 'Ω', 'Δ', 'Σ']);
          } else if (cat === 'currency') {
            renderGrid(['$', '€', '£', '¥', '₹', '₽', '₩', '¢', '₿', '₫', '₴']);
          } else if (cat === 'box') {
            renderGrid(['■', '□', '◆', '◇', '▲', '▼', '►', '◄', '░', '▒', '▓', '█']);
          } else if (cat === 'dingbats') {
            renderGrid(['★', '☆', '✦', '✧', '✓', '✔', '✕', '✖', '●', '○', '♠', '♣', '♥', '♦', '♪', '♫', '⚡', '🔥', '💡', '🚀']);
          }
        });
      });
    }
  }

  initSidebarSettings() {
    const themeGrid = document.getElementById('sidebar-theme-grid');
    if (themeGrid) {
      themeGrid.querySelectorAll('.theme-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const themeVal = btn.getAttribute('data-theme-val');
          this.setTheme(themeVal);
          themeGrid.querySelectorAll('.theme-pick-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
        });
      });
    }

    const fontSlider = document.getElementById('sidebar-fontsize-slider');
    const fontVal = document.getElementById('sidebar-fontsize-val');
    if (fontSlider) {
      fontSlider.value = this.editor ? this.editor.fontSize : 16;
      if (fontVal) fontVal.textContent = `${fontSlider.value}px`;
      fontSlider.addEventListener('input', () => {
        const size = parseInt(fontSlider.value, 10);
        if (fontVal) fontVal.textContent = `${size}px`;
        if (this.editor) this.editor.setFontSize(size);
      });
    }

    // Caret Controls in Sidebar
    const sidebarRainbowCaret = document.getElementById('sidebar-rainbow-caret');
    if (sidebarRainbowCaret) {
      sidebarRainbowCaret.checked = this.editor ? this.editor.rainbowCaretEnabled : false;
      sidebarRainbowCaret.addEventListener('change', () => {
        const enabled = sidebarRainbowCaret.checked;
        if (this.editor) this.editor.setRainbowCaretEnabled(enabled);
        if (this.dom.settingRainbowCaret) this.dom.settingRainbowCaret.checked = enabled;
      });
    }

    const sidebarShowCaretStatus = document.getElementById('sidebar-show-caret-status');
    if (sidebarShowCaretStatus) {
      sidebarShowCaretStatus.checked = this.editor ? this.editor.showCaretInStatusBar : false;
      sidebarShowCaretStatus.addEventListener('change', () => {
        const show = sidebarShowCaretStatus.checked;
        if (this.editor) this.editor.setShowCaretInStatusBar(show);
        if (this.dom.settingShowCaretStatus) this.dom.settingShowCaretStatus.checked = show;
      });
    }

    const accentPicker = document.getElementById('sidebar-accent-picker');
    const hexInput = document.getElementById('sidebar-custom-hex-picker');
    const hexText = document.getElementById('sidebar-custom-hex-text');

    if (accentPicker) {
      accentPicker.querySelectorAll('.accent-color-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
          const color = swatch.getAttribute('data-color');
          this.setAccentColor(color);
        });
      });
    }

    if (hexInput) {
      hexInput.addEventListener('input', (e) => {
        this.setAccentColor(e.target.value);
      });
    }
    if (hexText) {
      hexText.addEventListener('change', (e) => {
        if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
          this.setAccentColor(e.target.value);
        }
      });
    }
  }

  updateBreadcrumbs() {
    const tab = this.getActiveTab();
    const breadcrumbFilename = document.getElementById('breadcrumb-filename');
    const breadcrumbPath = document.getElementById('breadcrumb-path');
    if (!breadcrumbFilename || !breadcrumbPath) return;

    if (!tab || tab.isWelcome) {
      breadcrumbFilename.textContent = 'Welcome';
      return;
    }

    const title = tab.title || 'untitled.txt';
    breadcrumbFilename.textContent = title;

    if (tab.filePath) {
      const parts = tab.filePath.replace(/\\/g, '/').split('/').filter(Boolean);
      if (parts.length > 1) {
        const folder = parts[parts.length - 2];
        breadcrumbPath.innerHTML = `
          <span class="breadcrumb-item"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg> ${this.escapeHtml(folder)}</span>
          <span class="breadcrumb-separator">/</span>
          <span class="breadcrumb-item active" id="breadcrumb-filename">${this.escapeHtml(title)}</span>
        `;
        return;
      }
    }

    breadcrumbPath.innerHTML = `
      <span class="breadcrumb-item"><svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg> workspace</span>
      <span class="breadcrumb-separator">/</span>
      <span class="breadcrumb-item active" id="breadcrumb-filename">${this.escapeHtml(title)}</span>
    `;
  }

  updateSidebarOpenEditors() {
    const container = document.getElementById('sidebar-open-editors-list');
    if (!container) return;

    container.innerHTML = '';
    this.tabs.forEach(tab => {
      if (tab.isWelcome) return;
      const item = document.createElement('div');
      item.className = 'sidebar-tree-item' + (tab.id === this.activeTabId ? ' active' : '');

      let iconSvg = `<svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path></svg>`;
      if (tab.format === 'md') {
        iconSvg = `<svg viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="2" fill="none"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"></path></svg>`;
      } else if (tab.format === 'vie') {
        iconSvg = `<span style="color:#c084fc;font-weight:bold;font-size:10px;">VIE</span>`;
      } else if (tab.format === 'rtf') {
        iconSvg = `<span style="color:#38bdf8;font-weight:bold;font-size:10px;">RTF</span>`;
      }

      item.innerHTML = `
        <span class="tree-item-icon">${iconSvg}</span>
        <span class="tree-item-title">${this.escapeHtml(tab.title || 'untitled')}</span>
        ${tab.isDirty ? '<span class="tab-dirty-indicator" style="opacity:1;"></span>' : ''}
        <button class="tree-item-close" title="Close"><svg viewBox="0 0 24 24" width="11" height="11" stroke="currentColor" stroke-width="2" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
      `;

      item.addEventListener('click', (e) => {
        if (e.target.closest('.tree-item-close')) {
          e.stopPropagation();
          this.closeTab(tab.id);
        } else {
          this.switchTab(tab.id);
        }
      });

      container.appendChild(item);
    });
  }

  updateDocumentOutline() {
    const container = document.getElementById('outline-tree-list');
    if (!container) return;

    const tab = this.getActiveTab();
    if (!tab || tab.isWelcome || !this.dom.textarea) {
      container.innerHTML = `<div class="sidebar-empty-msg">Open a Markdown or Vie document with headings to see outline</div>`;
      return;
    }

    const lines = this.dom.textarea.value.split('\n');
    const headings = [];

    lines.forEach((line, lineIdx) => {
      const trimmed = line.trim();
      if (tab.format === 'md') {
        const match = trimmed.match(/^(#{1,4})\s+(.+)$/);
        if (match) {
          headings.push({ level: match[1].length, text: match[2], line: lineIdx });
        }
      } else if (tab.format === 'vie') {
        if (trimmed.startsWith('(*) ')) {
          headings.push({ level: 1, text: trimmed.slice(4), line: lineIdx });
        } else {
          const match = trimmed.match(/^(\*{1,4})\s+(.+)$/);
          if (match) {
            headings.push({ level: match[1].length, text: match[2], line: lineIdx });
          }
        }
      }
    });

    if (headings.length === 0) {
      container.innerHTML = `<div class="sidebar-empty-msg">No headings found in document (add # or * headings)</div>`;
      return;
    }

    container.innerHTML = '';
    headings.forEach(h => {
      const item = document.createElement('div');
      item.className = `outline-item h${h.level}`;
      item.innerHTML = `<span style="opacity:0.6;font-size:10px;">H${h.level}</span> <span>${this.escapeHtml(h.text)}</span>`;
      item.addEventListener('click', () => {
        this.scrollToLine(h.line);
      });
      container.appendChild(item);
    });
  }

  scrollToLine(lineIdx) {
    if (!this.dom.textarea) return;
    const lines = this.dom.textarea.value.split('\n');
    let charPos = 0;
    for (let i = 0; i < lineIdx && i < lines.length; i++) {
      charPos += lines[i].length + 1;
    }
    this.dom.textarea.focus();
    this.dom.textarea.setSelectionRange(charPos, charPos);

    const lineHeight = this.editor ? this.editor.lineHeight : 24;
    this.dom.textarea.scrollTop = lineIdx * lineHeight;
  }

  // --------------------------------------------------
  // Event Listeners & Shortcuts
  // --------------------------------------------------
  initEventListeners() {
    if (this.dom.appBrand) {
      this.dom.appBrand.addEventListener('click', () => this.showWelcomeScreen());
    }

    if (this.dom.btnNewTab) this.dom.btnNewTab.addEventListener('click', () => this.createTab());
    if (this.dom.btnOpen) this.dom.btnOpen.addEventListener('click', () => this.openFile());
    if (this.dom.btnSave) this.dom.btnSave.addEventListener('click', () => this.saveFile(false));
    if (this.dom.btnSaveAs) this.dom.btnSaveAs.addEventListener('click', () => this.saveFile(true));

    if (this.dom.btnViewEditor) this.dom.btnViewEditor.addEventListener('click', () => this.setViewMode('edit'));
    if (this.dom.btnViewSplit) this.dom.btnViewSplit.addEventListener('click', () => this.setViewMode('split'));
    if (this.dom.btnViewPreview) this.dom.btnViewPreview.addEventListener('click', () => this.setViewMode('preview'));

    // Formatting Toolbar Toggle
    if (this.dom.btnToggleFormatting) {
      this.dom.btnToggleFormatting.addEventListener('click', () => {
        const tab = this.getActiveTab();
        const fmt = (tab && tab.format) || 'md';

        let activeToolbar = this.dom.fmtToolbar;
        if (fmt === 'vie') activeToolbar = this.dom.vieToolbar;
        else if (fmt === 'rtf') activeToolbar = this.dom.rtfToolbar;

        const isVisible = activeToolbar && activeToolbar.style.display !== 'none';
        if (isVisible) {
          if (this.dom.fmtToolbar) this.dom.fmtToolbar.style.display = 'none';
          if (this.dom.vieToolbar) this.dom.vieToolbar.style.display = 'none';
          if (this.dom.rtfToolbar) this.dom.rtfToolbar.style.display = 'none';
          this.dom.btnToggleFormatting.classList.remove('active');
        } else {
          this.updateFormatToolbar(fmt);
          this.dom.btnToggleFormatting.classList.add('active');
        }
      });
    }

    // Markdown Toolbar Action Buttons
    if (this.dom.fmtToolbar) {
      this.dom.fmtToolbar.querySelectorAll('.fmt-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const action = btn.getAttribute('data-action');
          this.editor.format(action);
          this.updateMarkdownPreview();
        });
      });

      if (this.dom.fmtHeadingSelect) {
        this.dom.fmtHeadingSelect.addEventListener('change', (e) => {
          if (e.target.value) {
            this.editor.format('heading', { prefix: e.target.value });
            this.updateMarkdownPreview();
            e.target.value = '';
          }
        });
      }
    }

    // RTF Toolbar Action Buttons
    if (this.dom.rtfToolbar) {
      this.dom.rtfToolbar.querySelectorAll('[data-rtf-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const action = btn.getAttribute('data-rtf-action');
          this.editor.formatRTF(action);
          this.updateMarkdownPreview();
        });
      });
    }

    // Vie Toolbar Action Buttons
    if (this.dom.vieToolbar) {
      this.dom.vieToolbar.querySelectorAll('[data-vie-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const action = btn.getAttribute('data-vie-action');
          this.editor.formatVIE(action);
          this.updateMarkdownPreview();
        });
      });

      if (this.dom.vieHeadingSelect) {
        this.dom.vieHeadingSelect.addEventListener('change', (e) => {
          if (e.target.value) {
            this.editor.formatVIE('heading', { prefix: e.target.value });
            this.updateMarkdownPreview();
            e.target.value = '';
          }
        });
      }

      if (this.dom.vieTaskSelect) {
        this.dom.vieTaskSelect.addEventListener('change', (e) => {
          if (e.target.value) {
            this.editor.formatVIE('task', { prefix: e.target.value });
            this.updateMarkdownPreview();
            e.target.value = '';
          }
        });
      }

      if (this.dom.vieBlockSelect) {
        this.dom.vieBlockSelect.addEventListener('change', (e) => {
          if (e.target.value) {
            this.editor.formatVIE(e.target.value);
            this.updateMarkdownPreview();
            e.target.value = '';
          }
        });
      }

      if (this.dom.vieInsertSelect) {
        this.dom.vieInsertSelect.addEventListener('change', (e) => {
          if (e.target.value) {
            this.editor.formatVIE(e.target.value);
            this.updateMarkdownPreview();
            e.target.value = '';
          }
        });
      }
    }

    if (this.dom.btnToggleWrap) {
      this.dom.btnToggleWrap.addEventListener('click', () => {
        const isWrap = this.editor.toggleWordWrap();
        this.dom.btnToggleWrap.classList.toggle('active', !isWrap);
      });
    }

    if (this.dom.btnToggleLinenums) {
      this.dom.btnToggleLinenums.addEventListener('click', () => {
        const show = this.editor.toggleLineNumbers();
        this.dom.btnToggleLinenums.classList.toggle('active', show);
      });
    }

    // Insert Date & Time button
    if (this.dom.btnInsertDateTime) {
      this.dom.btnInsertDateTime.addEventListener('click', () => {
        this.editor.insertDateTime();
      });
    }

    // Tools Menu Dropdown
    if (this.dom.btnToolsMenu && this.dom.toolsDropdown) {
      this.dom.btnToolsMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        this.dom.toolsDropdown.classList.toggle('hidden');
      });

      document.addEventListener('click', (e) => {
        if (!this.dom.toolsDropdown.contains(e.target) && e.target !== this.dom.btnToolsMenu) {
          this.dom.toolsDropdown.classList.add('hidden');
        }
      });

      this.dom.toolsDropdown.querySelectorAll('[data-tool-action]').forEach(btn => {
        btn.addEventListener('click', () => {
          const action = btn.getAttribute('data-tool-action');
          this.dom.toolsDropdown.classList.add('hidden');
          switch (action) {
            case 'case-upper': this.editor.transformCase('upper'); break;
            case 'case-lower': this.editor.transformCase('lower'); break;
            case 'case-title': this.editor.transformCase('title'); break;
            case 'case-sentence': this.editor.transformCase('sentence'); break;
            case 'duplicate-line': this.editor.duplicateLine(); break;
            case 'move-up': this.editor.moveLine('up'); break;
            case 'move-down': this.editor.moveLine('down'); break;
            case 'delete-line': this.editor.deleteCurrentLine(); break;
            case 'sort-lines': this.editor.sortLines(false); break;
            case 'sort-lines-desc': this.editor.sortLines(true); break;
            case 'clean-blank-lines': this.editor.removeEmptyLines(); break;
            case 'copy-all': this.editor.copyAllText(); break;
            case 'clear-all': this.editor.clearAll(); break;
          }
        });
      });
    }

    // Status bar clickable items
    if (this.dom.statusZoom) {
      this.dom.statusZoom.addEventListener('click', () => {
        this.editor.resetZoom();
        this.dom.statusZoom.textContent = '100%';
      });
    }

    if (this.dom.statusIndent) {
      this.dom.statusIndent.addEventListener('click', () => {
        const cur = this.dom.statusIndent.textContent;
        if (cur === 'Spaces: 2') {
          this.dom.statusIndent.textContent = 'Spaces: 4';
        } else if (cur === 'Spaces: 4') {
          this.dom.statusIndent.textContent = 'Tabs';
        } else {
          this.dom.statusIndent.textContent = 'Spaces: 2';
        }
      });
    }

    if (this.dom.statusEol) {
      this.dom.statusEol.addEventListener('click', () => {
        const cur = this.dom.statusEol.textContent;
        this.dom.statusEol.textContent = (cur === 'CRLF') ? 'LF' : 'CRLF';
      });
    }

    // Find & Replace
    if (this.dom.btnFindToggle) this.dom.btnFindToggle.addEventListener('click', () => this.toggleFindBar());
    if (this.dom.btnCloseFind) this.dom.btnCloseFind.addEventListener('click', () => this.dom.findReplaceBar.classList.add('hidden'));

    if (this.dom.findInput) {
      this.dom.findInput.addEventListener('input', () => this.executeFind());
      this.dom.findInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          if (e.shiftKey) {
            const res = this.editor.findPrev();
            this.updateMatchCount(res);
          } else {
            const res = this.editor.findNext();
            this.updateMatchCount(res);
          }
        } else if (e.key === 'Escape') {
          this.dom.findReplaceBar.classList.add('hidden');
        }
      });
    }

    if (this.dom.btnFindNext) {
      this.dom.btnFindNext.addEventListener('click', () => {
        const res = this.editor.findNext();
        this.updateMatchCount(res);
      });
    }

    if (this.dom.btnFindPrev) {
      this.dom.btnFindPrev.addEventListener('click', () => {
        const res = this.editor.findPrev();
        this.updateMatchCount(res);
      });
    }

    if (this.dom.btnMatchCase) {
      this.dom.btnMatchCase.addEventListener('click', () => {
        this.dom.btnMatchCase.classList.toggle('active');
        this.executeFind();
      });
    }

    if (this.dom.btnRegex) {
      this.dom.btnRegex.addEventListener('click', () => {
        this.dom.btnRegex.classList.toggle('active');
        this.executeFind();
      });
    }

    if (this.dom.btnReplace) {
      this.dom.btnReplace.addEventListener('click', () => {
        this.editor.replaceOne(this.dom.replaceInput.value);
        this.executeFind();
      });
    }

    if (this.dom.btnReplaceAll) {
      this.dom.btnReplaceAll.addEventListener('click', () => {
        this.editor.replaceAll(
          this.dom.findInput.value,
          this.dom.replaceInput.value,
          {
            matchCase: this.dom.btnMatchCase.classList.contains('active'),
            isRegex: this.dom.btnRegex.classList.contains('active')
          }
        );
        this.executeFind();
      });
    }

    // Help Modal
    if (this.dom.btnHelpModal) this.dom.btnHelpModal.addEventListener('click', () => this.dom.modalHelp.showModal());
    if (this.dom.btnCloseHelp) this.dom.btnCloseHelp.addEventListener('click', () => this.dom.modalHelp.close());

    // Copy HTML & Export
    if (this.dom.btnCopyHtml) {
      this.dom.btnCopyHtml.addEventListener('click', () => {
        const rendered = MarkdownManager.render(this.dom.textarea.value);
        navigator.clipboard.writeText(rendered).then(() => {
          alert('Rendered HTML copied to clipboard.');
        });
      });
    }

    if (this.dom.btnExportMd) {
      this.dom.btnExportMd.addEventListener('click', () => {
        window.print();
      });
    }

    if (this.dom.formatBadge) {
      this.dom.formatBadge.addEventListener('click', () => this.toggleFormat());
    }

    window.addEventListener('beforeunload', () => {
      this.persistSessionStateSync();
    });
  }

  toggleFindBar(openReplace = false) {
    const isHidden = this.dom.findReplaceBar.classList.contains('hidden');
    if (isHidden) {
      this.dom.findReplaceBar.classList.remove('hidden');
      const selected = this.dom.textarea.value.substring(
        this.dom.textarea.selectionStart,
        this.dom.textarea.selectionEnd
      );
      if (selected && !selected.includes('\n')) {
        this.dom.findInput.value = selected;
      }
      this.dom.findInput.focus();
      this.dom.findInput.select();
      this.executeFind();
    } else {
      if (openReplace) {
        this.dom.replaceInput.focus();
        this.dom.replaceInput.select();
      } else {
        this.dom.findReplaceBar.classList.add('hidden');
      }
    }
  }

  executeFind() {
    const query = this.dom.findInput.value;
    const matchCase = this.dom.btnMatchCase.classList.contains('active');
    const isRegex = this.dom.btnRegex.classList.contains('active');
    const res = this.editor.find(query, { matchCase, isRegex });
    this.updateMatchCount(res);
  }

  updateMatchCount(res) {
    if (res.count === 0) {
      this.dom.matchCount.textContent = '0 of 0';
    } else {
      this.dom.matchCount.textContent = `${res.index + 1} of ${res.count}`;
    }
  }

  initShortcuts() {
    window.addEventListener('keydown', (e) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      const key = (e.key || '').toLowerCase();
      const code = e.code || '';

      if (e.key === 'F5') {
        e.preventDefault();
        this.editor.insertDateTime();
        return;
      }

      if (isCtrl && e.shiftKey && (code === 'KeyE' || key === 'e')) {
        e.preventDefault();
        const primarySidebar = document.getElementById('primary-sidebar');
        const explorerBtn = document.getElementById('activity-btn-explorer');
        if (primarySidebar) {
          if (primarySidebar.classList.contains('collapsed')) {
            if (explorerBtn) explorerBtn.click();
          } else {
            primarySidebar.classList.add('collapsed');
            document.querySelectorAll('.activity-btn').forEach(b => b.classList.remove('active'));
          }
        }
        return;
      }

      if (isCtrl && e.shiftKey && key === 'n') {
        e.preventDefault();
        this.createTab({ format: 'rtf' });
      } else if (isCtrl && key === 'n') {
        e.preventDefault();
        this.createTab();
      } else if (isCtrl && key === 'o') {
        e.preventDefault();
        this.openFile();
      } else if (isCtrl && e.shiftKey && key === 's') {
        e.preventDefault();
        this.saveFile(true);
      } else if (isCtrl && key === 's') {
        e.preventDefault();
        this.saveFile(false);
      } else if (isCtrl && key === 'w') {
        e.preventDefault();
        if (this.activeTabId) this.closeTab(this.activeTabId);
      } else if (isCtrl && key === 'p') {
        e.preventDefault();
        this.setViewMode(this.currentViewMode === 'split' ? 'edit' : 'split');
      } else if (isCtrl && key === 'u') {
        e.preventDefault();
        this.openUnicodeModal();
      } else if (isCtrl && (key === ',' || key === '<')) {
        e.preventDefault();
        this.openSettingsModal();
      } else if (isCtrl && key === 'f') {
        e.preventDefault();
        this.toggleFindBar(false);
      } else if (isCtrl && key === 'h') {
        e.preventDefault();
        this.toggleFindBar(true);
      } else if (e.key === 'F5') {
        e.preventDefault();
        this.editor.format('datetime');
      } else if (e.altKey && key === 'z') {
        e.preventDefault();
        const isWrap = this.editor.toggleWordWrap();
        this.dom.btnToggleWrap.classList.toggle('active', !isWrap);
      } else if (e.altKey && key === 'l') {
        e.preventDefault();
        const show = this.editor.toggleLineNumbers();
        this.dom.btnToggleLinenums.classList.toggle('active', show);
      } else if (isCtrl && key === 'b') {
        e.preventDefault();
        this.editor.format('bold');
      } else if (isCtrl && key === 'i') {
        e.preventDefault();
        this.editor.format('italic');
      } else if (isCtrl && (key === '=' || key === '+' || code === 'Equal' || code === 'NumpadAdd')) {
        e.preventDefault();
        this.editor.zoomIn();
      } else if (isCtrl && (key === '-' || key === '_' || code === 'Minus' || code === 'NumpadSubtract')) {
        e.preventDefault();
        this.editor.zoomOut();
      } else if (isCtrl && (key === '0' || code === 'Digit0' || code === 'Numpad0')) {
        e.preventDefault();
        this.editor.resetZoom();
      }
    }, true);
  }

  initFileDrop() {
    window.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
    });

    window.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const files = e.dataTransfer.files;
      if (files.length === 0) return;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (this.isElectron && file.path) {
          try {
            const res = await window.electronAPI.readFile(file.path);
            this.loadFileIntoTab(res.name || file.name, res.path || file.path, res.content);
          } catch (err) {
            console.error('Error reading dropped file:', err);
          }
        } else {
          const reader = new FileReader();
          reader.onload = (event) => {
            this.loadFileIntoTab(file.name, null, event.target.result);
          };
          reader.readAsText(file);
        }
      }
    });
  }

  initResizers() {
    const divider = this.dom.resizerDivider;
    const editorPane = this.dom.editorPane;
    const previewPane = this.dom.previewPane;

    if (!divider || !editorPane || !previewPane) return;

    let isDragging = false;

    divider.addEventListener('mousedown', (e) => {
      isDragging = true;
      divider.classList.add('dragging');
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const workspaceRect = this.dom.workspace.getBoundingClientRect();
      const totalWidth = workspaceRect.width;
      const mouseX = e.clientX - workspaceRect.left;
      const percentage = Math.max(20, Math.min(80, (mouseX / totalWidth) * 100));

      editorPane.style.flex = `0 0 ${percentage}%`;
      previewPane.style.flex = `0 0 ${100 - percentage}%`;
    });

    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        divider.classList.remove('dragging');
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    });
  }

  initElectronListeners() {
    window.electronAPI.onMenuNew(() => this.createTab());
    window.electronAPI.onMenuOpen(() => this.openFile());
    window.electronAPI.onMenuSave(() => this.saveFile(false));
    window.electronAPI.onMenuSaveAs(() => this.saveFile(true));
    window.electronAPI.onMenuCloseTab(() => {
      if (this.activeTabId) this.closeTab(this.activeTabId);
    });
    window.electronAPI.onMenuFind(() => this.toggleFindBar(false));
    window.electronAPI.onMenuReplace(() => this.toggleFindBar(true));
    window.electronAPI.onMenuInsertDateTime(() => this.editor.format('datetime'));
    window.electronAPI.onMenuTogglePreview(() => {
      this.setViewMode(this.currentViewMode === 'split' ? 'edit' : 'split');
    });
    window.electronAPI.onMenuToggleWrap(() => {
      const isWrap = this.editor.toggleWordWrap();
      this.dom.btnToggleWrap.classList.toggle('active', !isWrap);
    });
    window.electronAPI.onMenuToggleLineNumbers(() => {
      const show = this.editor.toggleLineNumbers();
      this.dom.btnToggleLinenums.classList.toggle('active', show);
    });
    window.electronAPI.onMenuHelpMarkdown(() => this.dom.modalHelp.showModal());
    window.electronAPI.onMenuShortcuts(() => this.dom.modalHelp.showModal());
    window.electronAPI.onMenuAbout(() => {
      alert('Cross Notepad v1.0.1\nSimple & Fast Studio Notepad for Windows and Linux.');
    });

    window.electronAPI.onFormatBold(() => this.editor.format('bold'));
    window.electronAPI.onFormatItalic(() => this.editor.format('italic'));
    window.electronAPI.onFormatCode(() => this.editor.format('code'));
    window.electronAPI.onFormatH1(() => this.editor.format('h1'));
    window.electronAPI.onFormatH2(() => this.editor.format('h2'));
    window.electronAPI.onFormatH3(() => this.editor.format('h3'));
    window.electronAPI.onFormatUl(() => this.editor.format('ul'));
    window.electronAPI.onFormatTask(() => this.editor.format('task'));

    window.electronAPI.onFileOpenedFromCLI((data) => {
      if (data) {
        this.loadFileIntoTab(data.name, data.path, data.content);
      }
    });
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.app = new CrossNotepadApp();
});
