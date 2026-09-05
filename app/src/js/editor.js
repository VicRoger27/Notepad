/**
 * Editor Logic: Shortcuts, Formatting, Line Numbers, Find & Replace, Document Statistics, and Rainbow Caret
 */
class EditorController {
  constructor(textarea, lineNumbersEl, statusBarEls) {
    this.textarea = textarea;
    this.lineNumbersEl = lineNumbersEl;
    this.statusBarEls = statusBarEls || {};
    this.findMatches = [];
    this.currentMatchIndex = -1;
    this.isWordWrap = true;
    this.showLineNumbers = true;
    const savedSize = parseInt(localStorage.getItem('cross-notepad-font-size') || '16', 10);
    this.fontSize = Math.max(16, savedSize || 16);
    this.lineHeight = Math.round(this.fontSize * 1.625);

    this.initEvents();
    this.applyFontSize();

    // Blinking Cursor (Caret) Settings
    this.rainbowCaretEnabled = localStorage.getItem('cross-notepad-rainbow-caret') === 'true'; // default false/closed
    this.showCaretInStatusBar = localStorage.getItem('cross-notepad-show-caret-status') === 'true'; // default false
    this.caretHueStep = parseInt(localStorage.getItem('cross-notepad-caret-step') || '10', 10); // default 10 deg
    this.staticCaretColor = localStorage.getItem('cross-notepad-static-caret') || '#38bdf8';

    this.initRainbowCaret();
    this.updateTheme(localStorage.getItem('cross-notepad-theme') || 'dark');
  }

  initRainbowCaret() {
    this.caretHue = 0;
    this.updateCaretColor();
    if (this.caretInterval) clearInterval(this.caretInterval);
    this.caretInterval = setInterval(() => {
      if (!this.rainbowCaretEnabled) return;
      this.caretHue = (this.caretHue + this.caretHueStep) % 360;
      this.updateCaretColor();
    }, 530);
  }

  setRainbowCaretEnabled(enabled) {
    this.rainbowCaretEnabled = !!enabled;
    localStorage.setItem('cross-notepad-rainbow-caret', this.rainbowCaretEnabled ? 'true' : 'false');
    this.updateCaretColor();
  }

  setShowCaretInStatusBar(show) {
    this.showCaretInStatusBar = !!show;
    localStorage.setItem('cross-notepad-show-caret-status', this.showCaretInStatusBar ? 'true' : 'false');
    if (this.statusBarEls.caretHueDisplay) {
      this.statusBarEls.caretHueDisplay.style.display = (this.showCaretInStatusBar && this.rainbowCaretEnabled) ? 'inline-flex' : 'none';
    }
  }

  setCaretHueStep(step) {
    this.caretHueStep = Math.max(1, Math.min(180, parseInt(step, 10) || 10));
    localStorage.setItem('cross-notepad-caret-step', this.caretHueStep.toString());
  }

  setStaticCaretColor(color) {
    this.staticCaretColor = color || '#38bdf8';
    localStorage.setItem('cross-notepad-static-caret', this.staticCaretColor);
    if (!this.rainbowCaretEnabled) {
      this.updateCaretColor();
    }
  }

  updateCaretColor() {
    let color;
    if (this.rainbowCaretEnabled) {
      color = `hsl(${this.caretHue}, 100%, 65%)`;
      if (this.statusBarEls.caretHueDisplay) {
        this.statusBarEls.caretHueDisplay.style.display = this.showCaretInStatusBar ? 'inline-flex' : 'none';
        this.statusBarEls.caretHueDisplay.innerHTML = `<span class="caret-indicator-dot" style="background:${color};color:${color};"></span><span>🌈 Caret: ${this.caretHue}°</span>`;
      }
    } else {
      color = this.staticCaretColor || '#38bdf8';
      if (this.statusBarEls.caretHueDisplay) {
        this.statusBarEls.caretHueDisplay.style.display = 'none';
      }
    }
    this.textarea.style.setProperty('caret-color', color, 'important');
    document.documentElement.style.setProperty('--dynamic-caret-color', color);
  }

  updateTheme(themeName) {
    if (themeName === 'light') {
      this.textarea.style.setProperty('color', '#0f172a', 'important');
      this.textarea.style.setProperty('-webkit-text-fill-color', '#0f172a', 'important');
      this.textarea.style.backgroundColor = '#ffffff';
    } else if (themeName === 'sepia') {
      this.textarea.style.setProperty('color', '#24170e', 'important');
      this.textarea.style.setProperty('-webkit-text-fill-color', '#24170e', 'important');
      this.textarea.style.backgroundColor = '#fbf7ee';
    } else if (themeName === 'nord') {
      this.textarea.style.setProperty('color', '#f8fafc', 'important');
      this.textarea.style.setProperty('-webkit-text-fill-color', '#f8fafc', 'important');
      this.textarea.style.backgroundColor = '#242933';
    } else {
      // dark default - softened high-contrast silver, regular weight
      this.textarea.style.setProperty('color', '#e2e8f0', 'important');
      this.textarea.style.setProperty('-webkit-text-fill-color', '#e2e8f0', 'important');
      this.textarea.style.setProperty('font-weight', '400', 'important');
      this.textarea.style.backgroundColor = '#141418';
    }
    this.updateCaretColor();
    this.updateLineNumbers();
  }

  applyFontSize() {
    this.lineHeight = Math.round(this.fontSize * 1.625);
    this.textarea.style.fontSize = `${this.fontSize}px`;
    this.textarea.style.lineHeight = `${this.lineHeight}px`;
    if (this.lineNumbersEl) {
      this.lineNumbersEl.style.fontSize = `${Math.max(12, this.fontSize - 2)}px`;
    }
    localStorage.setItem('cross-notepad-font-size', this.fontSize);
    this.updateLineNumbers();
  }

