/**
 * Vie (.vie) Parser Engine v1.0.0
 * Converts .vie markup into safe HTML.
 * Philosophy: Raw HTML is NEVER executed or parsed as DOM; all HTML is strictly escaped.
 * Attribute Sanitization: Supports !key=value, !key="value", and key=value with space boundaries.
 */

(function(global) {
  'use strict';

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Sanitized Attribute Parser:
   * Parses !key=value, !key="quoted value", key=value, and + modifier flags.
   * Prevents attributes with spaces (like placeholders or titles) from leaking into subsequent attributes.
   */
  function parseAttributes(attrString) {
    const attrs = {};
    if (!attrString) return attrs;

    let text = attrString.trim();

    // 1. Match sanitized !key="val", !key='val', or !key=val (until next ! or # or end)
    const sanitizedRegex = /!([a-zA-Z0-9_-]+)=(?:"([^"]*)"|'([^']*)'|([^!#\n\r]+?))(?=\s*!|\s*#|\s*$)/g;
    let match;
    let handledKeys = new Set();

    while ((match = sanitizedRegex.exec(text)) !== null) {
      const key = match[1].trim();
      const val = match[2] !== undefined ? match[2] : (match[3] !== undefined ? match[3] : match[4]);
      attrs[key] = (val || '').trim();
      handledKeys.add(key);
    }

    // 2. Match standard key="val", key='val', or single-token key=val (e.g. type=text, width=300)
    const standardRegex = /(?:^|\s|\+)\s*([a-zA-Z0-9_-]+)=(?:"([^"]*)"|'([^']*)'|([^\s+#!]+))/g;
    while ((match = standardRegex.exec(text)) !== null) {
      const key = match[1].trim();
      if (!handledKeys.has(key)) {
        const val = match[2] !== undefined ? match[2] : (match[3] !== undefined ? match[3] : match[4]);
        attrs[key] = (val || '').trim();
      }
    }

    // 3. Match modifier flags like + new-window + rel=noopener + sponsored
    const flagRegex = /\+\s*([a-zA-Z0-9_-]+)(?=\s|\+|$)/g;
    while ((match = flagRegex.exec(text)) !== null) {
      const flag = match[1].trim();
      if (!attrs[flag]) {
        attrs[flag] = true;
      }
    }

    return attrs;
  }

  class VieParser {
    constructor(options = {}) {
      this.options = Object.assign({
        enableToc: true,
        enableMath: true,
        enableTaskSliders: true
      }, options);
      this.headers = [];
      this.footnotes = {};
      this.documentTitle = '';
      this.frontmatter = null;
    }

    parse(vieSource) {
      this.headers = [];
      this.footnotes = {};
      this.documentTitle = '';
      this.frontmatter = null;

      if (!vieSource || typeof vieSource !== 'string') {
        return { html: '', meta: {}, title: '', headers: [] };
      }

      let text = vieSource.replace(/\r\n/g, '\n');

      // 1. Extract Frontmatter: --- \n ... \n ---
      const frontmatterMatch = text.match(/^---\n([\s\S]*?)\n---\n/);
      if (frontmatterMatch) {
        this.frontmatter = this.parseFrontmatter(frontmatterMatch[1]);
        text = text.slice(frontmatterMatch[0].length);
      }

      // 2. Strip comments: // ... \\
      text = text.replace(/\/\/(?:[^\\]|\\(?!\/))*\\/g, '');

      // 3. Extract Footnotes definitions: [^1]: Footnote text
      const footnoteDefRegex = /^\[\^([a-zA-Z0-9_-]+)\]:\s*(.+)$/gm;
      text = text.replace(footnoteDefRegex, (match, id, note) => {
        this.footnotes[id] = this.parseInline(note);
        return '';
      });

      // 4. Pre-scan Headers to populate TOC before rendering
      this.extractHeaders(text);

      // 5. Parse Blocks
      const blocks = this.tokenizeBlocks(text);
      let renderedBlocks = blocks.map(block => this.renderBlock(block)).join('\n');

      // 6. Replace #TOC# with rendered Table of Contents
      if (renderedBlocks.includes('<!--VIE_TOC_PLACEHOLDER-->')) {
        const tocHtml = this.generateTocHtml();
        renderedBlocks = renderedBlocks.replace(/<!--VIE_TOC_PLACEHOLDER-->/g, tocHtml);
      }

      // 7. Append Footnotes Section if any exists
      if (Object.keys(this.footnotes).length > 0) {
        renderedBlocks += this.generateFootnotesHtml();
      }

      return {
        html: renderedBlocks,
        meta: this.frontmatter || {},
        title: this.documentTitle,
        headers: this.headers
      };
    }

    parseFrontmatter(yamlStr) {
      const meta = {};
      const lines = yamlStr.split('\n');
      for (const line of lines) {
        const colonIdx = line.indexOf(':');
        if (colonIdx !== -1) {
          const key = line.slice(0, colonIdx).trim();
          const val = line.slice(colonIdx + 1).trim();
          meta[key] = val;
        }
      }
      return meta;
    }

    extractHeaders(text) {
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        // Title: (*) Text
        if (line.startsWith('(*)') && !this.documentTitle) {
          this.documentTitle = line.slice(3).trim();
        }
        // Headings: * H1, ** H2, *** H3, etc.
        const headerMatch = line.match(/^(\*{1,6})\s+(.+)$/);
        if (headerMatch && !line.startsWith('(*)')) {
          const level = headerMatch[1].length;
          let rawText = headerMatch[2].trim();
          let anchor = '';

          // Custom anchor: !~anchor-id~!
          const anchorMatch = rawText.match(/!~([a-zA-Z0-9_-]+)~!/);
          if (anchorMatch) {
            anchor = anchorMatch[1];
            rawText = rawText.replace(/!~[a-zA-Z0-9_-]+~!/, '').trim();
          } else {
            anchor = rawText.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          }

          this.headers.push({ level, title: rawText, anchor });
        }
      }
    }

    tokenizeBlocks(text) {
      const lines = text.split('\n');
      const blocks = [];
      let i = 0;

      while (i < lines.length) {
        const line = lines[i];
        const trimmed = line.trim();

        if (trimmed === '') {
          i++;
          continue;
        }

        // Raw / Escaped Block: ```\\ ... \\``` or ```\\ ... \\
        if (trimmed.startsWith('```\\\\')) {
          let codeLines = [];
          i++;
          while (i < lines.length) {
            if (lines[i].trim().endsWith('\\\\\\`\\`\\`') || lines[i].trim().endsWith('\\\\```') || lines[i].trim() === '\\\\\\`\\`\\`' || lines[i].trim() === '\\\\') {
              break;
            }
            codeLines.push(lines[i]);
            i++;
          }
          i++;
          blocks.push({ type: 'raw_code', content: codeLines.join('\n') });
          continue;
        }

        // Standard Fenced Code Block: ```lang
        if (trimmed.startsWith('```')) {
          const lang = trimmed.slice(3).trim();
          let codeLines = [];
          i++;
          while (i < lines.length && !lines[i].trim().startsWith('```')) {
            codeLines.push(lines[i]);
            i++;
          }
          i++;
          blocks.push({ type: 'code_block', lang, content: codeLines.join('\n') });
          continue;
        }

        // Display Math: $$ ... $$
        if (trimmed.startsWith('$$')) {
          let mathLines = [];
          if (trimmed.length > 2 && trimmed.endsWith('$$') && trimmed !== '$$') {
            mathLines.push(trimmed.slice(2, -2).trim());
            i++;
          } else {
            i++;
            while (i < lines.length && !lines[i].trim().endsWith('$$')) {
              mathLines.push(lines[i]);
              i++;
            }
            i++;
          }
          blocks.push({ type: 'math_block', content: mathLines.join('\n') });
          continue;
        }

        // Document Title: (*) Title
        if (trimmed.startsWith('(*)')) {
          blocks.push({ type: 'title', content: trimmed.slice(3).trim() });
          i++;
          continue;
        }

        // Headings: * H1, ** H2, *** H3...
        const headerMatch = trimmed.match(/^(\*{1,6})\s+(.+)$/);
        if (headerMatch) {
          const level = headerMatch[1].length;
          let content = headerMatch[2].trim();
          let anchor = '';
          const anchorMatch = content.match(/!~([a-zA-Z0-9_-]+)~!/);
          if (anchorMatch) {
            anchor = anchorMatch[1];
            content = content.replace(/!~[a-zA-Z0-9_-]+~!/, '').trim();
          } else {
            anchor = content.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
          }
          blocks.push({ type: 'header', level, content, anchor });
          i++;
          continue;
        }

        // Horizontal Rules: - (full), -- (50ch), --- (standard)
        if (trimmed === '---') {
          blocks.push({ type: 'hr', subtype: 'standard' });
          i++;
          continue;
        }
        if (trimmed === '--') {
          blocks.push({ type: 'hr', subtype: '50ch' });
          i++;
          continue;
        }
        if (trimmed === '-') {
          blocks.push({ type: 'hr', subtype: 'full' });
          i++;
          continue;
        }

        // TOC: #TOC#
        if (trimmed.startsWith('#TOC#')) {
          blocks.push({ type: 'toc' });
          i++;
          continue;
        }

        // Layered Nested Blockquotes: |\ Layer 1, ||\ Layer 2
        if (/^\|{1,5}\\\s*/.test(trimmed)) {
          const layerQuotes = [];
          while (i < lines.length && /^\|{1,5}\\\s*/.test(lines[i].trim())) {
            const m = lines[i].trim().match(/^(\|{1,5})\\\s*(.*)$/);
            layerQuotes.push({ depth: m[1].length, content: m[2] });
            i++;
          }
          blocks.push({ type: 'layer_quote', items: layerQuotes });
          continue;
        }

        // Single Quote: < Quote text #
        if (trimmed.startsWith('< ') && trimmed.endsWith('#')) {
          const quoteText = trimmed.slice(2, -1).trim();
          blocks.push({ type: 'single_quote', content: quoteText });
          i++;
          continue;
        }

        // Description List: #dl# ... #
        if (trimmed.startsWith('#dl#')) {
          let dlContent = trimmed.slice(4);
          if (!trimmed.endsWith('#') || trimmed === '#dl#') {
            i++;
            while (i < lines.length) {
              if (lines[i].trim().endsWith('#')) {
                dlContent += '\n' + lines[i].trim().slice(0, -1);
                i++;
                break;
              }
              dlContent += '\n' + lines[i];
              i++;
            }
          } else {
            dlContent = trimmed.slice(4, -1);
            i++;
          }
          blocks.push({ type: 'dl', content: dlContent });
          continue;
        }

        // Multi-Level List: #MLL# ... #
        if (trimmed.startsWith('#MLL#')) {
          let mllLines = [trimmed.slice(5)];
          if (!trimmed.endsWith('#') || trimmed === '#MLL#') {
            i++;
            while (i < lines.length) {
              if (lines[i].trim().endsWith('#')) {
                mllLines.push(lines[i].trim().slice(0, -1));
                i++;
                break;
              }
              mllLines.push(lines[i]);
              i++;
            }
          } else {
            mllLines = [trimmed.slice(5, -1)];
            i++;
          }
          blocks.push({ type: 'mll', content: mllLines.join('\n') });
          continue;
        }

        // Bullet / Unordered List: = Item
        if (trimmed.startsWith('= ')) {
          const items = [];
          while (i < lines.length && (lines[i].trim().startsWith('= ') || lines[i].trim().startsWith('\\n= '))) {
            let itemText = lines[i].trim().replace(/^(\\n)?=\s*/, '');
            items.push(itemText);
            i++;
          }
          blocks.push({ type: 'unordered_list', items });
          continue;
        }

        // Numbered / Ordered List: 1. Step
        if (/^\d+\.\s+/.test(trimmed)) {
          const items = [];
          while (i < lines.length && /^(?:\\n)?\d+\.\s+/.test(lines[i].trim())) {
            let itemText = lines[i].trim().replace(/^(?:\\n)?\d+\.\s+/, '');
            items.push(itemText);
            i++;
          }
          blocks.push({ type: 'ordered_list', items });
          continue;
        }

        // Extended Task List: [ ] Task, [x] Done, [b:7] Slider, etc.
        if (/^\[([ xnacipwrsb0-9:]+)\]\s+/.test(trimmed)) {
          const tasks = [];
          while (i < lines.length && /^\[([ xnacipwrsb0-9:]+)\]\s+/.test(lines[i].trim())) {
            const m = lines[i].trim().match(/^\[([ xnacipwrsb0-9:]+)\]\s+(.*)$/);
            tasks.push({ status: m[1], text: m[2] });
            i++;
          }
          blocks.push({ type: 'task_list', tasks });
          continue;
        }

        // Table with Header: #table-header# or #table#
        if (trimmed.startsWith('#table-header#') || trimmed.startsWith('#table#')) {
          const isHeaderTable = trimmed.startsWith('#table-header#');
          let tableLines = [];
          i++;
          while (i < lines.length && (lines[i].trim().startsWith('|') || lines[i].trim().startsWith('#caption') || lines[i].trim().startsWith('#tfoot') || lines[i].trim() === '#')) {
            if (lines[i].trim() === '#') {
              i++;
              break;
            }
            tableLines.push(lines[i].trim());
            i++;
          }
          blocks.push({ type: 'table', hasHeader: isHeaderTable, lines: tableLines });
          continue;
        }

        // Code Header Block: #class=code-header# or #code-header !file=...#
        if (trimmed.startsWith('#class=code-header#') || trimmed.startsWith('#code-header')) {
          let codeHeaderContent = trimmed;
          i++;
          while (i < lines.length && !codeHeaderContent.endsWith('#')) {
            codeHeaderContent += '\n' + lines[i];
            i++;
          }
          blocks.push({ type: 'code_header_block', content: codeHeaderContent });
          continue;
        }

        // Code with Line Numbers: #code !line-numbers=...# or #code line-numbers=...#
        if (trimmed.startsWith('#code')) {
          let codeBlockContent = trimmed;
          i++;
          while (i < lines.length && !codeBlockContent.endsWith('#')) {
            codeBlockContent += '\n' + lines[i];
            i++;
          }
          blocks.push({ type: 'line_numbered_code', content: codeBlockContent });
          continue;
        }

        // Special Enclosed Blocks
        if (trimmed.startsWith('#') && trimmed.includes('#', 1)) {
          let enclosedBlock = trimmed;
          let tempI = i;
          let isBlockLevel = false;

          const knownBlockPrefixes = ['#call=', '#call ', '#card', '#details', '#footer#', '#align=', '#align ', '#address#', '#progress', '#meter', '#img', '#audio', '#video', '#track', '#embed', '#button', '#input', '#textarea', '#select', '#datalist', '#ruby#', '#link'];
          if (knownBlockPrefixes.some(p => trimmed.startsWith(p))) {
            isBlockLevel = true;
          }

          if (isBlockLevel) {
            while (!enclosedBlock.endsWith('#') && tempI + 1 < lines.length) {
              tempI++;
              enclosedBlock += '\n' + lines[tempI];
            }
            i = tempI + 1;
            blocks.push({ type: 'directive_block', content: enclosedBlock });
            continue;
          }
        }

        // Default: Paragraph block
        let pLines = [line];
        i++;
        while (i < lines.length && lines[i].trim() !== '') {
          const nextTrimmed = lines[i].trim();
          if (nextTrimmed.startsWith('*') || nextTrimmed.startsWith('```') || nextTrimmed.startsWith('#') || nextTrimmed.startsWith('< ') || nextTrimmed.startsWith('= ') || nextTrimmed.startsWith('-') || /^\d+\./.test(nextTrimmed) || /^\[([ xnacipwrsb0-9:]+)\]/.test(nextTrimmed)) {
            break;
          }
          pLines.push(lines[i]);
          i++;
        }
        blocks.push({ type: 'paragraph', content: pLines.join('\n') });
      }

      return blocks;
    }

    renderBlock(block) {
      switch (block.type) {
        case 'title':
          return `<h1 class="vie-doc-title">${this.parseInline(block.content)}</h1>`;

        case 'header': {
          const tag = `h${block.level}`;
          const anchorAttr = block.anchor ? ` id="${escapeHtml(block.anchor)}"` : '';
          return `<${tag}${anchorAttr} class="vie-heading vie-h${block.level}">
            <a href="#${escapeHtml(block.anchor)}" class="vie-anchor-link">#</a>
            ${this.parseInline(block.content)}
          </${tag}>`;
        }

        case 'hr':
          if (block.subtype === 'full') return '<hr class="vie-hr vie-hr-full" />';
          if (block.subtype === '50ch') return '<div class="vie-hr-wrapper"><hr class="vie-hr vie-hr-50ch" /></div>';
          return '<hr class="vie-hr vie-hr-standard" />';

        case 'toc':
          return '<!--VIE_TOC_PLACEHOLDER-->';

        case 'raw_code':
          return `<div class="vie-raw-block"><pre class="vie-pre"><code>${escapeHtml(block.content)}</code></pre></div>`;

        case 'code_block': {
          const langClass = block.lang ? ` language-${escapeHtml(block.lang)}` : '';
          return `<div class="vie-code-container">
            ${block.lang ? `<div class="vie-code-lang">${escapeHtml(block.lang)}</div>` : ''}
            <pre class="vie-pre"><code class="${langClass}">${escapeHtml(block.content)}</code></pre>
          </div>`;
        }

        case 'code_header_block': {
          // #code-header !file=main.fl# or #class=code-header# main.fl #code#
          const matchSanitized = block.content.match(/^#code-header(?:\s+!file=([^#\n]+))?#([\s\S]*?)#?$/);
          if (matchSanitized) {
            const filename = matchSanitized[1] ? matchSanitized[1].trim() : 'file';
            const code = matchSanitized[2].trim();
            return `<div class="vie-code-container with-header">
              <div class="vie-code-header-bar"><span class="vie-file-icon">📄</span> ${escapeHtml(filename)}</div>
              <pre class="vie-pre"><code>${escapeHtml(code)}</code></pre>
            </div>`;
          }

          const matchClassic = block.content.match(/^#class=code-header#\s*([^#]+)#code#([\s\S]*?)#?$/);
          if (matchClassic) {
            const filename = matchClassic[1].trim();
            const code = matchClassic[2].trim();
            return `<div class="vie-code-container with-header">
              <div class="vie-code-header-bar"><span class="vie-file-icon">📄</span> ${escapeHtml(filename)}</div>
              <pre class="vie-pre"><code>${escapeHtml(code)}</code></pre>
            </div>`;
          }
          return `<div class="vie-code-container"><pre class="vie-pre"><code>${escapeHtml(block.content)}</code></pre></div>`;
        }

        case 'line_numbered_code': {
          const match = block.content.match(/^#code(?:\s+(?:!line-numbers|line-numbers)=([0-9]+)-([0-9]*))?\s*#([\s\S]*?)#?$/);
          if (match) {
            const startLine = parseInt(match[1], 10) || 1;
            const endLineStr = match[2];
            const code = match[3].trim();
            const lines = code.split('\n');
            const endLine = endLineStr ? parseInt(endLineStr, 10) : (startLine + lines.length - 1);

            const numberedHtml = lines.map((l, idx) => {
              const lineNum = startLine + idx;
              const isHighlighted = (lineNum <= endLine);
              return `<span class="vie-code-line ${isHighlighted ? 'active-line' : ''}"><span class="vie-line-no">${lineNum}</span><span class="vie-line-content">${escapeHtml(l)}</span></span>`;
            }).join('\n');

            return `<div class="vie-code-container with-line-numbers"><pre class="vie-pre-lines"><code>${numberedHtml}</code></pre></div>`;
          }
          return `<div class="vie-code-container"><pre class="vie-pre"><code>${escapeHtml(block.content)}</code></pre></div>`;
        }

        case 'math_block':
          return `<div class="vie-math-block katex-display">$$\n${escapeHtml(block.content)}\n$$</div>`;

        case 'single_quote':
          return `<blockquote class="vie-quote"><p>${this.parseInline(block.content)}</p></blockquote>`;

        case 'layer_quote': {
          let html = '<div class="vie-layered-quotes">';
          for (const item of block.items) {
            html += `<div class="vie-layer-quote layer-${item.depth}" style="margin-left: ${(item.depth - 1) * 20}px;">
              <span class="vie-layer-mark">|\\</span> ${this.parseInline(item.content)}
            </div>`;
          }
          html += '</div>';
          return html;
        }

        case 'unordered_list': {
          const listItems = block.items.map(item => `<li>${this.parseInline(item)}</li>`).join('\n');
          return `<ul class="vie-ul">${listItems}</ul>`;
        }

        case 'ordered_list': {
          const listItems = block.items.map(item => `<li>${this.parseInline(item)}</li>`).join('\n');
          return `<ol class="vie-ol">${listItems}</ol>`;
        }

        case 'dl': {
          // #dl# ? Term : Description #
          const lines = block.content.split('\n');
          let html = '<dl class="vie-dl">';
          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('?')) {
              const parts = trimmed.slice(1).split(':');
              const term = parts[0].trim();
              const def = parts.slice(1).join(':').trim();
              html += `<dt class="vie-dt">${this.parseInline(term)}</dt>`;
              if (def) html += `<dd class="vie-dd">${this.parseInline(def)}</dd>`;
            } else if (trimmed.startsWith(':')) {
              html += `<dd class="vie-dd">${this.parseInline(trimmed.slice(1).trim())}</dd>`;
            }
          }
          html += '</dl>';
          return html;
        }

        case 'mll': {
          const lines = block.content.split('\n');
          let html = '<div class="vie-mll-container"><ul class="vie-mll-root">';
          let currentParentOpen = false;

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('&') && trimmed.endsWith('&')) {
              if (currentParentOpen) {
                html += '</ul></li>';
              }
              const parentText = trimmed.slice(1, -1);
              html += `<li class="vie-mll-parent"><span class="vie-mll-badge">📁</span> <strong>${this.parseInline(parentText)}</strong><ul class="vie-mll-children">`;
              currentParentOpen = true;
            } else if (trimmed.startsWith('+')) {
              const childText = trimmed.slice(1).trim();
              html += `<li class="vie-mll-child"><span class="vie-mll-bullet">↳</span> ${this.parseInline(childText)}</li>`;
            }
          }
          if (currentParentOpen) {
            html += '</ul></li>';
          }
          html += '</ul></div>';
          return html;
        }

        case 'task_list': {
          const taskHtml = block.tasks.map(task => {
            const s = task.status.toLowerCase().trim();
            const text = this.parseInline(task.text);

            if (s === 'x') {
              return `<li class="vie-task-item done"><input type="checkbox" checked disabled /> <span class="vie-task-label done">${text}</span></li>`;
            }
            if (s === ' ') {
              return `<li class="vie-task-item"><input type="checkbox" disabled /> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 'n') {
              return `<li class="vie-task-item failed"><span class="vie-status-badge badge-red">✖ Not Done</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 'a') {
              return `<li class="vie-task-item action"><span class="vie-status-badge badge-orange">⚡ Action Required</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 'c') {
              return `<li class="vie-task-item cancelled"><span class="vie-status-badge badge-grey">🚫 Cancelled</span> <span class="vie-task-label strike">${text}</span></li>`;
            }
            if (s === 'i') {
              return `<li class="vie-task-item info"><span class="vie-status-badge badge-blue">ℹ Info</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 'p') {
              return `<li class="vie-task-item in-progress"><span class="vie-status-badge badge-yellow">⏳ In-Progress</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 'w') {
              return `<li class="vie-task-item waiting"><span class="vie-status-badge badge-purple">⏸ Waiting</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 'r') {
              return `<li class="vie-task-item ready"><span class="vie-status-badge badge-green">✔ Ready</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s === 's') {
              return `<li class="vie-task-item starting"><span class="vie-status-badge badge-cyan">▶ Starting</span> <span class="vie-task-label">${text}</span></li>`;
            }
            if (s.startsWith('b')) {
              const val = parseInt(s.split(':')[1], 10) || 5;
              const fullBlocks = '█'.repeat(Math.min(val, 10));
              const emptyBlocks = '░'.repeat(Math.max(0, 10 - val));
              const pct = val * 10;
              return `<li class="vie-task-item slider-task">
                <div class="vie-block-slider" data-val="${val}">
                  <span class="vie-unicode-blocks">${fullBlocks}${emptyBlocks}</span>
                  <span class="vie-slider-pct">${pct}%</span>
                  <input type="range" min="0" max="10" value="${val}" class="vie-range-input" oninput="this.previousElementSibling.textContent=(this.value*10)+'%'; this.previousElementSibling.previousElementSibling.textContent='█'.repeat(this.value)+'░'.repeat(10-this.value);" />
                </div>
                <span class="vie-task-label">${text}</span>
              </li>`;
            }
            return `<li class="vie-task-item"><span class="vie-status-badge">[${escapeHtml(s)}]</span> <span class="vie-task-label">${text}</span></li>`;
          }).join('\n');
          return `<ul class="vie-task-list">${taskHtml}</ul>`;
        }

        case 'table': {
          let caption = '';
          let tfoot = '';
          let alignments = [];
          let rows = [];

          for (const line of block.lines) {
            if (line.startsWith('#caption')) {
              const capAttrs = parseAttributes(line.slice(8, line.endsWith('#') ? -1 : undefined));
              const capText = capAttrs.title || line.replace(/^#caption(?:#|\s+)?/, '').replace(/#$/, '').trim();
              if (capText) caption = `<caption class="vie-table-caption">${this.parseInline(capText)}</caption>`;
              continue;
            }
            if (line.startsWith('#tfoot')) {
              const footMatch = line.match(/^#tfoot#\s*([^#]+)#?$/);
              if (footMatch) {
                const footCells = footMatch[1].split('|').filter((c, idx, arr) => idx > 0 && idx < arr.length - 1 || (idx === 0 && c.trim() !== '') || (idx === arr.length - 1 && c.trim() !== ''));
                tfoot = `<tfoot class="vie-tfoot"><tr>${footCells.map(c => `<td>${this.parseInline(c.trim())}</td>`).join('')}</tr></tfoot>`;
              }
              continue;
            }
            if (line.startsWith('|')) {
              const cells = line.split('|').slice(1, -1);
              if (cells.length === 0) continue;

              const isSepLine = cells.every(c => /^[.\s:-]+$/.test(c.trim()));
              if (isSepLine) {
                alignments = cells.map(c => {
                  const s = c.trim();
                  if (s === '.-' || s === ':--') return 'left';
                  if (s === '.-.' || s === ':-:') return 'center';
                  if (s === '-.' || s === '--:') return 'right';
                  return 'left';
                });
                continue;
              }
              rows.push(cells);
            }
          }

          if (rows.length === 0) return '';

          let tableHtml = '<div class="vie-table-wrapper"><table class="vie-table">';
          if (caption) tableHtml += caption;

          let startRow = 0;
          if (block.hasHeader && rows.length > 0) {
            const headerCells = rows[0];
            tableHtml += '<thead class="vie-thead"><tr>';
            headerCells.forEach((c, idx) => {
              let cellText = c.trim();
              let align = alignments[idx] || 'left';
              if (cellText.includes('#!left#')) { align = 'left'; cellText = cellText.replace('#!left#', ''); }
              if (cellText.includes('#!centre#') || cellText.includes('#!center#')) { align = 'center'; cellText = cellText.replace(/#!centre#|#!center#/, ''); }
              if (cellText.includes('#!right#')) { align = 'right'; cellText = cellText.replace('#!right#', ''); }
              tableHtml += `<th style="text-align: ${align};">${this.parseInline(cellText.trim())}</th>`;
            });
            tableHtml += '</tr></thead>';
            startRow = 1;
          }

          tableHtml += '<tbody class="vie-tbody">';
          for (let r = startRow; r < rows.length; r++) {
            tableHtml += '<tr>';
            rows[r].forEach((c, idx) => {
              let cellText = c.trim();
              let align = alignments[idx] || 'left';
              if (cellText.includes('#!left#')) { align = 'left'; cellText = cellText.replace('#!left#', ''); }
              if (cellText.includes('#!centre#') || cellText.includes('#!center#')) { align = 'center'; cellText = cellText.replace(/#!centre#|#!center#/, ''); }
              if (cellText.includes('#!right#')) { align = 'right'; cellText = cellText.replace('#!right#', ''); }
              tableHtml += `<td style="text-align: ${align};">${this.parseInline(cellText.trim())}</td>`;
            });
            tableHtml += '</tr>';
          }
          tableHtml += '</tbody>';
          if (tfoot) tableHtml += tfoot;
          tableHtml += '</table></div>';
          return tableHtml;
        }

        case 'directive_block':
          return this.renderDirective(block.content);

        case 'paragraph':
        default:
          return `<p class="vie-paragraph">${this.parseInline(block.content)}</p>`;
      }
    }

    renderDirective(rawContent) {
      const trimmed = rawContent.trim();

      // 1. Callout: #call=type# or #call !type=type#
      if (trimmed.startsWith('#call')) {
        let type = 'note';
        let body = '';
        const matchType = trimmed.match(/^#call(?:=([a-zA-Z0-9_-]+)|\s+!type=([a-zA-Z0-9_-]+))?#([\s\S]*?)#?$/);
        if (matchType) {
          type = (matchType[1] || matchType[2] || 'note').toLowerCase();
          body = matchType[3].trim();
        } else {
          body = trimmed.replace(/^#call[^#]*#/, '').replace(/#$/, '').trim();
        }
        const icons = { note: 'ℹ️', tip: '💡', warning: '⚠️', caution: '🛑', danger: '🔥', success: '✅' };
        const icon = icons[type] || '📌';
        return `<div class="vie-callout vie-callout-${type}">
          <div class="vie-callout-header"><span class="vie-callout-icon">${icon}</span> <strong class="vie-callout-title">${type.toUpperCase()}</strong></div>
          <div class="vie-callout-body">${this.parseInline(body)}</div>
        </div>`;
      }

      // 2. Card: #card !header="Header Title"# Content #
      if (trimmed.startsWith('#card')) {
        const headerMatch = trimmed.match(/^#card(?:\s+!header=(?:"([^"]*)"|'([^']*)'|([^#\n]+)))?#([\s\S]*?)#?$/);
        const header = headerMatch ? (headerMatch[1] || headerMatch[2] || headerMatch[3] || '').trim() : '';
        const body = headerMatch ? headerMatch[4].trim() : trimmed.replace(/^#card[^#]*#/, '').replace(/#$/, '').trim();
        return `<div class="vie-card">
          ${header ? `<div class="vie-card-header">${this.parseInline(header)}</div>` : ''}
          <div class="vie-card-body">${this.parseInline(body)}</div>
        </div>`;
      }

      // 3. Details: #details !summary="Summary Text"# Content #
      if (trimmed.startsWith('#details')) {
        const detailsMatch = trimmed.match(/^#details(?:\s+!summary=(?:"([^"]*)"|'([^']*)'|([^#\n]+)))?#([\s\S]*?)#?$/);
        const summary = detailsMatch ? (detailsMatch[1] || detailsMatch[2] || detailsMatch[3] || 'Details').trim() : 'Details';
        const body = detailsMatch ? detailsMatch[4].trim() : trimmed.replace(/^#details[^#]*#/, '').replace(/#$/, '').trim();
        return `<details class="vie-details">
          <summary class="vie-summary">${this.parseInline(summary)}</summary>
          <div class="vie-details-body">${this.parseInline(body)}</div>
        </details>`;
      }

      // 4. Align: #align=center# or #align !type=center#
      if (trimmed.startsWith('#align')) {
        const alignMatch = trimmed.match(/^#align(?:=([a-zA-Z0-9_-]+)|\s+!type=([a-zA-Z0-9_-]+))?#([\s\S]*?)#?$/);
        const alignment = alignMatch ? (alignMatch[1] || alignMatch[2] || 'center') : 'center';
        const body = alignMatch ? alignMatch[3].trim() : '';
        return `<div class="vie-align-block" style="text-align: ${escapeHtml(alignment)};">${this.parseInline(body)}</div>`;
      }

      // 5. Address: #address# Content #
      if (trimmed.startsWith('#address#')) {
        const content = trimmed.replace(/^#address#/, '').replace(/#$/, '').trim();
        return `<address class="vie-address">${this.parseInline(content)}</address>`;
      }

      // 6. Footer: #footer# Content #
      if (trimmed.startsWith('#footer#')) {
        const content = trimmed.replace(/^#footer#/, '').replace(/#$/, '').trim();
        return `<footer class="vie-doc-footer">${this.parseInline(content)}</footer>`;
      }

      // 7. Image: #img !src=... !width=... !height=... !align=centre !alt=... !title=... #
      if (trimmed.startsWith('#img')) {
        const inner = trimmed.slice(4, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const src = attrs.src || '';
        const width = attrs.width ? ` width="${escapeHtml(attrs.width)}"` : '';
        const height = attrs.height ? ` height="${escapeHtml(attrs.height)}"` : '';
        const alt = attrs.alt ? escapeHtml(attrs.alt) : 'Image';
        let alignStyle = '';
        if (attrs.align === '!centre' || attrs.align === '!center' || attrs.align === 'center' || attrs.align === 'centre') {
          alignStyle = 'display: block; margin: 1.5rem auto;';
        }
        return `<figure class="vie-figure" style="${alignStyle}">
          <img src="${escapeHtml(src)}" alt="${alt}"${width}${height} class="vie-img" />
          ${attrs.title ? `<figcaption class="vie-figcaption">${escapeHtml(attrs.title)}</figcaption>` : ''}
        </figure>`;
      }

      // 8. Audio: #audio !src=... !volume=... #
      if (trimmed.startsWith('#audio')) {
        const inner = trimmed.slice(6, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const src = attrs.src || '';
        return `<div class="vie-audio-player">
          <audio controls src="${escapeHtml(src)}" class="vie-audio" preload="metadata"></audio>
        </div>`;
      }

      // 9. Video: #video !src=... !width=... #
      if (trimmed.startsWith('#video')) {
        const inner = trimmed.slice(6, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const src = attrs.src || '';
        const width = attrs.width ? ` width="${escapeHtml(attrs.width)}"` : ' width="100%"';
        const height = attrs.height ? ` height="${escapeHtml(attrs.height)}"` : '';

        if (src.includes('youtube.com') || src.includes('youtu.be')) {
          let videoId = '';
          const ytMatch = src.match(/(?:v=|\/embed\/|youtu\.be\/)([^&?#/]+)/);
          if (ytMatch) videoId = ytMatch[1];
          return `<div class="vie-video-embed"><iframe src="https://www.youtube-nocookie.com/embed/${escapeHtml(videoId)}" frameborder="0" allowfullscreen class="vie-iframe"></iframe></div>`;
        }

        return `<div class="vie-video-player">
          <video controls src="${escapeHtml(src)}"${width}${height} class="vie-video" preload="metadata"></video>
        </div>`;
      }

      // 10. Embed: #embed !src=... !type=... !width=... !height=... #
      if (trimmed.startsWith('#embed')) {
        const inner = trimmed.slice(6, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const src = attrs.src || '';
        const w = attrs.width || '100%';
        const h = attrs.height || '350px';
        return `<div class="vie-embed-container"><iframe src="${escapeHtml(src)}" style="width:${escapeHtml(w)}; height:${escapeHtml(h)};" frameborder="0" class="vie-iframe"></iframe></div>`;
      }

      // 11. Progress bar: #progress !value=70%/100% !bar="..." #
      if (trimmed.startsWith('#progress')) {
        const inner = trimmed.slice(9, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const valStr = attrs.value || inner;
        const match = valStr.match(/([0-9.]+)%?(?:\/([0-9.]+))?/);
        const current = match ? parseFloat(match[1]) : 50;
        const max = (match && match[2]) ? parseFloat(match[2]) : 100;
        const pct = Math.round((current / max) * 100);
        return `<div class="vie-progress-container">
          <div class="vie-progress-info"><span class="vie-progress-label">Progress</span><span class="vie-progress-val">${pct}%</span></div>
          <div class="vie-progress-track"><div class="vie-progress-fill" style="width: ${pct}%;"></div></div>
        </div>`;
      }

      // 12. Meter: #meter !value=0.7 !min=0 !max=1 #
      if (trimmed.startsWith('#meter')) {
        const inner = trimmed.slice(6, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const val = attrs.value || '0.5';
        const min = attrs.min || '0';
        const max = attrs.max || '1';
        return `<div class="vie-meter-container">
          <meter value="${escapeHtml(val)}" min="${escapeHtml(min)}" max="${escapeHtml(max)}" class="vie-meter"></meter>
          <span class="vie-meter-label">${escapeHtml(val)} / ${escapeHtml(max)}</span>
        </div>`;
      }

      // 13. Form Inputs: #input !type=text !name=user !placeholder=Enter text #
      if (trimmed.startsWith('#input')) {
        const inner = trimmed.slice(6, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const type = attrs.type || 'text';
        const name = attrs.name || '';
        const placeholder = attrs.placeholder || '';

        if (type === 'radio') {
          const btn1 = attrs.button1text || 'Option 1';
          const btn2 = attrs.button2text || 'Option 2';
          const color = attrs.selected_button_color || '#11FFAA';
          return `<div class="vie-radio-group" style="--vie-radio-color: ${escapeHtml(color)};">
            <label class="vie-radio-label"><input type="radio" name="${escapeHtml(name)}" value="${escapeHtml(btn1)}" checked /> <span>${escapeHtml(btn1)}</span></label>
            <label class="vie-radio-label"><input type="radio" name="${escapeHtml(name)}" value="${escapeHtml(btn2)}" /> <span>${escapeHtml(btn2)}</span></label>
          </div>`;
        }

        return `<div class="vie-form-control"><input type="${escapeHtml(type)}" name="${escapeHtml(name)}" placeholder="${escapeHtml(placeholder)}" class="vie-input" /></div>`;
      }

      // 14. Textarea: #textarea !rows=4 !placeholder=Your message #
      if (trimmed.startsWith('#textarea')) {
        const inner = trimmed.slice(9, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        return `<div class="vie-form-control"><textarea rows="${escapeHtml(attrs.rows || '4')}" placeholder="${escapeHtml(attrs.placeholder || '')}" class="vie-textarea"></textarea></div>`;
      }

      // 15. Button: #button !type=submit !href=...# Label #
      if (trimmed.startsWith('#button')) {
        const match = trimmed.match(/^#button(?:\s+([^#]+))?#([\s\S]*?)#?$/);
        if (match) {
          const attrStr = match[1] || '';
          const label = match[2].trim() || 'Button';
          const attrs = parseAttributes(attrStr);
          if (attrs.href) {
            return `<a href="${escapeHtml(attrs.href)}" class="vie-btn">${this.parseInline(label)}</a>`;
          }
          return `<button type="${escapeHtml(attrs.type || 'button')}" class="vie-btn">${this.parseInline(label)}</button>`;
        }
      }

      // 16. Select: #select !name=role !options="Admin,User,Guest"#
      if (trimmed.startsWith('#select')) {
        const inner = trimmed.slice(7, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const opts = (attrs.options || '').split(',').map(o => o.trim()).filter(Boolean);
        const optionsHtml = opts.map(o => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('');
        return `<div class="vie-form-control"><select name="${escapeHtml(attrs.name || '')}" class="vie-select">${optionsHtml}</select></div>`;
      }

      // 17. Datalist: #datalist !id=items !options="A,B,C"#
      if (trimmed.startsWith('#datalist')) {
        const inner = trimmed.slice(9, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        const opts = (attrs.options || '').split(',').map(o => o.trim()).filter(Boolean);
        const optionsHtml = opts.map(o => `<option value="${escapeHtml(o)}">`).join('');
        return `<datalist id="${escapeHtml(attrs.id || '')}">${optionsHtml}</datalist>`;
      }

      // 18. Ruby: #ruby# Kanji | Furigana #
      if (trimmed.startsWith('#ruby')) {
        const rubyMatch = trimmed.match(/^#ruby#\s*([^|#]+)\|\s*([^#]+)#?$/);
        if (rubyMatch) {
          const base = rubyMatch[1].trim();
          const furigana = rubyMatch[2].trim();
          return `<ruby class="vie-ruby">${escapeHtml(base)}<rp>(</rp><rt>${escapeHtml(furigana)}</rt><rp>)</rp></ruby>`;
        }
      }

      // 19. External Link: #link !rel=stylesheet !href=theme.css #
      if (trimmed.startsWith('#link')) {
        const inner = trimmed.slice(5, trimmed.endsWith('#') ? -1 : undefined).trim();
        const attrs = parseAttributes(inner);
        return `<link rel="${escapeHtml(attrs.rel || 'stylesheet')}" href="${escapeHtml(attrs.href || '')}" />`;
      }

      // Default fallback
      return `<div class="vie-generic-block">${this.parseInline(trimmed)}</div>`;
    }

    parseInline(text) {
      if (!text) return '';

      // First, strictly escape any raw HTML tags!
      let out = escapeHtml(text);

      // 1. Math: $E = mc^2$
      out = out.replace(/\$([^$\n]+)\$/g, '<span class="vie-inline-math katex-inline">$$$1$$</span>');

      // 2. Links: #href# [Text] (URL) or #href !target=_blank# [Text] (URL)
      out = out.replace(/#href(?:=([^#\n]+)|\s+([^#\n]+))?#\s*\[([^\]]+)\]\s*\(([^)]+)\)/g, (match, attrStr1, attrStr2, label, url) => {
        const attrStr = attrStr1 || attrStr2 || '';
        const attrs = parseAttributes(attrStr);
        let isNewTab = attrs.target === '_blank' || attrs['new-window'] || attrStr.includes('new-window') || attrStr.includes('target=_blank');
        let rel = attrs.rel || (isNewTab ? 'noopener noreferrer' : '');
        let targetAttr = isNewTab ? ' target="_blank"' : '';
        let relAttr = rel ? ` rel="${escapeHtml(rel)}"` : '';
        return `<a href="${escapeHtml(url.trim())}" class="vie-link"${targetAttr}${relAttr}>${label.trim()}</a>`;
      });

      // 3. Bold + Italic: ***text***
      out = out.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');

      // 4. Bold: **text**
      out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

      // 5. Italic: *text*
      out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

      // 6. Underline: _text_
      out = out.replace(/_([^_]+)_/g, '<u class="vie-underline">$1</u>');

      // 7. Strikethrough: ~text~
      out = out.replace(/~([^~]+)~/g, '<del class="vie-strike">$1</del>');

      // 8. Highlight / Mark: ==text==
      out = out.replace(/==([^=]+)==/g, '<mark class="vie-mark">$1</mark>');

      // 9. Subscript: ;;text;;
      out = out.replace(/;;([^;]+);;/g, '<sub class="vie-sub">$1</sub>');

      // 10. Superscript: ::text::
      out = out.replace(/::([^:]+)::/g, '<sup class="vie-sup">$1</sup>');

      // 11. Inline Quotes: "'text'"
      out = out.replace(/"'([^']+)'"/g, '<q class="vie-q">$1</q>');

      // 12. Citation: --text--
      out = out.replace(/--([^-]+)--/g, '<cite class="vie-cite">$1</cite>');

      // 13. Inline Code: ```code```, ``code``, `code`
      out = out.replace(/`{1,3}([^`]+)`{1,3}/g, '<code class="vie-inline-code">$1</code>');

      // 14. Keycaps: #kbd# Key # or [[Key]]
      out = out.replace(/#kbd#\s*([^#]+)\s*#/g, '<kbd class="vie-kbd">$1</kbd>');
      out = out.replace(/\[\[([^\]]+)\]\]/g, '<kbd class="vie-kbd">$1</kbd>');

      // 15. Word Break: #wbr#
      out = out.replace(/#wbr#/g, '<wbr>');

      // 16. Inserted Text: #ins# text #
      out = out.replace(/#ins#\s*([^#]+)\s*#/g, '<ins class="vie-ins">$1</ins>');

      // 17. Small Text: #small# text #
      out = out.replace(/#small#\s*([^#]+)\s*#/g, '<small class="vie-small">$1</small>');

      // 18. Sample / Output: #samp# text #
      out = out.replace(/#samp#\s*([^#]+)\s*#/g, '<samp class="vie-samp">$1</samp>');

      // 19. Variable: #var# text #
      out = out.replace(/#var#\s*([^#]+)\s*#/g, '<var class="vie-var">$1</var>');

      // 20. Text Color: #col=COLOR# text #
      out = out.replace(/#col=([^#]+)#\s*([^#]+)\s*#/g, (m, color, txt) => {
        return `<span style="color: ${escapeHtml(color.trim())};">${txt.trim()}</span>`;
      });

      // 21. Background Color: #background_col=COLOR# text #
      out = out.replace(/#background_col=([^#]+)#\s*([^#]+)\s*#/g, (m, bg, txt) => {
        return `<span style="background-color: ${escapeHtml(bg.trim())}; padding: 0.1em 0.3em; border-radius: 4px;">${txt.trim()}</span>`;
      });

      // 22. Font Size: #fontsize=18# text # or #fontsize !size=18# text # or #size=1.2em# text #
      out = out.replace(/#fontsize(?:=([0-9]+)|\s+!size=([0-9]+))#\s*([^#]+)\s*#/g, (m, sz1, sz2, txt) => {
        const sz = sz1 || sz2;
        return `<span style="font-size: ${escapeHtml(sz)}px;">${txt.trim()}</span>`;
      });
      out = out.replace(/#size=([^#]+)#\s*([^#]+)\s*#/g, (m, sz, txt) => {
        return `<span style="font-size: ${escapeHtml(sz.trim())};">${txt.trim()}</span>`;
      });

      // 23. Spoiler Blur: #class=spoiler# text #
      out = out.replace(/#class=spoiler#\s*([^#]+)\s*#/g, '<span class="vie-spoiler" onclick="this.classList.toggle(\'revealed\')">$1</span>');

      // 24. Badge: #class=badge# text #
      out = out.replace(/#class=badge#\s*([^#]+)\s*#/g, '<span class="vie-badge">$1</span>');

      // 25. Time Stamp: #time !datetime=... !display=... # or #time_datetime=YYYY-MM-DD_Display #
      out = out.replace(/#time(?:\s+!datetime=([^!#]+))?(?:\s+!display=([^!#]+))?#\s*([^#]*)#?/g, (m, dt, disp, inner) => {
        const datetime = (dt || '').trim();
        const display = (disp || inner || '').trim();
        return `<time datetime="${escapeHtml(datetime)}" class="vie-time">${escapeHtml(display)}</time>`;
      });
      out = out.replace(/#time_datetime=([^_#]+)_([^#]+)#/g, (m, dt, disp) => {
        return `<time datetime="${escapeHtml(dt.trim())}" class="vie-time">${disp.trim()}</time>`;
      });

      // 26. Abbreviation: #ABBR# Description # or #abbr !term=ABBR !title=Description #
      out = out.replace(/#abbr\s+!term=([a-zA-Z0-9]+)\s+!title=([^#]+)#/g, (m, term, title) => {
        return `<abbr title="${escapeHtml(title.trim())}" class="vie-abbr">${escapeHtml(term)}</abbr>`;
      });
      out = out.replace(/#([A-Z0-9]{2,10})#\s*([^#]+)\s*#/g, (m, abbr, desc) => {
        return `<abbr title="${escapeHtml(desc.trim())}" class="vie-abbr">${escapeHtml(abbr)}</abbr>`;
      });

      // 27. Footnote References: [^1]
      out = out.replace(/\[\^([a-zA-Z0-9_-]+)\]/g, '<sup class="vie-fn-ref"><a href="#fn-$1">[$1]</a></sup>');

      // 28. Line break: \n or \
      out = out.replace(/\\n/g, '<br />');

      return out;
    }

    generateTocHtml() {
      if (this.headers.length === 0) return '';
      let html = '<div class="vie-toc-box"><div class="vie-toc-title">📋 Table of Contents</div><ul class="vie-toc-list">';
      for (const h of this.headers) {
        const indentClass = `toc-level-${h.level}`;
        html += `<li class="${indentClass}"><a href="#${escapeHtml(h.anchor)}">${escapeHtml(h.title)}</a></li>`;
      }
      html += '</ul></div>';
      return html;
    }

    generateFootnotesHtml() {
      let html = '<div class="vie-footnotes-section"><hr class="vie-hr vie-hr-standard" /><div class="vie-fn-title">Footnotes</div><ol class="vie-fn-list">';
      for (const [id, note] of Object.entries(this.footnotes)) {
        html += `<li id="fn-${escapeHtml(id)}">${note} <a href="#fnref-${escapeHtml(id)}" class="vie-fn-back">↩</a></li>`;
      }
      html += '</ol></div>';
      return html;
    }
  }

  // Export
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = VieParser;
  } else {
    global.VieParser = VieParser;
  }
})(typeof window !== 'undefined' ? window : this);
