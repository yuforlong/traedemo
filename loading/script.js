//
// 字符加载动画精选 - 模块化前端实现
// 结构说明：
// 1) SpinnerRegistry：集中管理动画集合与扩展入口
// 2) AnimationEngine：使用 requestAnimationFrame 实现顺滑循环（含 setInterval 兜底）
// 3) UIController：渲染网格、绑定交互、驱动预览与速度
// 4) Clipboard：一键复制 HTML / CSS / JS / 纯 ASCII 文本
// 5) Validator：校验并解析自定义字符序列
//
// 关键设计原则：
// - 提前返回、减少嵌套；轻量 DOM 更新确保性能
// - 像素级对齐：固定行高与字距；避免抖动布局
// - 可访问性：合理 ARIA；尊重减少动画偏好
// - 易扩展：新增序列只需注册到 SpinnerRegistry

(function () {
  // SpinnerRegistry：集中维护所有内置动画序列
  const SpinnerRegistry = (() => {
    /**
     * 动画项结构：
     * id: 唯一标识
     * name: 中文名称（优雅、描述性）
     * frames: 字符帧数组（按展示顺序）
     * previewSpeed: 网格预览的默认速度（毫秒）
     */
    const items = [
      { id: 'snow-bloom', name: '雪花渐启', frames: ['✽','✻','✶','✢','✶','✻','✽'], previewSpeed: 300 },
      { id: 'diamond-chain', name: '菱钻序列', frames: ['◇','◆','◈','❖','◈','◆','◇'], previewSpeed: 300 },
      { id: 'floral-verse', name: '花语回环', frames: ['❀','❁','❃','❋','✿','❋','❃','❁','❀'], previewSpeed: 350 },
      { id: 'lunar-cycle', name: '月相循环', frames: ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘','🌑'], previewSpeed: 300 },
      { id: 'ascii-line', name: 'ASCII 线条', frames: ['|','/','-','\\','|'], previewSpeed: 200 },
      { id: 'dots-wave', name: '点阵涟漪', frames: ['∙','•','●','•','∙'], previewSpeed: 260 },
      { id: 'arrows-spin', name: '箭头旋转', frames: ['←','↑','→','↓','←','↑','→','↓'], previewSpeed: 280 },
      { id: 'quarter-block', name: '方块游走', frames: ['▖','▘','▝','▗'], previewSpeed: 240 },
      { id: 'orbits', name: '轨道推进', frames: ['◌','◔','◑','◕','●','◕','◑','◔','◌'], previewSpeed: 300 },
      { id: 'tri-spin', name: '三角回转', frames: ['▲','▶','▼','◀','▲'], previewSpeed: 250 },
      // 心动频率：使用缩放驱动消除不同心形字符的宽度跳变
      { id: 'hearts', name: '心动频率', frames: { type: 'scale', glyph: '❤', amplitudes: [0.88, 0.97, 1.08, 0.97] }, previewSpeed: 240 },
      { id: 'sun-crown', name: '日冕闪耀', frames: ['☼','☀','☼','☀'], previewSpeed: 300 },
      { id: 'sandglass', name: '沙漏流转', frames: ['⌛','⏳','⌛','⏳'], previewSpeed: 300 },
      { id: 'swirl', name: '旋涡引力', frames: ['↻','↺','↻','↺'], previewSpeed: 220 },
      { id: 'star-path', name: '星轨点亮', frames: ['✦','✧','✦','✧'], previewSpeed: 260 },
      { id: 'progress-bar', name: '进度填充', frames: ['▏','▎','▍','▌','▋','▊','▉','█','▉','▊','▋','▌','▍','▎'], previewSpeed: 180 },
      { id: 'volume-bars', name: '音量脉冲', frames: ['▁','▂','▃','▅','▆','▇','▆','▅','▃','▂','▁'], previewSpeed: 180 },
      { id: 'bubbles', name: '气泡升腾', frames: ['·','o','O','o','·'], previewSpeed: 240 },
      { id: 'leaves', name: '叶脉回春', frames: ['🍃','🍂','🍁','🍂','🍃'], previewSpeed: 320 },
      { id: 'flames', name: '焰心跃动', frames: ['᛫','᛬','᛭','᛬','᛫'], previewSpeed: 240 },
      { id: 'clock-hints', name: '时钟刻度', frames: ['🕛','🕘','🕓','🕡','🕛'], previewSpeed: 300 },
      { id: 'petals', name: '花瓣旋舞', frames: ['❂','❁','❀','❁','❂'], previewSpeed: 260 },
      // 参考优秀示例进行扩展与优化 —— 保证字符宽度稳定与节奏优雅
      { id: 'quarter-circle', name: '象限回环', frames: ['◴','◷','◶','◵'], previewSpeed: 220 },
      { id: 'braille-wave', name: '盲文流波', frames: ['⠁','⠂','⠄','⠂'], previewSpeed: 180 },
      { id: 'chevron-flow', name: '羽尖穿行', frames: ['❯','❯❯','❯❯❯','❯❯','❯'], previewSpeed: 200 },
      { id: 'snake-zig', name: '蛇形折线', frames: ['╲','╱','╲','╱'], previewSpeed: 200 },
      { id: 'wave-arc', name: '弧波递进', frames: ['∿','∿∿','∿∿∿','∿∿','∿'], previewSpeed: 240 },
      { id: 'ring-dots', name: '光环点织', frames: ['∙','∙∙','∙∙∙','∙∙','∙'], previewSpeed: 220 },
      { id: 'tri-loom', name: '三尖织纹', frames: ['⟡','✦','⟡','✦'], previewSpeed: 240 },
      // 阴阳轮转：使用象限圆模拟旋转效果，避免两个完全相同的☯导致无变化
      { id: 'yin-yang', name: '阴阳轮转', frames: ['◐','◓','◑','◒'], previewSpeed: 220 },
      { id: 'comet-tail', name: '彗星拖尾', frames: ['✸','✸·','✸··','·✸·','··✸','·✸·','✸··','✸·'], previewSpeed: 180 },
      // 环形进度：采用填充递进（○→●），与阴阳轮转的象限旋转（◐◓◑◒）区分
      { id: 'ring-progress', name: '环形进度', frames: ['○','◔','◑','◕','●','◕','◑','◔','○'], previewSpeed: 200 },
      { id: 'bars-sweep', name: '条幅扫掠', frames: ['▎','▍','▌','▋','▊','▉','█','▉','▊','▋','▌','▍','▎'], previewSpeed: 160 }
    ];
    // 补充两个稳定宽度的示例，帮助默认展示栅格更均衡对齐
    items.push(
      { id: 'square-pulse', name: '方块脉动', frames: ['■','□','■','□'], previewSpeed: 220 },
      { id: 'plus-rotate', name: '十字轮转', frames: ['✚','✛','✜','✛'], previewSpeed: 220 }
    );

    // 供“添加到列表”使用的自定义项计数器
    let customCount = 1;

    return {
      all: () => items.slice(), // 避免外部直接修改内部数组
      addCustom: (frames) => {
        const id = `custom-${customCount++}`;
        const name = `自定义序列 ${customCount - 1}`;
        items.push({ id, name, frames, previewSpeed: 280 });
        return { id, name, frames };
      },
      getById: (id) => items.find(i => i.id === id) || null,
    };
  })();

  // 预览模块已移除：无需 AnimationEngine，所有卡片预览由统一Ticker驱动

  // GridPreviewTicker：统一驱动所有卡片的小预览，避免为每卡片单独循环导致性能问题
  const GridPreviewTicker = (() => {
    // 统一Ticker驱动卡片预览；速度由滑块控制
    let rafId = 0;
    let lastTs = 0;
    let step = 0;
    let intervalMs = 200; // 默认200ms
    const cards = new Map();

    function render() {
      cards.forEach(({ el, frames }) => {
        if (!frames) return;
        if (Array.isArray(frames)) {
          if (!frames.length) return;
          const idx = step % frames.length;
          el.textContent = frames[idx];
        } else if (frames.type === 'scale') {
          el.textContent = frames.glyph || '❤';
        }
      });
    }
    function loop(ts) {
      if (!lastTs) lastTs = ts;
      const delta = ts - lastTs;
      if (delta >= intervalMs) {
        lastTs = ts;
        step++;
        render();
      }
      rafId = requestAnimationFrame(loop);
    }
    return {
      register: (id, el, frames) => { cards.set(id, { el, frames }); },
      start: () => {
        if (rafId) cancelAnimationFrame(rafId);
        lastTs = 0;
        rafId = requestAnimationFrame(loop);
      },
      setSpeed: (ms) => { intervalMs = Math.max(100, Math.min(2000, Number(ms) || 200)); }
    };
  })();

  // Clipboard：一键复制功能，优先通过 fetch 当前文件，失败时降级到内置模板
  const Clipboard = (() => {
    async function copyText(text, button) {
      try {
        await navigator.clipboard.writeText(text);
        if (button) notify(button, '已复制');
      } catch (e) {
        // 旧浏览器：使用 textarea 选择复制
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        if (button) notify(button, '已复制');
      }
    }
    function notify(btn, text) {
      // 保持卡片结构不变，仅添加视觉提示类，避免预览元素被移除
      btn.classList.add('copied');
      // 辅助技术提示：短暂更新 aria 信息
      btn.setAttribute('aria-live', 'polite');
      const nameEl = btn.querySelector('.card-name');
      if (nameEl) btn.setAttribute('aria-label', `${nameEl.textContent} ${text}`);
      setTimeout(() => {
        btn.classList.remove('copied');
        if (nameEl) btn.setAttribute('aria-label', `复制动画字符：${nameEl.textContent}`);
      }, 1200);
    }
    async function fetchFile(path) {
      try {
        const res = await fetch(path, { cache: 'no-store' });
        if (!res.ok) throw new Error('网络错误');
        return await res.text();
      } catch {
        return null; // 交由调用方处理降级
      }
    }

    // 纯 ASCII 版本：提供多个 ASCII 旋转器集合，方便在纯文本环境使用
    function buildAsciiBundle() {
      const asciiSets = [
        { name: '线条旋转', frames: ['|','/','-','\\','|'] },
        { name: '点阵流动', frames: ['.','o','O','o','.'] },
        { name: '箭头旋转', frames: ['<','^','>','v','<','^','>','v'] },
        { name: '进度条', frames: ['[    ]','[=   ]','[==  ]','[=== ]','[====]','[ ===]','[  ==]','[   =]'] },
        { name: '波浪', frames: ['~','~~','~~~','~~~~','~~~','~~'] },
        { name: '斜杠', frames: ['/','//','///','////','///','//'] },
        { name: '指针', frames: ['-','\\','|','/','-'] },
        { name: '方块', frames: ['[]','[ ]','[]','[ ]'] }
      ];
      return asciiSets.map(s => `${s.name}: ${s.frames.join(' ')}`).join('\n');
    }

    return {
      // 暴露通用复制方法，供卡片点击复制字符序列使用
      copyText: (text, button) => copyText(text, button),
      copyHtml: async (button) => {
        const text = await fetchFile('./index.html');
        if (text) return copyText(text, button);
        // 降级：提供最简模板（含结构说明）
        const fallback = `<!DOCTYPE html>\n<html lang=\"zh-CN\"><head><meta charset=\"utf-8\" /><title>字符加载动画精选</title></head><body>...请在仓库中查看完整 index.html ...</body></html>`;
        return copyText(fallback, button);
      },
      copyCss: async (button) => {
        const text = await fetchFile('./styles.css');
        return copyText(text || '/* 请在仓库中查看完整 styles.css */', button);
      },
      copyJs: async (button) => {
        const text = await fetchFile('./script.js');
        return copyText(text || '// 请在仓库中查看完整 script.js', button);
      },
      copyAscii: (button) => copyText(buildAsciiBundle(), button)
    };
  })();

  // 自定义输入功能已移除：当前不提供试用/添加

  // UIController：渲染网格并绑定交互
  const UIController = (() => {
    const grid = document.getElementById('spinnerGrid');
    // 悬浮面板元素：主控icon + 展开面板 + 随机颜色 + 速度阶梯
    const fabToggle = document.getElementById('fabToggle');
    const fabPanel = document.getElementById('fabPanel');
    const ctrlRandBtn = document.getElementById('ctrlRandBtn');
    const speedSteps = document.getElementById('speedSteps');
    const fabSpeedVal = document.getElementById('fabSpeedVal');
    // 弹窗相关元素：点击“自定义符号”卡片后打开
    const modal = document.getElementById('customModal');
    const customInputM = document.getElementById('customInputM');
    const customErrorM = document.getElementById('customErrorM');
    const btnResetM = document.getElementById('btnResetM');
    const btnCancelM = document.getElementById('btnCancelM');
    const btnApplyM = document.getElementById('btnApplyM');

    // 颜色演示：生成协调随机调色板；固定模式按 id 映射颜色，随机模式每次渲染为随机色
    let palette = generatePalette();
    const cardColors = new Map(); // id -> color（用于随机模式持久化）
    function colorForId(id) {
      // 固定模式：基于 id 的哈希选择稳定颜色，避免频繁变化
      let hash = 0;
      for (let i = 0; i < id.length; i++) { hash = (hash * 31 + id.charCodeAt(i)) >>> 0; }
      return palette[hash % palette.length];
    }
    function pickColor(id) {
      // 仅随机模式：为每个卡片 id 分配稳定的随机色，点击“随机颜色”刷新
      if (!cardColors.has(id)) {
        const c = palette[Math.floor(Math.random() * palette.length)];
        cardColors.set(id, c);
      }
      return cardColors.get(id);
    }

    // 生成协调随机调色板：基于 HSL，固定 S/L，分布多个和谐色相
    function hslToHex(h, s, l){
      s /= 100; l /= 100;
      const k = n => (n + h/30) % 12;
      const a = s * Math.min(l, 1 - l);
      const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      const toHex = x => Math.round(255 * x).toString(16).padStart(2, '0');
      return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
    }
    function generatePalette(){
      const base = Math.floor(Math.random() * 360);
      const s = 74; const l = 58; // 视觉协调：适中饱和与亮度
      const offsets = [0, 35, 70, 105, 140, 175, 210, 245, 280, 315];
      return offsets.map(off => hslToHex((base + off) % 360, s, l));
    }

    // 渲染所有卡片（名称 + 小预览 + 字符序列）
    // 自定义卡片当前帧序列（默认值）与上次“应用”记录，用于取消操作
    let customFrames = ['✦','✧','✩'];
    let lastAppliedFrames = customFrames.slice();

    // 统一的卡片渲染函数，避免重复代码
    function renderCard(item) {
      const card = document.createElement('button');
      card.className = 'card';
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `复制动画字符：${item.name}`);
      card.setAttribute('data-id', item.id);

      const nameEl = document.createElement('div');
      nameEl.className = 'card-name';
      nameEl.textContent = item.name;

      const previewEl = document.createElement('div');
      previewEl.className = 'card-preview';
      previewEl.textContent = Array.isArray(item.frames) ? item.frames[0] : (item.frames.glyph || '❤');
      previewEl.style.color = pickColor(item.id);

      const framesEl = document.createElement('div');
      framesEl.className = 'card-frames';
      framesEl.textContent = framesToString(item.frames);

      card.appendChild(nameEl);
      card.appendChild(previewEl);
      card.appendChild(framesEl);
      grid.appendChild(card);

      GridPreviewTicker.register(item.id, previewEl, item.frames);

      // 自定义卡片点击打开弹窗；其他卡片点击复制
      const onClick = () => {
        if (item.id === 'custom-live') { openModal(); return; }
        Clipboard.copyText(framesToString(item.frames), card);
      };
      card.addEventListener('click', onClick);
      card.addEventListener('touchstart', onClick, { passive: true });
    }

    function renderGrid() {
      const items = SpinnerRegistry.all();
      grid.innerHTML = '';
      // 先渲染自定义符号卡片（置顶展示）
      renderCard({ id: 'custom-live', name: '自定义符号', frames: customFrames });
      // 再渲染内置集合
      items.forEach(renderCard);
      // 补充占位或空白元素：保证每行显示4个完整单元
      const total = 1 + items.length; // 包含自定义卡片
      const remainder = total % 4;
      if (remainder !== 0) {
        const need = 4 - remainder;
        for (let i = 0; i < need; i++) {
          renderPlaceholderCard(i);
        }
      }
      GridPreviewTicker.start();
    }

    function renderPlaceholderCard(i){
      const ph = document.createElement('div');
      ph.className = 'card card--blank';
      const nameEl = document.createElement('div');
      nameEl.className = 'card-name';
      nameEl.textContent = '占位单元';
      const previewEl = document.createElement('div');
      previewEl.className = 'card-preview';
      previewEl.textContent = ' ';
      const framesEl = document.createElement('div');
      framesEl.className = 'card-frames';
      framesEl.textContent = '';
      ph.appendChild(nameEl);
      ph.appendChild(previewEl);
      ph.appendChild(framesEl);
      grid.appendChild(ph);
    }

    // 序列转字符串：数组以空格拼接；缩放模式返回基准符号
    function framesToString(frames) {
      if (Array.isArray(frames)) return frames.join(' ');
      if (frames && frames.type === 'scale') return frames.glyph || '❤';
      return '';
    }

    // 悬浮面板展开/收起：主控icon点击切换
    function bindFabPanel(){
      if (!fabToggle || !fabPanel) return;
      let open = false;
      const setOpen = (v) => {
        open = v;
        fabToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        fabPanel.setAttribute('aria-hidden', open ? 'false' : 'true');
        fabPanel.classList.toggle('open', open);
      };
      fabToggle.addEventListener('click', () => setOpen(!open));
      fabToggle.addEventListener('touchstart', () => setOpen(!open), { passive: true });
      // 初始保持收起
      setOpen(false);
    }

    // 随机颜色按钮：重建色板并刷新网格颜色
    function bindRandomColor(){
      if (!ctrlRandBtn) return;
      const apply = () => {
        palette = generatePalette();
        cardColors.clear();
        renderGrid();
      };
      ctrlRandBtn.addEventListener('click', apply);
      ctrlRandBtn.addEventListener('touchstart', apply, { passive: true });
    }

    // 速度阶梯选择器：点击切换速度，更新预览节拍与文本
    function bindSpeedSteps(){
      if (!speedSteps || !fabSpeedVal) return;
      const setActive = (btn) => {
        Array.from(speedSteps.querySelectorAll('.step')).forEach(b => {
          const active = b === btn;
          b.setAttribute('aria-checked', active ? 'true' : 'false');
        });
      };
      const onClick = (e) => {
        const target = e.target.closest('.step');
        if (!target) return;
        const ms = Number(target.dataset.ms || 300);
        setActive(target);
        fabSpeedVal.textContent = `当前速度：${ms}ms`;
        GridPreviewTicker.setSpeed(ms);
      };
      speedSteps.addEventListener('click', onClick);
      speedSteps.addEventListener('touchstart', onClick, { passive: true });
    }

    // 移除汉堡菜单逻辑：大屏悬浮显示，小屏静态显示，无需折叠交互

    // 解析并校验自定义输入：以空格分隔；至少2个、最多50个
    function parseCustom() {
      if (!customInputM) return { ok: false, error: '找不到输入框' };
      const raw = String(customInputM.value || '').trim();
      const frames = raw.split(/\s+/).map(s => s.trim()).filter(Boolean);
      if (frames.length < 2) return { ok: false, error: '至少提供 2 个符号' };
      if (frames.length > 50) return { ok: false, error: '最多 50 个符号' };
      return { ok: true, frames };
    }

    // 弹窗：打开/关闭与按钮绑定
    function openModal() {
      if (!modal) return;
      customErrorM.textContent = '';
      customInputM.value = framesToString(customFrames);
      modal.classList.remove('hidden');
      modal.setAttribute('aria-hidden', 'false');
    }
    function closeModal() {
      if (!modal) return;
      modal.classList.add('hidden');
      modal.setAttribute('aria-hidden', 'true');
    }
    function bindModal() {
      if (!modal || !customInputM || !btnResetM || !btnCancelM || !btnApplyM) return;
      btnResetM.addEventListener('click', () => {
        customFrames = ['✦','✧','✩'];
        lastAppliedFrames = customFrames.slice();
        customInputM.value = framesToString(customFrames);
        customErrorM.textContent = '';
      });
      btnCancelM.addEventListener('click', () => {
        customInputM.value = framesToString(lastAppliedFrames);
        customErrorM.textContent = '';
        closeModal();
      });
      btnApplyM.addEventListener('click', () => {
        const parsed = parseCustom();
        if (!parsed.ok) { customErrorM.textContent = parsed.error; return; }
        customFrames = parsed.frames;
        lastAppliedFrames = parsed.frames.slice();
        customErrorM.textContent = '已应用';
        closeModal();
        renderGrid();
      });
      // ESC 关闭弹窗
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
      });
    }

    function init() {
      renderGrid();
      bindFabPanel();
      bindSpeedSteps();
      bindRandomColor();
      bindModal();
    }
    return { init };
  })();

  // 启动：文档就绪后初始化 UI 与引擎
  window.addEventListener('DOMContentLoaded', () => {
    UIController.init();
  });
})();