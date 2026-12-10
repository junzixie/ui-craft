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
    vpMode = window.innerWidth < 768 ? 'mobile' : 'desktop';
    document.getElementById('btn-vp-mobile').classList.toggle('active', vpMode === 'mobile');
    document.getElementById('btn-vp-desktop').classList.toggle('active', vpMode === 'desktop');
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

  // Visual Prompt Wizard
  const WIZ_MODES = [
    { id: 'reno', title: '存量 L2 去 AI 味翻新', desc: '保留骨架与业务，从 Token 与组件源头去 AI 味' },
    { id: 'art', title: '艺术落地页（0→1）', desc: '5 幕叙事节拍 + 物理世界观 + 1 段滚动叙事' },
    { id: 'app', title: '产品工作台 / 后台', desc: '首屏直达数据与操作，零营销横幅，四态闭环' },
    { id: 'compare', title: '3 方向防换皮对比', desc: '先出 3 套真差异方向卡，按需生成 compare.html' },
  ];

  const WIZ_ANCHORS = [
    { id: 'darkroom', name: '1. 赤陶暗房', bg: '#0E0C0B', accent: '#D94E28', desc: '赤陶暗房（Darkroom Film：#0E0C0B 深底 + #D94E28 安全灯赤橙，微细颗粒与快门阻尼）' },
    { id: 'glacier', name: '2. 极地折射', bg: '#F2F6FA', accent: '#0284C7', desc: '极地折射（Optical Glacier：#F2F6FA 冰白底 + #0284C7 冰川青蓝，高折射毛玻璃）' },
    { id: 'moss', name: '3. 潮湿苔藓温室', bg: '#F4F2EC', accent: '#2E5A3C', desc: '潮湿苔藓温室（Sunlit Conservatory：#F4F2EC 温润纸面 + #2E5A3C 深苔绿，自然大留白）' },
    { id: 'ink', name: '4. 宣纸版画', bg: '#FAF7F0', accent: '#B83823', desc: '宣纸版画（Ink & Vermilion：#FAF7F0 宣纸底 + #B83823 朱砂印泥，1px 墨线与竖排索引）' },
    { id: 'swiss', name: '5. 瑞士印刷海报', bg: '#FFFFFF', accent: '#1D4ED8', desc: '瑞士印刷海报（Swiss Editorial Grid：#FFFFFF 纯白底 + #1D4ED8 克莱因蓝，严苛网格与字阶反差）' },
    { id: 'instrument', name: '6. 工业仪器台', bg: '#101113', accent: '#F59E0B', desc: '工业仪器台（Precision Instrument：#101113 哑光铝黑 + #F59E0B 信号琥珀，精密刻度）' },
    { id: 'xray', name: '7. 光学暗箱', bg: '#090D14', accent: '#38BDF8', desc: '光学暗箱（X-Ray Blueprint：#090D14 深靛黑 + #38BDF8 透视线蓝，0.5px 剖面线稿）' },
    { id: 'cotton', name: '8. 棉纸活版印刷', bg: '#F7F4EE', accent: '#8C5332', desc: '棉纸活版印刷（Cotton Letterpress：#F7F4EE 棉纸底 + #8C5332 焦糖棕，衬线大字配无衬线正文）' },
  ];

  let wizMode = 'reno';
  let wizAnchor = 'swiss';
  const wizardModal = document.getElementById('wizard-modal');
  const wizSkeletonEl = document.getElementById('wiz-skeleton');
  const wizProductEl = document.getElementById('wiz-product');
  const wizLintEl = document.getElementById('wiz-lint');
  const wizSafeEl = document.getElementById('wiz-safe');
  const wizOutEl = document.getElementById('wizard-output');

  function buildWizardPrompt() {
    const anchor = WIZ_ANCHORS.find((a) => a.id === wizAnchor) || WIZ_ANCHORS[4];
    const sk = wizSkeletonEl.value;
    const prod = (wizProductEl.value || '').trim() || '当前页面 / 产品';
    const lines = [];

    if (wizMode === 'reno') {
      lines.push(`请使用 ui-craft（v4.5）按【L2 存量去 AI 味翻新】优化「${prod}」：`);
      lines.push('1. 先运行 project-radar.mjs 与 ui-lint.mjs 保存基线截图与 JSON 报告（baseline-report.json）。');
      lines.push(`2. 统一按「${anchor.desc}」梳理 Design Token 与共享组件，清掉多余 4 边套娃框、彩底小圆圈与状态胶囊堆砌。`);
      if (sk !== 'auto') lines.push(`3. 局部排版节奏对齐「${sk}」骨架，同时严格保留原路由与核心交互入口。`);
    } else if (wizMode === 'art') {
      lines.push(`请使用 ui-craft（v4.5）为「${prod}」设计并实现一套【艺术落地页】：`);
      lines.push(`1. 视觉世界观锁死「${anchor.desc}」，严禁混搭第二套风格或使用 AI 紫渐变模板。`);
      lines.push(sk === 'auto'
        ? '2. 动手前先跑 match-recipe.mjs 定设计北极星，按 5 幕黄金叙事节拍构建首屏到收口，并加入 1 段克制的滚动叙事或真实互动切片。'
        : `2. 首屏骨架严格采用「${sk}」，按 5 幕黄金叙事节拍铺排，并加入 1 段克制的滚动叙事或真实互动切片。`);
    } else if (wizMode === 'app') {
      lines.push(`请使用 ui-craft（v4.5）为「${prod}」设计并实现一套【产品工作台 / 后台】：`);
      lines.push('1. 首屏直接露出真实核心数据与操作区，严禁放营销大横幅；补齐空态、加载态、报错态与成功反馈四态闭环。');
      lines.push(`2. 表面与色温采用「${anchor.desc}」，数字列统一 tabular-nums，表单弹窗保证键盘与焦距可用性。`);
    } else {
      lines.push(`请使用 ui-craft（v4.5）为「${prod}」启动【3 方向防换皮探索】：`);
      lines.push('1. 先运行 match-recipe.mjs 输出 3 套在首屏骨架、主视觉类型、控件语法上最多仅允许 1 项相同的文字方向卡（拒绝亮/暗/暖换皮）。');
      lines.push(`2. 其中主推方向可参考「${anchor.desc}」${sk !== 'auto' ? `与「${sk}」骨架` : ''}；等我确认后，再按需用 build-compare.mjs 生成离线同屏灰度对比页 compare.html。`);
    }

    if (wizSafeEl.checked) {
      lines.push('• 工程红线：严禁改动现有后端接口契约与核心业务逻辑，不引入冗余重型框架。');
    }
    if (wizLintEl.checked) {
      lines.push('• 交付门禁：完成后实跑 node scripts/ui-lint.mjs --diff --check-file 验证 20 项体检清零且 0 运行时报错，并完成独立盲审验收。');
    }
    wizOutEl.textContent = lines.join('\n');
  }

  function renderWizardControls() {
    const modesEl = document.getElementById('wiz-modes');
    modesEl.innerHTML = WIZ_MODES.map((m) => `
      <button type="button" class="wiz-mode-btn ${wizMode === m.id ? 'active' : ''}" data-mode="${m.id}">
        <span class="wiz-mode-title">${m.title}</span>
        <span class="wiz-mode-desc">${m.desc}</span>
      </button>
    `).join('');
    modesEl.querySelectorAll('.wiz-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        wizMode = btn.dataset.mode;
        wizSafeEl.checked = wizMode === 'reno';
        renderWizardControls();
        buildWizardPrompt();
      });
    });

    const anchorsEl = document.getElementById('wiz-anchors');
    anchorsEl.innerHTML = WIZ_ANCHORS.map((a) => `
      <button type="button" class="wiz-anchor-btn ${wizAnchor === a.id ? 'active' : ''}" data-anchor="${a.id}">
        <span class="wiz-swatch" style="background:${a.bg}"><span class="wiz-swatch-accent" style="background:${a.accent}"></span></span>
        <span>${a.name}</span>
      </button>
    `).join('');
    anchorsEl.querySelectorAll('.wiz-anchor-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        wizAnchor = btn.dataset.anchor;
        renderWizardControls();
        buildWizardPrompt();
      });
    });
  }

  function openWizard() {
    lastTrigger = document.getElementById('btn-wizard');
    renderWizardControls();
    buildWizardPrompt();
    wizardModal.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeWizard() {
    wizardModal.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') lastTrigger.focus();
  }

  document.getElementById('btn-wizard').addEventListener('click', openWizard);
  document.getElementById('btn-close-wizard').addEventListener('click', closeWizard);
  wizSkeletonEl.addEventListener('change', buildWizardPrompt);
  wizProductEl.addEventListener('input', buildWizardPrompt);
  wizLintEl.addEventListener('change', buildWizardPrompt);
  wizSafeEl.addEventListener('change', buildWizardPrompt);
  document.getElementById('btn-reset-wizard').addEventListener('click', () => {
    wizMode = 'reno';
    wizAnchor = 'swiss';
    wizSkeletonEl.value = 'auto';
    wizProductEl.value = '';
    wizLintEl.checked = true;
    wizSafeEl.checked = true;
    renderWizardControls();
    buildWizardPrompt();
  });
  document.getElementById('btn-copy-wizard').addEventListener('click', () => {
    copyText(wizOutEl.textContent, '已复制 ui-craft v4.5 定制口令');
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
    } else if (!wizardModal.hidden && e.key === 'Escape') {
      closeWizard();
    }
  });

  renderArchTabs();
  renderGallery();

  // Dismissible 3-second onboarding strip
  const onboardEl = document.getElementById('onboard-strip');
  const dismissBtn = document.getElementById('btn-dismiss-onboard');
  if (onboardEl) {
    try {
      if (localStorage.getItem('ui_craft_onboard_seen') === '1') onboardEl.hidden = true;
    } catch {}
    if (dismissBtn) {
      dismissBtn.addEventListener('click', () => {
        onboardEl.hidden = true;
        try { localStorage.setItem('ui_craft_onboard_seen', '1'); } catch {}
      });
    }
  }
})();