  zoomIn() {
    this.setFontSize(this.fontSize + 1);
  }

  zoomOut() {
    this.setFontSize(this.fontSize - 1);
  }

  resetZoom() {
    this.setFontSize(16);
  }

  setFontSize(size) {
    this.fontSize = Math.max(12, Math.min(36, size));
    this.applyFontSize();
  }

  initEvents() {
    this.textarea.addEventListener('input', () => {
      this.updateLineNumbers();
      this.updateStats();
    });

    this.textarea.addEventListener('keyup', () => {
      this.updateStats();
    });

    this.textarea.addEventListener('click', () => {
      this.updateStats();
    });

    this.textarea.addEventListener('select', () => {
      this.updateStats();
    });

    this.textarea.addEventListener('pointerup', () => {
      this.updateStats();
    });

    document.addEventListener('selectionchange', () => {
      if (document.activeElement === this.textarea) {
        this.updateStats();
      }
    });

    this.textarea.addEventListener('scroll', () => {
      if (this.lineNumbersEl) {
        this.lineNumbersEl.scrollTop = this.textarea.scrollTop;
      }
    });

    // Zoom on Ctrl+MouseWheel
    this.textarea.addEventListener('wheel', (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          this.zoomIn();
        } else {
          this.zoomOut();
        }
      }
    }, { passive: false });

    if (window.ResizeObserver) {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateLineNumbers();
      });
      this.resizeObserver.observe(this.textarea);
    } else {
      window.addEventListener('resize', () => this.updateLineNumbers());
    }

    // Smart key handling
    this.textarea.addEventListener('keydown', (e) => this.handleKeyDown(e));
  }

  handleKeyDown(e) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    // Tab key -> insert 2 spaces (or indent)
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!e.shiftKey) {
        // Simple insert 2 spaces
        this.insertTextAtCursor('  ');
      } else {
        // Shift+Tab -> Outdent line
        this.outdentLine();
      }
      return;
    }

    // Auto-closing quotes and brackets
    const pairs = {
      '(': ')',
      '[': ']',
      '{': '}',
      '"': '"',
      "'": "'",
      '`': '`'
    };

    if (pairs[e.key]) {
      const openChar = e.key;
      const closeChar = pairs[openChar];

      if (start !== end) {
        // Wrap selected text
        e.preventDefault();
        const selected = val.substring(start, end);
        const replacement = `${openChar}${selected}${closeChar}`;
        this.replaceSelection(replacement, start + 1, end + 1);
        return;
      } else if (openChar === closeChar && val.charAt(start) === closeChar) {
        // Skip over closing quote if already typed
        e.preventDefault();
        textarea.selectionStart = textarea.selectionEnd = start + 1;
        return;
      } else {
        // Auto-insert pair
        e.preventDefault();
        this.insertTextAtCursor(`${openChar}${closeChar}`);
        textarea.selectionStart = textarea.selectionEnd = start + 1;
        return;
      }
    }

    // Duplicate line: Alt+Shift+Down
    if (e.altKey && e.shiftKey && (e.key === 'ArrowDown' || e.code === 'ArrowDown')) {
      e.preventDefault();
      this.duplicateLine();
      return;
    }

    // Move line up: Alt+Up
    if (e.altKey && !e.shiftKey && (e.key === 'ArrowUp' || e.code === 'ArrowUp')) {
      e.preventDefault();
      this.moveLine('up');
      return;
    }

    // Move line down: Alt+Down
    if (e.altKey && !e.shiftKey && (e.key === 'ArrowDown' || e.code === 'ArrowDown')) {
      e.preventDefault();
      this.moveLine('down');
      return;
    }

    // Delete line: Ctrl+Shift+K
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      this.deleteCurrentLine();
      return;
    }

    // Enter key -> Smart list continuation & auto scroll
    if (e.key === 'Enter') {
      setTimeout(() => this.scrollToCursor(true), 10);
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      const currentLine = val.substring(lineStart, start);

      const taskMatch = currentLine.match(/^(\s*)([-*+]\s+\[[ x]\]\s+)/);
      const bulletMatch = currentLine.match(/^(\s*)([-*+]\s+)/);
      const numberMatch = currentLine.match(/^(\s*)(\d+)\.\s+/);

      if (taskMatch) {
        const indent = taskMatch[1];
        const prefix = taskMatch[2];
        const textAfterPrefix = currentLine.substring(indent.length + prefix.length).trim();
        if (textAfterPrefix === '') {
          e.preventDefault();
          this.setLineContent(lineStart, start, '');
          return;
        }
        e.preventDefault();
        this.insertTextAtCursor(`\n${indent}- [ ] `);
        return;
      } else if (bulletMatch && !currentLine.includes('[')) {
        const indent = bulletMatch[1];
        const prefix = bulletMatch[2];
        const textAfterPrefix = currentLine.substring(indent.length + prefix.length).trim();
        if (textAfterPrefix === '') {
          e.preventDefault();
          this.setLineContent(lineStart, start, '');
          return;
        }
        e.preventDefault();
        this.insertTextAtCursor(`\n${indent}${prefix}`);
        return;
      } else if (numberMatch) {
        const indent = numberMatch[1];
        const num = parseInt(numberMatch[0].trim(), 10);
        const prefixLen = numberMatch[0].length;
        const textAfterPrefix = currentLine.substring(prefixLen).trim();
        if (textAfterPrefix === '') {
          e.preventDefault();
          this.setLineContent(lineStart, start, '');
          return;
        }
        e.preventDefault();
        this.insertTextAtCursor(`\n${indent}${num + 1}. `);
        return;
      }
    }
  }

  scrollToCursor(center = true) {
    const textarea = this.textarea;
    if (!textarea) return;

    requestAnimationFrame(() => {
      const pos = textarea.selectionStart || 0;
      const textBefore = textarea.value.substring(0, pos);
      const paragraphs = textBefore.split('\n');
      const lh = this.lineHeight || 24;
      
      let visualLineIndex = 0;
      if (!this.isWordWrap) {
        visualLineIndex = Math.max(0, paragraphs.length - 1);
      } else {
        this.ensureMirrorEl();
        for (let i = 0; i < paragraphs.length - 1; i++) {
          const para = paragraphs[i];
          if (para.length > 0) {
            this.mirrorEl.textContent = para;
            visualLineIndex += Math.max(1, Math.round((this.mirrorEl.offsetHeight || lh) / lh));
          } else {
            visualLineIndex += 1;
          }
        }
        const lastPara = paragraphs[paragraphs.length - 1];
        if (lastPara.length > 0) {
          this.mirrorEl.textContent = lastPara;
          visualLineIndex += Math.max(0, Math.round((this.mirrorEl.offsetHeight || lh) / lh) - 1);
        }
      }

      const paddingTop = 12;
      const cursorY = paddingTop + (visualLineIndex * lh);
      const viewportHeight = textarea.clientHeight;

      if (center) {
        const targetScroll = Math.max(0, cursorY - (viewportHeight * 0.45));
        if (targetScroll > textarea.scrollTop || cursorY > textarea.scrollTop + (viewportHeight * 0.5)) {
          textarea.scrollTop = targetScroll;
        }
      } else {
        const currentScroll = textarea.scrollTop;
        if (cursorY < currentScroll + 30) {
          textarea.scrollTop = Math.max(0, cursorY - 30);
        } else if (cursorY > currentScroll + viewportHeight - 60) {
          textarea.scrollTop = cursorY - viewportHeight + 60;
        }
      }

      if (this.lineNumbersEl) {
        this.lineNumbersEl.scrollTop = textarea.scrollTop;
      }
    });
  }

  insertTextAtCursor(text) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    textarea.value = val.substring(0, start) + text + val.substring(end);
    textarea.selectionStart = textarea.selectionEnd = start + text.length;
    this.updateLineNumbers();
    this.updateStats();
    if (text.includes('\n')) {
      this.scrollToCursor(true);
    }
    textarea.dispatchEvent(new Event('input'));
  }

  replaceSelection(replacement, newStart, newEnd) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    textarea.value = val.substring(0, start) + replacement + val.substring(end);
    textarea.selectionStart = newStart !== undefined ? newStart : start + replacement.length;
    textarea.selectionEnd = newEnd !== undefined ? newEnd : start + replacement.length;
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  setLineContent(start, end, content) {
    const textarea = this.textarea;
    const val = textarea.value;
    textarea.value = val.substring(0, start) + content + val.substring(end);
    textarea.selectionStart = textarea.selectionEnd = start + content.length;
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  outdentLine() {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const val = textarea.value;
    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    const line = val.substring(lineStart);

    if (line.startsWith('  ')) {
      textarea.value = val.substring(0, lineStart) + val.substring(lineStart + 2);
      textarea.selectionStart = textarea.selectionEnd = Math.max(lineStart, start - 2);
      this.updateLineNumbers();
      this.updateStats();
      textarea.dispatchEvent(new Event('input'));
    }
  }

  transformCase(type) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    let targetStart = start;
    let targetEnd = end;
    let textToTransform = '';

    if (start === end) {
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      let lineEnd = val.indexOf('\n', end);
      if (lineEnd === -1) lineEnd = val.length;
      targetStart = lineStart;
      targetEnd = lineEnd;
      textToTransform = val.substring(targetStart, targetEnd);
    } else {
      textToTransform = val.substring(start, end);
    }

    if (!textToTransform) return;

    let transformed = textToTransform;
    if (type === 'upper') {
      transformed = textToTransform.toUpperCase();
    } else if (type === 'lower') {
      transformed = textToTransform.toLowerCase();
    } else if (type === 'title') {
      transformed = textToTransform.replace(/\b\w+/g, txt => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase());
    } else if (type === 'sentence') {
      transformed = textToTransform.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase());
    }

    textarea.value = val.substring(0, targetStart) + transformed + val.substring(targetEnd);
    textarea.selectionStart = targetStart;
    textarea.selectionEnd = targetStart + transformed.length;
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  duplicateLine() {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = val.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = val.length;

    const lineText = val.substring(lineStart, lineEnd);
    const insertion = '\n' + lineText;

    textarea.value = val.substring(0, lineEnd) + insertion + val.substring(lineEnd);
    const newPos = start + lineText.length + 1;
    textarea.selectionStart = textarea.selectionEnd = newPos;
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  moveLine(direction) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    const lines = val.split('\n');
    let charCount = 0;
    let currentLineIdx = 0;
    for (let i = 0; i < lines.length; i++) {
      const lineLen = lines[i].length;
      if (start >= charCount && start <= charCount + lineLen) {
        currentLineIdx = i;
        break;
      }
      charCount += lineLen + 1;
    }

    if (direction === 'up' && currentLineIdx > 0) {
      const temp = lines[currentLineIdx];
      lines[currentLineIdx] = lines[currentLineIdx - 1];
      lines[currentLineIdx - 1] = temp;
      textarea.value = lines.join('\n');
      const offset = start - charCount;
      const prevLineLen = lines[currentLineIdx].length;
      const newStart = charCount - prevLineLen - 1 + offset;
      textarea.selectionStart = textarea.selectionEnd = Math.max(0, newStart);
      this.updateLineNumbers();
      this.updateStats();
      textarea.dispatchEvent(new Event('input'));
    } else if (direction === 'down' && currentLineIdx < lines.length - 1) {
      const temp = lines[currentLineIdx];
      lines[currentLineIdx] = lines[currentLineIdx + 1];
      lines[currentLineIdx + 1] = temp;
      textarea.value = lines.join('\n');
      const offset = start - charCount;
      const nextLineLen = lines[currentLineIdx].length;
      const newStart = charCount + nextLineLen + 1 + offset;
      textarea.selectionStart = textarea.selectionEnd = Math.min(textarea.value.length, newStart);
      this.updateLineNumbers();
      this.updateStats();
      textarea.dispatchEvent(new Event('input'));
    }
  }

  deleteCurrentLine() {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = val.indexOf('\n', end);
    if (lineEnd === -1) {
      lineEnd = val.length;
    } else {
      lineEnd += 1;
    }

    textarea.value = val.substring(0, lineStart) + val.substring(lineEnd);
    textarea.selectionStart = textarea.selectionEnd = Math.min(textarea.value.length, lineStart);
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  sortLines(descending = false) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    let lineStart = val.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = val.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = val.length;

    if (start === end) {
      lineStart = 0;
      lineEnd = val.length;
    }

    const lines = val.substring(lineStart, lineEnd).split('\n');
    lines.sort((a, b) => descending ? b.localeCompare(a) : a.localeCompare(b));

    const replacement = lines.join('\n');
    textarea.value = val.substring(0, lineStart) + replacement + val.substring(lineEnd);
    textarea.selectionStart = lineStart;
    textarea.selectionEnd = lineStart + replacement.length;
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  removeEmptyLines() {
    const textarea = this.textarea;
    const val = textarea.value;
    const cleaned = val.replace(/\n\s*\n\s*\n+/g, '\n\n');
    if (cleaned !== val) {
      textarea.value = cleaned;
      this.updateLineNumbers();
      this.updateStats();
      textarea.dispatchEvent(new Event('input'));
    }
  }

  copyAllText() {
    const textarea = this.textarea;
    navigator.clipboard.writeText(textarea.value);
  }

  clearAll() {
    this.textarea.value = '';
    this.updateLineNumbers();
    this.updateStats();
    this.textarea.dispatchEvent(new Event('input'));
  }

  insertDateTime() {
    const now = new Date();
    const dateStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    this.insertTextAtCursor(dateStr);
  }

  // Formatting actions
  format(action) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;
    const selected = val.substring(start, end);

    switch (action) {
      case 'bold':
        this.wrapOrInsert('**', '**', 'bold text');
        break;
      case 'italic':
        this.wrapOrInsert('*', '*', 'italic text');
        break;
      case 'strikethrough':
        this.wrapOrInsert('~~', '~~', 'strikethrough text');
        break;
      case 'code':
        this.wrapOrInsert('`', '`', 'code');
        break;
      case 'codeblock':
        if (selected) {
          this.wrapOrInsert('```\n', '\n```', selected);
        } else {
          this.insertTextAtCursor('```javascript\n// code here\n```\n');
        }
        break;
      case 'h1':
      case 'h2':
      case 'h3':
      case 'h4':
      case 'h5':
      case 'h6':
      case 'ul':
      case 'ol':
      case 'task':
      case 'quote':
        this.toggleLinePrefix(action);
        break;
      case 'link':
        if (selected) {
          this.replaceSelection(`[${selected}](https://example.com)`);
        } else {
          this.insertTextAtCursor('[link title](https://example.com)');
        }
        break;
      case 'image':
        if (selected) {
          this.replaceSelection(`![${selected}](https://example.com/image.png)`);
        } else {
          this.insertTextAtCursor('![alt text](https://example.com/image.png)');
        }
        break;
      case 'datetime':
        const now = new Date();
        const dateStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + now.toLocaleDateString();
        this.insertTextAtCursor(dateStr);
        break;
      case 'table':
        const tableTemplate =
          `\n| Column 1 | Column 2 | Column 3 |\n` +
          `| -------- | -------- | -------- |\n` +
          `| Item 1   | Value A  | Notes    |\n` +
          `| Item 2   | Value B  | Notes    |\n\n`;
        this.insertTextAtCursor(tableTemplate);
        break;
    }
  }

  toggleLinePrefix(type) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;
    const hadSelection = (start !== end);

    const lineStart = val.lastIndexOf('\n', start - 1) + 1;
    let lineEnd = val.indexOf('\n', end);
    if (lineEnd === -1) lineEnd = val.length;

    const selectedText = val.substring(lineStart, lineEnd);
    const lines = selectedText.split('\n');

    let counter = 1;
    let singleLineDelta = 0;

    const processedLines = lines.map((line, idx) => {
      const match = line.match(/^(\s*)(#{1,6}\s+|[-*+]\s+\[[ x]\]\s+|[-*+]\s+|\d+\.\s+|>+\s+)?(.*)$/);
      const indent = match ? match[1] : '';
      const existingPrefix = match ? match[2] || '' : '';
      const content = match ? match[3] : line;

      let targetPrefix = '';
      if (type === 'ul') targetPrefix = '- ';
      else if (type === 'ol') targetPrefix = `${counter++}. `;
      else if (type === 'task') targetPrefix = '- [ ] ';
      else if (type === 'quote') targetPrefix = '> ';
      else if (type === 'h1') targetPrefix = '# ';
      else if (type === 'h2') targetPrefix = '## ';
      else if (type === 'h3') targetPrefix = '### ';
      else if (type === 'h4') targetPrefix = '#### ';
      else if (type === 'h5') targetPrefix = '##### ';
      else if (type === 'h6') targetPrefix = '###### ';

      let newLine = '';
      // Toggle off if already matching exact prefix
      if (existingPrefix.trim() === targetPrefix.trim()) {
        newLine = indent + content;
      } else {
        newLine = indent + targetPrefix + content;
      }

      if (idx === 0) {
        singleLineDelta = newLine.length - line.length;
      }
      return newLine;
    });

    const replacement = processedLines.join('\n');
    textarea.value = val.substring(0, lineStart) + replacement + val.substring(lineEnd);

    if (hadSelection) {
      textarea.selectionStart = lineStart;
      textarea.selectionEnd = lineStart + replacement.length;
    } else {
      const newPos = Math.max(lineStart, start + singleLineDelta);
      textarea.selectionStart = textarea.selectionEnd = newPos;
    }

    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  // RTF Formatting actions
  formatRTF(action, payload = {}) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;
    const selected = val.substring(start, end);

    switch (action) {
      case 'bold':
        this.wrapOrInsert('\\b ', '\\b0', selected || 'bold text');
        break;
      case 'italic':
        this.wrapOrInsert('\\i ', '\\i0', selected || 'italic text');
        break;
      case 'underline':
        this.wrapOrInsert('\\ul ', '\\ulnone', selected || 'underlined text');
        break;
      case 'strikethrough':
        this.wrapOrInsert('\\strike ', '\\strike0', selected || 'strike text');
        break;
      case 'align-left':
        this.prefixCurrentLine('\\ql ');
        break;
      case 'align-center':
        this.prefixCurrentLine('\\qc ');
        break;
      case 'align-right':
        this.prefixCurrentLine('\\qr ');
        break;
      case 'align-justify':
        this.prefixCurrentLine('\\qj ');
        break;
      case 'color':
        if (payload.colorIndex) {
          this.wrapOrInsert(`\\cf${payload.colorIndex} `, '\\cf0', selected || 'colored text');
        }
        break;
      case 'bullet':
        this.prefixCurrentLine('{\\pntext\\bullet\\tab}{\\*\\pn\\pnlvlblt\\pnf1\\pnindent0{\\pntxtb\\bullet}}\\fi-360\\li360 ');
        break;
      case 'heading':
        const level = payload.level || 1;
        const fontSize = level === 1 ? '36' : (level === 2 ? '28' : '24');
        this.wrapOrInsert(`{\\b\\fs${fontSize} `, '}\\par', selected || `Heading ${level}`);
        break;
      case 'paragraph':
        this.insertTextAtCursor('\\par\n');
        break;
      case 'divider':
        this.insertTextAtCursor('\n\\pard\\brdrb\\brdrs\\brdrw10\\brsp20 \\par\\pard\n');
        break;
      case 'font-family':
        if (payload.font) {
          this.wrapOrInsert(`{\\fonttbl{\\f0 ${payload.font};}}\\f0 `, '', selected || '');
        }
        break;
      case 'font-size':
        const size = payload.size || '24';
        this.wrapOrInsert(`{\\fs${size} `, '}', selected || `size ${Math.round(size / 2)}pt text`);
        break;
    }
  }

  // Vie (.vie) Markup Formatting actions
  formatVIE(action, payload = {}) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;
    const selected = val.substring(start, end);

    switch (action) {
      // Inline text styles
      case 'bold':
        this.wrapOrInsert('**', '**', selected || 'bold text');
        break;
      case 'italic':
        this.wrapOrInsert('*', '*', selected || 'italic text');
        break;
      case 'bold-italic':
        this.wrapOrInsert('***', '***', selected || 'bold italic text');
        break;
      case 'underline':
        this.wrapOrInsert('_', '_', selected || 'underlined text');
        break;
      case 'strike':
      case 'strikethrough':
        this.wrapOrInsert('~', '~', selected || 'struck text');
        break;
      case 'highlight':
        this.wrapOrInsert('==', '==', selected || 'highlighted text');
        break;
      case 'sub':
        this.wrapOrInsert(';;', ';;', selected || '2');
        break;
      case 'sup':
        this.wrapOrInsert('::', '::', selected || '2');
        break;
      case 'code':
        this.wrapOrInsert('`', '`', selected || 'code');
        break;
      case 'kbd':
        this.wrapOrInsert('[[', ']]', selected || 'Ctrl');
        break;
      case 'quote':
        this.wrapOrInsert('"\'', '\'"', selected || 'quoted text');
        break;
      case 'spoiler':
        this.wrapOrInsert('#class=spoiler# ', ' #', selected || 'secret text');
        break;
      case 'math':
        this.wrapOrInsert('$', '$', selected || 'E = mc^2');
        break;

      // Lists
      case 'list-ul':
        this.prefixCurrentLine('= ');
        break;
      case 'list-ol':
        this.prefixCurrentLine('1. ');
        break;
      case 'mll':
        this.insertTextAtCursor(`\n#MLL#\n&Section 1&\n+ Subsection item A\n+ Subsection item B\n&Section 2&\n+ Subsection item C\n#\n`);
        break;
      case 'dl':
        this.insertTextAtCursor(`\n#dl#\n? Term 1 : Definition 1\n? Term 2 : Definition 2\n#\n`);
        break;

      // Tasks & Headings
      case 'task':
        if (payload.prefix) {
          this.prefixCurrentLine(payload.prefix);
        } else {
          this.prefixCurrentLine('[ ] ');
        }
        break;
      case 'heading-title':
        this.insertTextAtCursor(`\n(*) ${selected || 'Document Title'}\n`);
        break;
      case 'heading-1':
        this.insertTextAtCursor(`\n* ${selected || 'Header 1'}\n`);
        break;
      case 'heading-2':
        this.insertTextAtCursor(`\n** ${selected || 'Subheader 2'}\n`);
        break;
      case 'heading-3':
        this.insertTextAtCursor(`\n*** ${selected || 'Section 3'}\n`);
        break;
      case 'heading-4':
        this.insertTextAtCursor(`\n**** ${selected || 'Subsection 4'}\n`);
        break;
      case 'heading':
        if (payload.prefix) {
          this.insertTextAtCursor(`\n${payload.prefix}${selected || 'Heading Title'}\n`);
        }
        break;

      // Callouts
      case 'callout-note':
        this.insertTextAtCursor(`\n#call=note !title="Note"\n${selected || 'Note description and important context.'}\n#\n`);
        break;
      case 'callout-tip':
        this.insertTextAtCursor(`\n#call=tip !title="Helpful Tip"\n${selected || 'Useful tip for best results.'}\n#\n`);
        break;
      case 'callout-warning':
        this.insertTextAtCursor(`\n#call=warning !title="Warning"\n${selected || 'Cautionary advice or prerequisite.'}\n#\n`);
        break;
      case 'callout-danger':
        this.insertTextAtCursor(`\n#call=danger !title="Danger"\n${selected || 'Critical warning or destructive action.'}\n#\n`);
        break;
      case 'callout-success':
        this.insertTextAtCursor(`\n#call=success !title="Success"\n${selected || 'Action completed successfully.'}\n#\n`);
        break;
      case 'callout-info':
        this.insertTextAtCursor(`\n#call=info !title="Information"\n${selected || 'Helpful supplementary information.'}\n#\n`);
        break;

      // Containers & Blocks
      case 'card':
        this.insertTextAtCursor(`\n#card !title="Card Title" !color=#38bdf8\n${selected || 'Card body content, metrics, and details.'}\n#\n`);
        break;
      case 'details':
        this.insertTextAtCursor(`\n#details !summary="Click to expand details"\n${selected || 'Hidden detailed content inside accordion dropdown.'}\n#\n`);
        break;
      case 'table':
        this.insertTextAtCursor(`\n#table-header#\n| Item | Description | Status |\n|---|---|---|\n| Task Alpha | System initialization | Ready |\n| Task Beta | User verification | In-Progress |\n#\n`);
        break;
      case 'code-header':
        this.insertTextAtCursor(`\n#code-header !file="app.js"#\nfunction main() {\n  console.log("Hello from Vie!");\n}\n#\n`);
        break;
      case 'code-lines':
        this.insertTextAtCursor(`\n#code !line-numbers=1-5#\nconst x = 10;\nconst y = 20;\nconst sum = x + y;\nconsole.log(sum);\n#\n`);
        break;
      case 'quote-layer':
        this.insertTextAtCursor(`\n|\\ Layer 1 parent quotation\n||\\ Layer 2 nested response\n|||\\ Layer 3 deeply nested comment\n`);
        break;
      case 'align-center':
        this.insertTextAtCursor(`\n#align=center#\n${selected || 'Centered text or announcement'}\n#\n`);
        break;
      case 'toc':
        this.insertTextAtCursor('\n#TOC#\n');
        break;
      case 'footnote':
        this.insertTextAtCursor(`[^1]\n\n[^1]: ${selected || 'Footnote explanation and reference source.'}\n`);
        break;
      case 'hr-full':
        this.insertTextAtCursor('\n-\n');
        break;
      case 'hr-50':
        this.insertTextAtCursor('\n--\n');
        break;
      case 'hr-standard':
      case 'divider':
        this.insertTextAtCursor('\n---\n');
        break;

      // Forms & Media
      case 'image':
        this.insertTextAtCursor(`\n#img !src="https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=800" !alt="Artwork" !align=center !title="Gallery preview" #\n`);
        break;
      case 'audio':
        this.insertTextAtCursor(`\n#audio !src="https://www.w3schools.com/html/horse.mp3" #\n`);
        break;
      case 'video':
        this.insertTextAtCursor(`\n#video !src="https://www.youtube.com/watch?v=dQw4w9WgXcQ" !width=100% #\n`);
        break;
      case 'embed':
        this.insertTextAtCursor(`\n#embed !src="https://example.com" !width=100% !height=350px #\n`);
        break;
      case 'input':
        this.insertTextAtCursor(`\n#input !type=text !name=username !placeholder="Enter your name..." #\n`);
        break;
      case 'textarea':
        this.insertTextAtCursor(`\n#textarea !rows=4 !placeholder="Type your message here..." #\n`);
        break;
      case 'button':
        this.insertTextAtCursor(`\n#button !type=button# ${selected || 'Click Action'} #\n`);
        break;
      case 'select':
        this.insertTextAtCursor(`\n#select !name=priority !options="Low,Normal,High,Critical" #\n`);
        break;
      case 'radio':
        this.insertTextAtCursor(`\n#input !type=radio !name=decision !button1text="Approve" !button2text="Reject" !selected_button_color=#10b981 #\n`);
        break;
      case 'progress':
        this.insertTextAtCursor(`\n#progress !value=75% #\n`);
        break;
      case 'meter':
        this.insertTextAtCursor(`\n#meter !value=0.8 !min=0 !max=1 #\n`);
        break;
      case 'color':
        this.wrapOrInsert('#col=#38bdf8# ', ' #', selected || 'colored text');
        break;
      case 'fontsize':
        this.wrapOrInsert('#fontsize=20# ', ' #', selected || 'larger text');
        break;
      case 'badge':
        this.wrapOrInsert('#class=badge# ', ' #', selected || 'NEW');
        break;
      case 'timestamp':
        const nowIso = new Date().toISOString().slice(0, 10);
        this.insertTextAtCursor(`#time !datetime="${nowIso}" !display="${nowIso}"#`);
        break;

      default:
        break;
    }
  }

  wrapOrInsert(before, after, defaultText) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const val = textarea.value;

    if (start !== end) {
      const selected = val.substring(start, end);
      if (
        selected.startsWith(before) &&
        selected.endsWith(after) &&
        selected.length >= before.length + after.length
      ) {
        const unwrapped = selected.substring(before.length, selected.length - after.length);
        this.replaceSelection(unwrapped, start, start + unwrapped.length);
        return;
      }
      const replacement = `${before}${selected}${after}`;
      this.replaceSelection(replacement, start, start + replacement.length);
    } else {
      const replacement = `${before}${defaultText}${after}`;
      this.replaceSelection(replacement, start + before.length, start + before.length + defaultText.length);
    }
  }

  prefixCurrentLine(prefix) {
    const textarea = this.textarea;
    const start = textarea.selectionStart;
    const val = textarea.value;
    const lineStart = val.lastIndexOf('\n', start - 1) + 1;

    textarea.value = val.substring(0, lineStart) + prefix + val.substring(lineStart);
    textarea.selectionStart = textarea.selectionEnd = start + prefix.length;
    this.updateLineNumbers();
    this.updateStats();
    textarea.dispatchEvent(new Event('input'));
  }

  ensureMirrorEl() {
    const lh = this.lineHeight || 26;
    const fs = this.fontSize || 16;
    if (!this.mirrorEl) {
      this.mirrorEl = document.createElement('div');
      this.mirrorEl.className = 'textarea-mirror';
      this.mirrorEl.style.cssText = `
        position: absolute;
        top: -99999px;
        left: -99999px;
        visibility: hidden;
        pointer-events: none;
        box-sizing: border-box;
        font-family: var(--font-mono);
        font-size: ${fs}px;
        line-height: ${lh}px;
        white-space: pre-wrap;
        word-break: break-word;
        tab-size: 2;
        padding: 0;
        margin: 0;
        border: none;
      `;
      document.body.appendChild(this.mirrorEl);
    }
    const computed = window.getComputedStyle(this.textarea);
    const paddingLeft = parseFloat(computed.paddingLeft) || 16;
    const paddingRight = parseFloat(computed.paddingRight) || 16;
    const width = this.textarea.clientWidth - (paddingLeft + paddingRight);
    this.mirrorEl.style.width = Math.max(10, width) + 'px';
    this.mirrorEl.style.fontFamily = computed.fontFamily;
    this.mirrorEl.style.fontSize = `${fs}px`;
    this.mirrorEl.style.lineHeight = `${lh}px`;
    this.mirrorEl.style.letterSpacing = computed.letterSpacing;
    if (this.isWordWrap) {
      this.mirrorEl.style.whiteSpace = 'pre-wrap';
      this.mirrorEl.style.wordBreak = 'break-word';
    } else {
      this.mirrorEl.style.whiteSpace = 'pre';
      this.mirrorEl.style.wordBreak = 'normal';
    }
  }

  getStepClass(num) {
    if (num % 100 === 0) return 'step-100'; // #FF1166 (pink-ish)
    if (num % 50 === 0) return 'step-50';   // #FFAA11 (yellow)
    if (num % 10 === 0) return 'step-10';   // #11FFAA (turquoise)
    if (num % 5 === 0) return 'step-5';     // #38bdf8 (Bright Sky Blue)
    return '';
  }

  // Line Numbers (every visual line row gets its own counted line number with milestone coloring)
  updateLineNumbers() {
    if (!this.lineNumbersEl || !this.showLineNumbers) return;
    const text = this.textarea.value;
    const paragraphs = text.split('\n');
    const lh = this.lineHeight || 26;

    let totalVisualLines = 0;
    let html = '';

    if (!this.isWordWrap) {
      totalVisualLines = paragraphs.length;
      for (let i = 1; i <= totalVisualLines; i++) {
        const cls = this.getStepClass(i);
        html += `<div class="line-num${cls ? ' ' + cls : ''}" style="height:${lh}px;min-height:${lh}px;max-height:${lh}px;line-height:${lh}px;">${i}</div>`;
      }
    } else {
      this.ensureMirrorEl();
      let currentNumber = 1;

      for (let i = 0; i < paragraphs.length; i++) {
        const para = paragraphs[i];
        let rows = 1;
        if (para.length > 0) {
          this.mirrorEl.textContent = para;
          const h = this.mirrorEl.offsetHeight || lh;
          rows = Math.max(1, Math.round(h / lh));
        }

        for (let r = 0; r < rows; r++) {
          const num = currentNumber++;
          const cls = this.getStepClass(num);
          html += `<div class="line-num${cls ? ' ' + cls : ''}" style="height:${lh}px;min-height:${lh}px;max-height:${lh}px;line-height:${lh}px;">${num}</div>`;
        }
      }
      totalVisualLines = currentNumber - 1;
    }

    if (totalVisualLines >= 1000) {
      this.lineNumbersEl.style.width = '56px';
      this.lineNumbersEl.style.minWidth = '56px';
    } else if (totalVisualLines >= 100) {
      this.lineNumbersEl.style.width = '48px';
      this.lineNumbersEl.style.minWidth = '48px';
    } else {
      this.lineNumbersEl.style.width = '44px';
      this.lineNumbersEl.style.minWidth = '44px';
    }

    this.lineNumbersEl.innerHTML = html;
    this.lineNumbersEl.scrollTop = this.textarea.scrollTop;
  }

  toggleLineNumbers(force) {
    this.showLineNumbers = force !== undefined ? force : !this.showLineNumbers;
    if (this.lineNumbersEl) {
      this.lineNumbersEl.classList.toggle('hidden', !this.showLineNumbers);
    }
    if (this.showLineNumbers) {
      this.updateLineNumbers();
    }
    return this.showLineNumbers;
  }

  toggleWordWrap(force) {
    this.isWordWrap = force !== undefined ? force : !this.isWordWrap;
    this.textarea.classList.toggle('no-wrap', !this.isWordWrap);
    this.updateLineNumbers();
    return this.isWordWrap;
  }

  // Document Statistics & Cursor Position
  updateCursorPos() {
    if (!this.statusBarEls.cursorPos) return;
    const textarea = this.textarea;
    const pos = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const textBefore = textarea.value.substring(0, pos);
    const lines = textBefore.split('\n');
    const lineNum = lines.length;
    const colNum = lines[lines.length - 1].length + 1;

    if (pos !== end) {
      const selectedChars = Math.abs(end - pos);
      this.statusBarEls.cursorPos.textContent = `Ln ${lineNum}, Col ${colNum} (${selectedChars} sel)`;
    } else {
      this.statusBarEls.cursorPos.textContent = `Ln ${lineNum}, Col ${colNum}`;
    }
  }

  updateStats() {
    const text = this.textarea.value;
    const charCount = text.length;
    const words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
    const readingTime = Math.ceil(words / 200);

    const start = this.textarea.selectionStart || 0;
    const end = this.textarea.selectionEnd || 0;
    const hasSelection = (start !== end);

    if (hasSelection) {
      const selectedText = text.substring(start, end);
      const selectedChars = selectedText.length;
      const selectedWords = selectedText.trim() === '' ? 0 : selectedText.trim().split(/\s+/).length;

      if (this.statusBarEls.wordCount) {
        this.statusBarEls.wordCount.textContent = `${selectedWords.toLocaleString()} of ${words.toLocaleString()} words`;
        this.statusBarEls.wordCount.title = `${selectedWords} words selected out of ${words} total`;
      }
      if (this.statusBarEls.charCount) {
        this.statusBarEls.charCount.textContent = `${selectedChars.toLocaleString()} of ${charCount.toLocaleString()} chars`;
        this.statusBarEls.charCount.title = `${selectedChars} characters selected out of ${charCount} total`;
      }
    } else {
      if (this.statusBarEls.wordCount) {
        this.statusBarEls.wordCount.textContent = `${words.toLocaleString()} words`;
        this.statusBarEls.wordCount.title = `Total words: ${words}`;
      }
      if (this.statusBarEls.charCount) {
        this.statusBarEls.charCount.textContent = `${charCount.toLocaleString()} chars`;
        this.statusBarEls.charCount.title = `Total characters: ${charCount}`;
      }
    }

    if (this.statusBarEls.readingTime) {
      this.statusBarEls.readingTime.textContent = `~${readingTime} min read`;
    }
    this.updateCursorPos();
  }

  // Find & Replace Engine
  find(query, options = {}) {
    if (!query) {
      this.findMatches = [];
      this.currentMatchIndex = -1;
      return { count: 0, index: -1 };
    }

    const { matchCase = false, isRegex = false } = options;
    const text = this.textarea.value;
    this.findMatches = [];

    try {
      if (isRegex) {
        const flags = matchCase ? 'g' : 'gi';
        const regex = new RegExp(query, flags);
        let match;
        while ((match = regex.exec(text)) !== null) {
          this.findMatches.push({ start: match.index, end: match.index + match[0].length });
          if (match.index === regex.lastIndex) regex.lastIndex++;
        }
      } else {
        const searchText = matchCase ? text : text.toLowerCase();
        const target = matchCase ? query : query.toLowerCase();
        let idx = searchText.indexOf(target);
        while (idx !== -1) {
          this.findMatches.push({ start: idx, end: idx + target.length });
          idx = searchText.indexOf(target, idx + 1);
        }
      }
    } catch (err) {
      console.warn('Regex error:', err);
    }

    if (this.findMatches.length > 0) {
      this.currentMatchIndex = 0;
      this.highlightMatch(this.currentMatchIndex);
    } else {
      this.currentMatchIndex = -1;
    }

    return {
      count: this.findMatches.length,
      index: this.currentMatchIndex
    };
  }

  findNext() {
    if (this.findMatches.length === 0) return { count: 0, index: -1 };
    this.currentMatchIndex = (this.currentMatchIndex + 1) % this.findMatches.length;
    this.highlightMatch(this.currentMatchIndex);
    return { count: this.findMatches.length, index: this.currentMatchIndex };
  }

  findPrev() {
    if (this.findMatches.length === 0) return { count: 0, index: -1 };
    this.currentMatchIndex = (this.currentMatchIndex - 1 + this.findMatches.length) % this.findMatches.length;
    this.highlightMatch(this.currentMatchIndex);
    return { count: this.findMatches.length, index: this.currentMatchIndex };
  }

  highlightMatch(index) {
    if (index >= 0 && index < this.findMatches.length) {
      const match = this.findMatches[index];
      this.textarea.focus();
      this.textarea.setSelectionRange(match.start, match.end);
      
      // Ensure cursor scroll into view
      const textBefore = this.textarea.value.substring(0, match.start);
      const lineNum = textBefore.split('\n').length;
      const lineHeight = 21; // approximate line height in px
      this.textarea.scrollTop = Math.max(0, (lineNum - 3) * lineHeight);
    }
  }

  replaceOne(replacementText) {
    if (this.currentMatchIndex === -1 || this.findMatches.length === 0) return;
    const match = this.findMatches[this.currentMatchIndex];
    this.textarea.setSelectionRange(match.start, match.end);
    this.replaceSelection(replacementText);
  }

  replaceAll(query, replacementText, options = {}) {
    const { matchCase = false, isRegex = false } = options;
    const text = this.textarea.value;
    let newText;

    if (isRegex) {
      const flags = matchCase ? 'g' : 'gi';
      const regex = new RegExp(query, flags);
      newText = text.replace(regex, replacementText);
    } else {
      if (matchCase) {
        newText = text.split(query).join(replacementText);
      } else {
        const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        newText = text.replace(regex, replacementText);
      }
    }

    this.textarea.value = newText;
    this.updateLineNumbers();
    this.updateStats();
    this.textarea.dispatchEvent(new Event('input'));
  }
}
