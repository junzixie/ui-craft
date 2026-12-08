(() => {
  const works = Array.isArray(window.UI_CRAFT_WORKS) ? window.UI_CRAFT_WORKS : [];
  let activeArch = 'all';
  let activeCat = 'all';
  let currentList = [];
  let currentIdx = 0;
  let vpMode = 'desktop';
  let zoomOffset = 1;
  let lastTrigger = null;

  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  async function copyText(txt, okMsg = '已复制到剪贴板') {
    try {
      await navigator.clipboard.writeText(txt);
      showToast(okMsg);
    } catch {
      showToast('已选中口令，请手动复制');
    }
  }

  // Render archetype tabs
  function renderArchTabs() {
    const counts = new Map();
    for (const w of works) {
      counts.set(w.archetype, (counts.get(w.archetype) || 0) + 1);
    }
    const tabsEl = document.getElementById('arch-tabs');
    const entries = [['all', works.length], ...counts.entries()];
    tabsEl.innerHTML = entries
      .map(([name, cnt]) => {
        const label = name === 'all' ? '全部' : name;
        const active = activeArch === name ? 'active' : '';
        return `<button class="arch-tab ${active}" type="button" data-arch="${name}">
          <span>${label}</span><span class="arch-count">${cnt}</span>
        </button>`;
      })
      .join('');

    tabsEl.querySelectorAll('.arch-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeArch = btn.dataset.arch;
        renderArchTabs();
        renderGallery();
      });
    });
  }

  function filteredWorks() {
    return works.filter((w) => {
      if (activeArch !== 'all' && w.archetype !== activeArch) return false;
      if (activeCat !== 'all' && w.category !== activeCat) return false;
      return true;
    });
  }

  function renderGallery() {
    currentList = filteredWorks();
    const grid = document.getElementById('gallery-grid');
    document.getElementById('gallery-count').textContent = `共 ${currentList.length} 件 · 点击卡片进入全屏实机交互台`;

    grid.innerHTML = currentList
      .map(
        (w, i) => `
        <button class="work-card" type="button" data-index="${i}" aria-label="${w.title} · ${w.category} · ${w.archetype}">
          <div class="work-thumb">
            <img src="${w.cover}" alt="${w.title} 桌面实机截图" loading="lazy">
            <span class="work-badge">${w.archetype}</span>
          </div>
          <div class="work-meta">
            <span class="work-title">${w.title}</span>
            <span class="work-sub">${w.skeleton}</span>
          </div>
        </button>`
      )
      .join('');

    grid.querySelectorAll('.work-card').forEach((card) => {
      card.addEventListener('click', () => {
        lastTrigger = card;
        openPreview(Number(card.dataset.index));
      });
    });
  }

  // Modal preview logic
  const modal = document.getElementById('preview-modal');
  const shell = document.getElementById('preview-shell');
  const vpEl = document.getElementById('iframe-viewport');
  const frameEl = document.getElementById('iframe-frame');
  const iframeEl = document.getElementById('live-iframe');

  function layoutIframe() {
    if (modal.hidden) return;
    const rawW = vpMode === 'desktop' ? 1440 : 390;
    const rawH = vpMode === 'desktop' ? 900 : 844;
    const availW = Math.max(240, vpEl.clientWidth);
    const availH = Math.max(240, vpEl.clientHeight);
    const fitScale = Math.min(availW / rawW, availH / rawH, 1);
    const scale = Math.max(0.2, Math.min(1.25, fitScale * zoomOffset));

    iframeEl.style.width = `${rawW}px`;
    iframeEl.style.height = `${rawH}px`;
    iframeEl.style.transform = `scale(${scale})`;
    frameEl.style.width = `${Math.round(rawW * scale)}px`;
    frameEl.style.height = `${Math.round(rawH * scale)}px`;

    document.getElementById('btn-zoom-fit').textContent = `${Math.round(scale * 100)}%`;
  }

  function loadWorkIntoModal() {
    const w = currentList[currentIdx];
    if (!w) return;
    document.getElementById('modal-index').textContent = `${currentIdx + 1} / ${currentList.length}`;
    document.getElementById('modal-meta').textContent = `${w.category} · ${w.archetype}`;
    document.getElementById('modal-title').textContent = w.title;
    document.getElementById('modal-lint').textContent = w.lintPassed
      ? `ui-lint 实机体检：0 告警 · 打磨 ${w.rounds} 轮`
      : `ui-lint 体检提示：${w.lintIssues} 项 · 打磨 ${w.rounds} 轮`;
    document.getElementById('modal-north-star').textContent = w.northStar;
    document.getElementById('modal-skeleton').textContent = `首屏骨架：${w.skeleton}`;

    const promptEl = document.getElementById('modal-prompt');
    promptEl.textContent = w.prompt;
    promptEl.classList.add('collapsed');
    document.getElementById('btn-expand-prompt').textContent = '展开全部';
    document.getElementById('btn-open-standalone').href = w.entry;

    // Assign src immediately (zero splash delay per motion-recipes.md)
    iframeEl.src = w.entry;
    requestAnimationFrame(layoutIframe);
  }

  function openPreview(idx) {
    if (!currentList.length) return;
    currentIdx = ((idx % currentList.length) + currentList.length) % currentList.length;
    zoomOffset = 1;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    loadWorkIntoModal();
    document.getElementById('btn-close-preview').focus();
  }

  function closePreview() {
    modal.hidden = true;
    iframeEl.src = 'about:blank';
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  document.getElementById('btn-close-preview').addEventListener('click', closePreview);
  document.getElementById('btn-prev-work').addEventListener('click', () => {
    currentIdx = (currentIdx - 1 + currentList.length) % currentList.length;
    loadWorkIntoModal();
  });
  document.getElementById('btn-next-work').addEventListener('click', () => {
    currentIdx = (currentIdx + 1) % currentList.length;
    loadWorkIntoModal();
  });

  document.getElementById('btn-vp-desktop').addEventListener('click', () => {
    vpMode = 'desktop';
    zoomOffset = 1;
    document.getElementById('btn-vp-desktop').classList.add('active');
    document.getElementById('btn-vp-mobile').classList.remove('active');
    layoutIframe();
  });
  document.getElementById('btn-vp-mobile').addEventListener('click', () => {
    vpMode = 'mobile';
    zoomOffset = 1;
    document.getElementById('btn-vp-mobile').classList.add('active');
    document.getElementById('btn-vp-desktop').classList.remove('active');
    layoutIframe();
  });

  document.getElementById('btn-gray-mode').addEventListener('click', (e) => {
    frameEl.classList.toggle('grayscale');
    e.currentTarget.classList.toggle('active');
  });

  document.getElementById('btn-toggle-sidebar').addEventListener('click', (e) => {
    const collapsed = shell.classList.toggle('sidebar-collapsed');
    e.currentTarget.textContent = collapsed ? '展开信息' : '收起信息';
    setTimeout(layoutIframe, 60);
  });

  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    zoomOffset = Math.max(0.5, zoomOffset - 0.15);
    layoutIframe();
  });
  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    zoomOffset = Math.min(1.6, zoomOffset + 0.15);
    layoutIframe();
  });
  document.getElementById('btn-zoom-fit').addEventListener('click', () => {
    zoomOffset = 1;
    layoutIframe();
  });

  document.getElementById('btn-expand-prompt').addEventListener('click', (e) => {
    const box = document.getElementById('modal-prompt');
    const isCollapsed = box.classList.toggle('collapsed');
    e.currentTarget.textContent = isCollapsed ? '展开全部' : '收起';
  });
  document.getElementById('btn-copy-prompt').addEventListener('click', () => {
    copyText(document.getElementById('modal-prompt').textContent, '已复制提示词');
  });

  // Topbar & Featured Card actions
  document.getElementById('cat-select').addEventListener('change', (e) => {
    activeCat = e.target.value;
    renderGallery();
  });

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copy));
  });
  document.getElementById('btn-copy-skill').addEventListener('click', () => {
    copyText('用 ui-craft 按 L2 翻新这个页面，先留基线截图再从 Token 源头改，别动业务逻辑。', '已复制 ui-craft 调用口令');
  });

  document.getElementById('btn-open-reno').addEventListener('click', () => {
    const idx = currentList.findIndex((w) => w.slug === 'renovation-demo');
    lastTrigger = document.getElementById('btn-open-reno');
    openPreview(idx >= 0 ? idx : 0);
  });
  document.getElementById('btn-open-first').addEventListener('click', () => {
    lastTrigger = document.getElementById('btn-open-first');
    openPreview(0);
  });

  // Card 3 live segmented control
  const segThumb = document.getElementById('seg-thumb');
  const motionMs = document.getElementById('motion-ms');
  document.querySelectorAll('.seg-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      const ms = btn.dataset.ms;
      document.querySelectorAll('.seg-opt').forEach((b) => b.classList.toggle('active', b === btn));
      segThumb.style.transitionDuration = `${ms}ms`;
      segThumb.style.transform = `translateX(${idx * 100}%)`;
      motionMs.textContent = `${ms}ms`;
    });
  });

  // Guide Modal
  const guideModal = document.getElementById('guide-modal');
  document.getElementById('btn-guide').addEventListener('click', () => {
    lastTrigger = document.getElementById('btn-guide');
    guideModal.hidden = false;
    document.body.style.overflow = 'hidden';
  });
  document.getElementById('btn-close-guide').addEventListener('click', () => {
    guideModal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  });
  document.getElementById('btn-copy-guide').addEventListener('click', () => {
    copyText(document.getElementById('guide-cmd').textContent, '已复制收录命令');
  });

  window.addEventListener('resize', layoutIframe);
  window.addEventListener('keydown', (e) => {
    if (!modal.hidden) {
      if (e.key === 'Escape') closePreview();
      if (e.key === 'ArrowLeft') {
        currentIdx = (currentIdx - 1 + currentList.length) % currentList.length;
        loadWorkIntoModal();
      }
      if (e.key === 'ArrowRight') {
        currentIdx = (currentIdx + 1) % currentList.length;
        loadWorkIntoModal();
      }
    } else if (!guideModal.hidden && e.key === 'Escape') {
      guideModal.hidden = true;
      document.body.style.overflow = '';
    }
  });

  renderArchTabs();
  renderGallery();
})();
