let explainBtn = null;
let panel = null;

function removeBtn() {
  if (explainBtn) {
    explainBtn.remove();
    explainBtn = null;
  }
}

function removePanel() {
  if (panel) {
    panel.remove();
    panel = null;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderMarkdown(text) {
  const lines = escapeHtml(text).split('\n');
  const blocks = [];
  let listItems = null;
  let paragraph = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(`<p>${paragraph.join(' ')}</p>`);
      paragraph = [];
    }
  };
  const flushList = () => {
    if (listItems) {
      blocks.push(`<ol>${listItems.map((li) => `<li>${li}</li>`).join('')}</ol>`);
      listItems = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const numbered = line.match(/^\d+\.\s+(.*)/);
    if (numbered) {
      flushParagraph();
      listItems = listItems || [];
      listItems.push(numbered[1]);
      continue;
    }
    flushList();
    if (line === '') {
      flushParagraph();
    } else {
      paragraph.push(line);
    }
  }
  flushList();
  flushParagraph();

  return blocks
    .join('')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

document.addEventListener('mouseup', (e) => {
  if (e.target === explainBtn) return;
  removeBtn();
  const point = { x: e.clientX, y: e.clientY };
  // run on the next tick so the browser has finished updating the
  // selection before we read it
  setTimeout(() => checkSelection(point), 0);
}, true);

function checkSelection(point) {
  const sel = window.getSelection();
  const text = sel ? sel.toString().trim() : '';
  if (text.length < 8 || !sel.rangeCount) return;

  explainBtn = document.createElement('button');
  explainBtn.textContent = '✨ Explain';
  explainBtn.className = 'cx-explain-btn';
  explainBtn.style.top = `${Math.max(point.y - 36, 4)}px`;
  explainBtn.style.left = `${point.x}px`;

  explainBtn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    showPanel(point, text);
    removeBtn();
  });

  document.body.appendChild(explainBtn);
}

document.addEventListener('mousedown', (e) => {
  if (e.target !== explainBtn) removeBtn();
  if (panel && !panel.contains(e.target)) removePanel();
}, true);

function showPanel(point, code) {
  removePanel();

  const panelWidth = 380;
  const left = Math.min(point.x, window.innerWidth - panelWidth - 16);
  const top = Math.min(point.y + 16, window.innerHeight - 120);

  panel = document.createElement('div');
  panel.className = 'cx-explain-panel';
  panel.style.top = `${Math.max(top, 8)}px`;
  panel.style.left = `${Math.max(left, 8)}px`;
  panel.innerHTML = `
    <div class="cx-header">
      <span>Explaining code…</span>
      <button class="cx-close">×</button>
    </div>
    <div class="cx-body"><div class="cx-spinner"></div></div>
  `;
  panel.querySelector('.cx-close').addEventListener('click', removePanel);
  document.body.appendChild(panel);

  chrome.runtime.sendMessage({ type: 'EXPLAIN_CODE', code }, (response) => {
    if (!panel) return;
    const body = panel.querySelector('.cx-body');
    const header = panel.querySelector('.cx-header span');

    if (!response || response.error) {
      header.textContent = 'Error';
      body.textContent = response?.error || 'Something went wrong.';
      return;
    }

    header.textContent = 'Explanation';
    let html = `<div class="cx-explanation">${renderMarkdown(response.explanation)}</div>`;
    if (response.reasoning) {
      html += `<details class="cx-reasoning"><summary>Show reasoning</summary><pre>${escapeHtml(response.reasoning)}</pre></details>`;
    }
    body.innerHTML = html;
  });
}
