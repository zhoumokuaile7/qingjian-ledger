(() => {
  'use strict';

  const STORAGE_KEY = 'qingjian_ledger_v1';

  const CATEGORIES = {
    expense: [
      { id: 'food', name: '餐饮', icon: '🍜', color: '#10B981', bg: '#ECFDF5' },
      { id: 'transport', name: '交通', icon: '🚇', color: '#3B82F6', bg: '#EFF6FF' },
      { id: 'shopping', name: '购物', icon: '🛍️', color: '#F43F5E', bg: '#FFF1F2' },
      { id: 'daily', name: '日用', icon: '🧴', color: '#06B6D4', bg: '#ECFEFF' },
      { id: 'housing', name: '居家', icon: '🏠', color: '#8B5CF6', bg: '#F5F3FF' },
      { id: 'entertainment', name: '娱乐', icon: '🎬', color: '#F59E0B', bg: '#FFFBEB' },
      { id: 'medical', name: '医疗', icon: '💊', color: '#EF4444', bg: '#FEF2F2' },
      { id: 'study', name: '学习', icon: '📚', color: '#6366F1', bg: '#EEF2FF' },
      { id: 'clothing', name: '服饰', icon: '👕', color: '#EC4899', bg: '#FDF2F8' },
      { id: 'social', name: '人情', icon: '🎁', color: '#FB7185', bg: '#FFF1F2' },
      { id: 'digital', name: '数码', icon: '🎧', color: '#14B8A6', bg: '#F0FDFA' },
      { id: 'other_exp', name: '其他', icon: '✨', color: '#64748B', bg: '#F1F5F9' }
    ],
    income: [
      { id: 'salary', name: '工资', icon: '💼', color: '#10B981', bg: '#ECFDF5' },
      { id: 'bonus', name: '奖金', icon: '🏆', color: '#F59E0B', bg: '#FFFBEB' },
      { id: 'invest', name: '理财', icon: '📈', color: '#3B82F6', bg: '#EFF6FF' },
      { id: 'parttime', name: '兼职', icon: '💻', color: '#8B5CF6', bg: '#F5F3FF' },
      { id: 'gift_in', name: '礼金', icon: '🧧', color: '#F43F5E', bg: '#FFF1F2' },
      { id: 'other_inc', name: '其他', icon: '💰', color: '#64748B', bg: '#F1F5F9' }
    ]
  };

  const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  const todayDate = new Date();
  const state = {
    view: 'home',
    year: todayDate.getFullYear(),
    month: todayDate.getMonth() + 1, // 1-12
    homeFilter: 'all',
    searchQuery: '',
    statsType: 'expense',
    statsPeriod: 'month',
    selectedDonutCat: null,
    selectedTrendIndex: null,
    data: {
      transactions: [],
      budgets: {
        total: 0,
        categories: {}
      }
    },
    sheet: {
      editingId: null,
      type: 'expense',
      categoryId: 'food',
      expr: '0'
    },
    budgetModalTarget: 'total' // 'total' or categoryId
  };

  // DOM 快捷获取
  const $ = (id) => document.getElementById(id);

  // 工具函数
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateStr(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function formatMoney(num) {
    const val = Number(num) || 0;
    return val.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function getCategory(type, id) {
    const list = CATEGORIES[type] || [];
    return list.find((c) => c.id === id) || list[list.length - 1];
  }

  function getDaysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function genId() {
    return 'tx_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
  }

  // 生成贴合当前日期的初始演示数据
  function createDemoData() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();

    const clampDay = (offset) => {
      const target = Math.max(1, d - offset);
      return `${y}-${pad2(m)}-${pad2(target)}`;
    };

    const prevDate = new Date(y, m - 2, 15);
    const py = prevDate.getFullYear();
    const pm = prevDate.getMonth() + 1;
    const prevDay = (day) => `${py}-${pad2(pm)}-${pad2(Math.min(day, getDaysInMonth(py, pm)))}`;

    return {
      transactions: [
        { id: genId(), type: 'expense', categoryId: 'food', amount: 36.5, date: clampDay(0), note: '工作日午餐轻食沙拉' },
        { id: genId(), type: 'expense', categoryId: 'transport', amount: 6.0, date: clampDay(0), note: '地铁通勤往返' },
        { id: genId(), type: 'expense', categoryId: 'food', amount: 18.0, date: clampDay(1), note: '美式咖啡' },
        { id: genId(), type: 'expense', categoryId: 'shopping', amount: 199.0, date: clampDay(1), note: '无线鼠标与鼠标垫' },
        { id: genId(), type: 'income', categoryId: 'salary', amount: 12500.0, date: clampDay(2), note: '本月薪资入账' },
        { id: genId(), type: 'expense', categoryId: 'housing', amount: 2200.0, date: clampDay(2), note: '房租与物业费' },
        { id: genId(), type: 'expense', categoryId: 'daily', amount: 68.8, date: clampDay(3), note: '超市采购水果日用品' },
        { id: genId(), type: 'expense', categoryId: 'entertainment', amount: 98.0, date: clampDay(4), note: '周末电影票两张' },
        { id: genId(), type: 'expense', categoryId: 'food', amount: 156.0, date: clampDay(4), note: '朋友聚餐火锅' },
        { id: genId(), type: 'income', categoryId: 'invest', amount: 235.4, date: clampDay(5), note: '稳健理财收益' },
        { id: genId(), type: 'expense', categoryId: 'study', amount: 79.0, date: clampDay(6), note: '电子书与课程资料' },
        { id: genId(), type: 'expense', categoryId: 'clothing', amount: 289.0, date: clampDay(8), note: '冬季保暖针织衫' },
        // 上月示例数据，用于年度趋势对比
        { id: genId(), type: 'income', categoryId: 'salary', amount: 12500.0, date: prevDay(5), note: '上月工资' },
        { id: genId(), type: 'expense', categoryId: 'housing', amount: 2200.0, date: prevDay(6), note: '房租' },
        { id: genId(), type: 'expense', categoryId: 'food', amount: 980.0, date: prevDay(12), note: '餐饮消费汇总' },
        { id: genId(), type: 'expense', categoryId: 'shopping', amount: 460.0, date: prevDay(18), note: '日常购物' }
      ],
      budgets: {
        total: 4500,
        categories: {
          food: 1000,
          shopping: 600,
          entertainment: 300,
          transport: 200
        }
      }
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.transactions)) {
          state.data = {
            transactions: parsed.transactions,
            budgets: {
              total: Number(parsed.budgets?.total) || 0,
              categories: parsed.budgets?.categories || {}
            }
          };
          return;
        }
      }
    } catch (err) {
      console.warn('读取本地数据失败，使用默认数据', err);
    }
    state.data = createDemoData();
    saveData();
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    } catch (err) {
      console.warn('保存数据失败', err);
    }
  }

  // 按当前年月过滤账单
  function getMonthTransactions(year = state.year, month = state.month) {
    const prefix = `${year}-${pad2(month)}-`;
    return state.data.transactions.filter((t) => t.date && t.date.startsWith(prefix));
  }

  function getYearTransactions(year = state.year) {
    const prefix = `${year}-`;
    return state.data.transactions.filter((t) => t.date && t.date.startsWith(prefix));
  }

  // ===================== 渲染总入口 =====================
  function renderAll() {
    renderHeader();
    if (state.view === 'home') renderHome();
    if (state.view === 'stats') renderStats();
    if (state.view === 'budget') renderBudget();
  }

  function renderHeader() {
    $('monthLabelBtn').textContent = `${state.year}年${state.month}月`;
    const titles = { home: '清简记账', stats: '统计报表', budget: '预算管理' };
    $('headerTitle').textContent = titles[state.view] || '清简记账';
    $('searchToggleBtn').style.visibility = state.view === 'home' ? 'visible' : 'hidden';
    if (state.view !== 'home') {
      $('searchBarWrap').hidden = true;
    }
  }

  // ===================== 视图 1：明细 =====================
  function renderHome() {
    const monthTx = getMonthTransactions();
    let expenseTotal = 0;
    let incomeTotal = 0;
    for (const tx of monthTx) {
      if (tx.type === 'expense') expenseTotal += tx.amount;
      else incomeTotal += tx.amount;
    }
    const balance = incomeTotal - expenseTotal;

    const isCurrentMonth =
      state.year === todayDate.getFullYear() && state.month === todayDate.getMonth() + 1;
    const elapsedDays = isCurrentMonth ? todayDate.getDate() : getDaysInMonth(state.year, state.month);
    const dailyAvg = elapsedDays > 0 ? expenseTotal / elapsedDays : 0;

    $('homeExpenseTotal').textContent = formatMoney(expenseTotal);
    $('homeIncomeTotal').textContent = `¥${formatMoney(incomeTotal)}`;
    $('homeDailyAvg').textContent = `¥${formatMoney(dailyAvg)}`;
    $('homeTxCount').textContent = `${monthTx.length} 笔`;

    const badge = $('homeBalanceBadge');
    badge.textContent = `结余 ${balance < 0 ? '-' : ''}¥${formatMoney(Math.abs(balance))}`;
    badge.classList.toggle('negative', balance < 0);

    // 迷你预算条
    const totalBudget = state.data.budgets.total;
    const statusEl = $('homeBudgetStatus');
    const fillEl = $('homeBudgetFill');
    statusEl.className = 'mini-budget-status';
    fillEl.className = 'progress-fill';

    if (totalBudget > 0) {
      const pct = (expenseTotal / totalBudget) * 100;
      const remain = totalBudget - expenseTotal;
      fillEl.style.width = `${Math.min(100, pct)}%`;
      if (pct > 100) {
        fillEl.classList.add('over');
        statusEl.classList.add('over');
        statusEl.textContent = `已超支 ¥${formatMoney(Math.abs(remain))} (${pct.toFixed(0)}%)`;
      } else if (pct >= 80) {
        fillEl.classList.add('warn');
        statusEl.classList.add('warn');
        statusEl.textContent = `剩余 ¥${formatMoney(remain)} (${pct.toFixed(0)}%)`;
      } else {
        statusEl.classList.add('ok');
        statusEl.textContent = `剩余 ¥${formatMoney(remain)} / ¥${formatMoney(totalBudget)}`;
      }
    } else {
      fillEl.style.width = '0%';
      statusEl.textContent = '点击设置预算 →';
    }

    // 筛选账单
    let filtered = monthTx;
    if (state.homeFilter !== 'all') {
      filtered = filtered.filter((t) => t.type === state.homeFilter);
    }
    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter((t) => {
        const cat = getCategory(t.type, t.categoryId);
        return (
          (t.note && t.note.toLowerCase().includes(q)) ||
          cat.name.toLowerCase().includes(q) ||
          String(t.amount).includes(q)
        );
      });
    }

    const container = $('txListContainer');
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">${q ? '🔍' : '🍃'}</div>
          <div class="empty-title">${q ? '没有找到匹配的账单' : '本月还没有记账记录'}</div>
          <div class="empty-desc">${q ? '换个关键词试试看' : '点击底部中间「+」按钮，轻松记下第一笔'}</div>
        </div>
      `;
      return;
    }

    // 按日期分组降序排列
    const groupMap = new Map();
    const sorted = [...filtered].sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.id.localeCompare(a.id);
    });

    for (const tx of sorted) {
      if (!groupMap.has(tx.date)) groupMap.set(tx.date, []);
      groupMap.get(tx.date).push(tx);
    }

    const todayStr = formatDateStr(todayDate);
    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(todayDate.getDate() - 1);
    const yesterdayStr = formatDateStr(yesterdayDate);

    let html = '';
    for (const [dateStr, items] of groupMap.entries()) {
      let dayExp = 0;
      let dayInc = 0;
      for (const it of items) {
        if (it.type === 'expense') dayExp += it.amount;
        else dayInc += it.amount;
      }

      const [yy, mm, dd] = dateStr.split('-').map(Number);
      const dt = new Date(yy, mm - 1, dd);
      let dateLabel = `${mm}月${dd}日 ${WEEKDAYS[dt.getDay()]}`;
      if (dateStr === todayStr) dateLabel = `今天 · ${mm}月${dd}日`;
      else if (dateStr === yesterdayStr) dateLabel = `昨天 · ${mm}月${dd}日`;

      const totalsParts = [];
      if (dayExp > 0) totalsParts.push(`支 ¥${formatMoney(dayExp)}`);
      if (dayInc > 0) totalsParts.push(`收 ¥${formatMoney(dayInc)}`);

      const rowsHtml = items
        .map((tx) => {
          const cat = getCategory(tx.type, tx.categoryId);
          const sign = tx.type === 'expense' ? '-' : '+';
          const safeNote = escapeHtml(tx.note || '');
          return `
            <div class="tx-item" data-tx-id="${tx.id}" role="button" tabindex="0">
              <div class="tx-cat-icon" style="background:${cat.bg}">${cat.icon}</div>
              <div class="tx-info">
                <div class="tx-cat-name">${cat.name}</div>
                ${safeNote ? `<div class="tx-note">${safeNote}</div>` : ''}
              </div>
              <div class="tx-amount ${tx.type}">${sign}¥${formatMoney(tx.amount)}</div>
            </div>
          `;
        })
        .join('');

      html += `
        <div class="tx-day-group">
          <div class="tx-day-header">
            <span class="tx-day-date">${dateLabel}</span>
            <div class="tx-day-totals">${totalsParts.map((p) => `<span>${p}</span>`).join('')}</div>
          </div>
          ${rowsHtml}
        </div>
      `;
    }
    container.innerHTML = html;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // ===================== 视图 2：统计报表 =====================
  function renderStats() {
    const isMonth = state.statsPeriod === 'month';
    const isExp = state.statsType === 'expense';
    const typeName = isExp ? '支出' : '收入';

    const rawTx = isMonth ? getMonthTransactions() : getYearTransactions();
    const list = rawTx.filter((t) => t.type === state.statsType);
    const total = list.reduce((sum, t) => sum + t.amount, 0);

    $('statsTotalLabel').textContent = isMonth
      ? `${state.month}月总${typeName}`
      : `${state.year}年总${typeName}`;
    $('statsTotalValue').textContent = `¥${formatMoney(total)}`;
    $('statsCountValue').textContent = `${list.length} 笔`;

    if (isMonth) {
      const isCurrentMonth =
        state.year === todayDate.getFullYear() && state.month === todayDate.getMonth() + 1;
      const days = isCurrentMonth ? todayDate.getDate() : getDaysInMonth(state.year, state.month);
      $('statsAvgLabel').textContent = '日均';
      $('statsAvgValue').textContent = `¥${formatMoney(days > 0 ? total / days : 0)}`;
    } else {
      const monthsPassed =
        state.year === todayDate.getFullYear() ? todayDate.getMonth() + 1 : 12;
      $('statsAvgLabel').textContent = '月均';
      $('statsAvgValue').textContent = `¥${formatMoney(total / monthsPassed)}`;
    }

    $('trendChartTitle').textContent = isMonth ? `每日${typeName}趋势` : `月度${typeName}趋势`;
    $('donutChartTitle').textContent = `${typeName}分类占比`;

    renderTrendChart(list, isMonth, isExp);
    renderDonutAndRank(list, total, isExp);
  }

  function renderTrendChart(list, isMonth, isExp) {
    const wrap = $('trendChartWrap');
    const hint = $('trendChartHint');
    const count = isMonth ? getDaysInMonth(state.year, state.month) : 12;
    const buckets = new Array(count).fill(0);

    for (const tx of list) {
      const parts = tx.date.split('-').map(Number);
      const idx = isMonth ? parts[2] - 1 : parts[1] - 1;
      if (idx >= 0 && idx < count) buckets[idx] += tx.amount;
    }

    const maxVal = Math.max(...buckets, 1);
    const svgW = 360;
    const svgH = 166;
    const padL = 8;
    const padR = 8;
    const padT = 20;
    const padB = 26;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const step = plotW / count;
    const barW = Math.max(4, Math.min(18, step * 0.62));
    const accent = isExp ? '#10B981' : '#3B82F6';
    const accentSoft = isExp ? '#A7F3D0' : '#BFDBFE';

    if (state.selectedTrendIndex !== null && state.selectedTrendIndex < count) {
      const label = isMonth
        ? `${state.month}月${state.selectedTrendIndex + 1}日`
        : `${state.selectedTrendIndex + 1}月`;
      hint.textContent = `${label}：¥${formatMoney(buckets[state.selectedTrendIndex])}`;
    } else {
      hint.textContent = '点击柱条查看金额';
    }

    let gridSvg = '';
    for (let i = 0; i <= 2; i++) {
      const y = padT + (plotH * i) / 2;
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" stroke="#EEF2F6" stroke-width="1" />`;
    }

    let barsSvg = '';
    let labelsSvg = '';
    for (let i = 0; i < count; i++) {
      const val = buckets[i];
      const h = val > 0 ? Math.max(4, (val / maxVal) * plotH) : 2;
      const x = padL + i * step + (step - barW) / 2;
      const y = padT + plotH - h;
      const isSelected = state.selectedTrendIndex === i;
      const fill = val === 0 ? '#E5E7EB' : isSelected ? '#059669' : accent;

      barsSvg += `
        <rect
          class="trend-bar-rect"
          data-trend-idx="${i}"
          x="${x.toFixed(1)}"
          y="${y.toFixed(1)}"
          width="${barW.toFixed(1)}"
          height="${h.toFixed(1)}"
          rx="${Math.min(4, barW / 2).toFixed(1)}"
          fill="${isSelected ? fill : val > 0 ? (state.selectedTrendIndex !== null ? accentSoft : accent) : '#E5E7EB'}"
        />
      `;

      const showLabel = isMonth
        ? i === 0 || ((i + 1) % 5 === 0 && i < count - 2) || i === count - 1
        : true;
      if (showLabel) {
        const lx = padL + i * step + step / 2;
        labelsSvg += `<text x="${lx.toFixed(1)}" y="${svgH - 8}" text-anchor="middle" font-size="10" fill="#9CA3AF">${i + 1}${isMonth ? '' : '月'}</text>`;
      }
    }

    wrap.innerHTML = `
      <svg class="trend-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none">
        ${gridSvg}
        ${barsSvg}
        ${labelsSvg}
      </svg>
    `;
  }

  function renderDonutAndRank(list, total, isExp) {
    const donutWrap = $('donutChartWrap');
    const rankList = $('categoryRankList');

    if (list.length === 0 || total <= 0) {
      donutWrap.innerHTML = `<div class="muted-label" style="padding:24px 0;">暂无数据，快去记一笔吧</div>`;
      rankList.innerHTML = `<div class="muted-label" style="padding:12px 0;text-align:center;">暂无分类排行</div>`;
      return;
    }

    // 汇总分类
    const map = new Map();
    for (const tx of list) {
      const prev = map.get(tx.categoryId) || { categoryId: tx.categoryId, amount: 0, count: 0 };
      prev.amount += tx.amount;
      prev.count += 1;
      map.set(tx.categoryId, prev);
    }

    const items = Array.from(map.values())
      .map((item) => ({
        ...item,
        cat: getCategory(state.statsType, item.categoryId),
        pct: (item.amount / total) * 100
      }))
      .sort((a, b) => b.amount - a.amount);

    const activeItem = items.find((i) => i.categoryId === state.selectedDonutCat) || null;

    // 绘制 SVG 环形图
    const size = 186;
    const cx = size / 2;
    const cy = size / 2;
    const r = 68;
    const strokeW = 22;
    const circumference = 2 * Math.PI * r;

    let offset = 0;
    const circles = items
      .map((item) => {
        const segLen = (item.amount / total) * circumference;
        const gap = items.length > 1 ? 2.5 : 0;
        const dash = Math.max(1, segLen - gap);
        const isSel = activeItem && activeItem.categoryId === item.categoryId;
        const opacity = activeItem && !isSel ? 0.35 : 1;
        const curOffset = offset;
        offset += segLen;
        return `
          <circle
            class="donut-seg"
            data-cat-id="${item.categoryId}"
            cx="${cx}"
            cy="${cy}"
            r="${r}"
            fill="none"
            stroke="${item.cat.color}"
            stroke-width="${isSel ? strokeW + 4 : strokeW}"
            stroke-dasharray="${dash.toFixed(2)} ${(circumference - dash).toFixed(2)}"
            stroke-dashoffset="${(-curOffset).toFixed(2)}"
            stroke-linecap="butt"
            opacity="${opacity}"
            style="cursor:pointer;transition:all 0.2s;"
          />
        `;
      })
      .join('');

    const centerLabel = activeItem ? activeItem.cat.name : isExp ? '总支出' : '总收入';
    const centerVal = activeItem ? activeItem.amount : total;
    const centerPct = activeItem ? `${activeItem.pct.toFixed(1)}%` : `${items.length} 个分类`;

    const legendHtml = items
      .slice(0, 8)
      .map((item) => {
        const isSel = activeItem && activeItem.categoryId === item.categoryId;
        return `
          <button class="legend-item ${isSel ? 'active' : ''}" data-cat-id="${item.categoryId}">
            <span class="legend-dot" style="background:${item.cat.color}"></span>
            <span>${item.cat.name} ${item.pct.toFixed(0)}%</span>
          </button>
        `;
      })
      .join('');

    donutWrap.innerHTML = `
      <div class="donut-svg-wrap">
        <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="transform: rotate(-90deg);">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#F1F5F9" stroke-width="${strokeW}" />
          ${circles}
        </svg>
        <div class="donut-center">
          <div class="donut-center-label">${centerLabel}</div>
          <div class="donut-center-value">¥${formatMoney(centerVal)}</div>
          <div class="donut-center-pct">${centerPct}</div>
        </div>
      </div>
      <div class="donut-legend">${legendHtml}</div>
    `;

    // 排行榜
    rankList.innerHTML = items
      .map(
        (item) => `
        <div class="rank-item">
          <div class="tx-cat-icon" style="background:${item.cat.bg}">${item.cat.icon}</div>
          <div class="rank-body">
            <div class="rank-top">
              <div class="rank-name">
                ${item.cat.name}
                <span class="rank-meta">${item.pct.toFixed(1)}% · ${item.count}笔</span>
              </div>
              <div class="rank-amount">¥${formatMoney(item.amount)}</div>
            </div>
            <div class="progress-track sm">
              <div class="progress-fill" style="width:${Math.max(3, item.pct)}%;background:${item.cat.color};"></div>
            </div>
          </div>
        </div>
      `
      )
      .join('');
  }

  // ===================== 视图 3：预算管理 =====================
  function renderBudget() {
    $('budgetMonthSub').textContent = `${state.year}年${state.month}月支出控制`;
    const monthExpTx = getMonthTransactions().filter((t) => t.type === 'expense');
    const totalSpent = monthExpTx.reduce((s, t) => s + t.amount, 0);
    const totalBudget = state.data.budgets.total;

    const heroBody = $('budgetHeroBody');
    if (totalBudget <= 0) {
      heroBody.innerHTML = `
        <div class="empty-state" style="box-shadow:none;padding:22px 10px;">
          <div class="empty-icon">🎯</div>
          <div class="empty-title">尚未设置月度总预算</div>
          <div class="empty-desc">设定预算后，系统会自动计算剩余日均可用额度并在超支前提醒</div>
        </div>
      `;
    } else {
      const remain = totalBudget - totalSpent;
      const pct = (totalSpent / totalBudget) * 100;
      const statusClass = pct > 100 ? 'over' : pct >= 80 ? 'warn' : '';

      const isCurrentMonth =
        state.year === todayDate.getFullYear() && state.month === todayDate.getMonth() + 1;
      const totalDays = getDaysInMonth(state.year, state.month);
      const remainDays = isCurrentMonth ? Math.max(1, totalDays - todayDate.getDate() + 1) : 0;
      const dailyAvail = remain > 0 && remainDays > 0 ? remain / remainDays : 0;

      let alertHtml = '';
      if (pct > 100) {
        alertHtml = `<div class="budget-alert-banner over">⚠️ 本月已超出总预算 ¥${formatMoney(Math.abs(remain))}，建议适当控制后续开支</div>`;
      } else if (pct >= 80) {
        alertHtml = `<div class="budget-alert-banner warn">🔔 预算已使用 ${pct.toFixed(0)}%，接近上限，请注意合理安排消费</div>`;
      }

      heroBody.innerHTML = `
        <div class="budget-hero-stats">
          <div>
            <div class="budget-remain-label">${remain >= 0 ? '本月剩余可用' : '本月已超支'}</div>
            <div class="budget-remain-num ${remain < 0 ? 'over' : ''}">¥${formatMoney(Math.abs(remain))}</div>
          </div>
          <span class="budget-pct-pill ${statusClass}">已用 ${pct.toFixed(0)}%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${statusClass}" style="width:${Math.min(100, pct)}%"></div>
        </div>
        <div class="budget-meta-grid">
          <div class="budget-meta-cell">
            <span>月度总预算</span>
            <strong>¥${formatMoney(totalBudget)}</strong>
          </div>
          <div class="budget-meta-cell">
            <span>本月已支出</span>
            <strong>¥${formatMoney(totalSpent)}</strong>
          </div>
          <div class="budget-meta-cell">
            <span>${isCurrentMonth ? `余${remainDays}天日均` : '日均可用'}</span>
            <strong>¥${formatMoney(dailyAvail)}</strong>
          </div>
        </div>
        ${alertHtml}
      `;
    }

    // 分类预算列表
    const spentByCat = {};
    for (const tx of monthExpTx) {
      spentByCat[tx.categoryId] = (spentByCat[tx.categoryId] || 0) + tx.amount;
    }

    const catBudgets = state.data.budgets.categories || {};
    const sortedCats = [...CATEGORIES.expense].sort((a, b) => {
      const ba = Number(catBudgets[a.id]) || 0;
      const bb = Number(catBudgets[b.id]) || 0;
      if (ba > 0 && bb === 0) return -1;
      if (bb > 0 && ba === 0) return 1;
      return (spentByCat[b.id] || 0) - (spentByCat[a.id] || 0);
    });

    $('categoryBudgetList').innerHTML = sortedCats
      .map((cat) => {
        const limit = Number(catBudgets[cat.id]) || 0;
        const spent = spentByCat[cat.id] || 0;
        if (limit > 0) {
          const pct = (spent / limit) * 100;
          const cls = pct > 100 ? 'over' : pct >= 80 ? 'warn' : '';
          const tag =
            pct > 100
              ? `<span class="over-tag">超支</span>`
              : pct >= 80
              ? `<span class="warn-tag">预警</span>`
              : '';
          return `
            <div class="cat-budget-row" data-cat-budget="${cat.id}" role="button" tabindex="0">
              <div class="tx-cat-icon" style="background:${cat.bg}">${cat.icon}</div>
              <div class="cat-budget-body">
                <div class="cat-budget-top">
                  <div class="cat-budget-title">${cat.name} ${tag}</div>
                  <div class="cat-budget-nums">¥${formatMoney(spent)} / ¥${formatMoney(limit)}</div>
                </div>
                <div class="progress-track sm">
                  <div class="progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div>
                </div>
              </div>
            </div>
          `;
        }
        return `
          <div class="cat-budget-row" data-cat-budget="${cat.id}" role="button" tabindex="0">
            <div class="tx-cat-icon" style="background:${cat.bg}">${cat.icon}</div>
            <div class="cat-budget-body">
              <div class="cat-budget-top" style="margin-bottom:0;">
                <div class="cat-budget-title">${cat.name} <span class="rank-meta">已花 ¥${formatMoney(spent)}</span></div>
                <div class="cat-budget-unset">设置预算 →</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ===================== 记一笔 / 编辑抽屉 =====================
  function openTxSheet(editingTx = null) {
    if (editingTx) {
      state.sheet.editingId = editingTx.id;
      state.sheet.type = editingTx.type;
      state.sheet.categoryId = editingTx.categoryId;
      state.sheet.expr = String(Number(editingTx.amount.toFixed(2)));
      $('txDateInput').value = editingTx.date;
      $('txNoteInput').value = editingTx.note || '';
      $('sheetDeleteBtn').hidden = false;
    } else {
      state.sheet.editingId = null;
      state.sheet.type = 'expense';
      state.sheet.categoryId = CATEGORIES.expense[0].id;
      state.sheet.expr = '0';
      // 如果当前浏览的是本月则默认今天，否则默认该月1日
      const isCurrentMonth =
        state.year === todayDate.getFullYear() && state.month === todayDate.getMonth() + 1;
      $('txDateInput').value = isCurrentMonth
        ? formatDateStr(todayDate)
        : `${state.year}-${pad2(state.month)}-01`;
      $('txNoteInput').value = '';
      $('sheetDeleteBtn').hidden = true;
    }

    syncSheetUI();
    $('txSheetBackdrop').hidden = false;
  }

  function closeTxSheet() {
    $('txSheetBackdrop').hidden = true;
  }

  function syncSheetUI() {
    // 切换按钮高亮
    $('sheetTypeToggle')
      .querySelectorAll('.seg-btn')
      .forEach((btn) => btn.classList.toggle('active', btn.dataset.type === state.sheet.type));

    // 分类网格
    const cats = CATEGORIES[state.sheet.type];
    if (!cats.some((c) => c.id === state.sheet.categoryId)) {
      state.sheet.categoryId = cats[0].id;
    }
    const selected = getCategory(state.sheet.type, state.sheet.categoryId);
    $('sheetSelectedIcon').textContent = selected.icon;
    $('sheetSelectedName').textContent = selected.name;

    $('sheetCategoryGrid').innerHTML = cats
      .map(
        (cat) => `
        <button type="button" class="cat-btn ${cat.id === state.sheet.categoryId ? 'selected' : ''}" data-cat-id="${cat.id}">
          <span class="cat-btn-icon">${cat.icon}</span>
          <span class="cat-btn-name">${cat.name}</span>
        </button>
      `
      )
      .join('');

    updateKeypadDisplay();
  }

  function hasPendingOperator(expr) {
    return /^.+[+-].+$/.test(expr);
  }

  function evaluateExpr(expr) {
    const clean = expr.replace(/[+-]$/, '');
    const tokens = clean.match(/[+-]?[^+-]+/g);
    if (!tokens) return 0;
    let sum = 0;
    for (const tok of tokens) {
      const val = parseFloat(tok);
      if (!Number.isNaN(val)) sum += val;
    }
    return Math.round(sum * 100) / 100;
  }

  function updateKeypadDisplay() {
    $('amountReadout').textContent = state.sheet.expr;
    const submitBtn = $('keypadSubmitBtn');
    submitBtn.textContent = hasPendingOperator(state.sheet.expr) ? '=' : '保存';
  }

  function handleKeypadInput(key) {
    let expr = state.sheet.expr;

    if (key === 'clear') {
      state.sheet.expr = '0';
      updateKeypadDisplay();
      return;
    }

    if (key === 'backspace') {
      expr = expr.length > 1 ? expr.slice(0, -1) : '0';
      state.sheet.expr = expr;
      updateKeypadDisplay();
      return;
    }

    if (key === 'submit') {
      if (hasPendingOperator(expr)) {
        const res = evaluateExpr(expr);
        state.sheet.expr = String(Math.max(0, res));
        updateKeypadDisplay();
        return;
      }
      submitTransaction();
      return;
    }

    if (key === '+' || key === '-') {
      if (expr === '0') return;
      if (/[+-]$/.test(expr)) {
        expr = expr.slice(0, -1) + key;
      } else {
        if (hasPendingOperator(expr)) {
          const res = Math.max(0, evaluateExpr(expr));
          expr = String(res) + key;
        } else {
          expr += key;
        }
      }
      state.sheet.expr = expr;
      updateKeypadDisplay();
      return;
    }

    // 获取当前正在输入的数字段
    const lastSeg = expr.split(/[+-]/).pop();

    if (key === '.') {
      if (lastSeg.includes('.')) return;
      if (lastSeg === '') expr += '0.';
      else expr += '.';
      state.sheet.expr = expr;
      updateKeypadDisplay();
      return;
    }

    // 数字 0-9
    if (/^\d$/.test(key)) {
      // 限制小数点后最多 2 位
      if (lastSeg.includes('.') && lastSeg.split('.')[1].length >= 2) return;
      // 限制单段长度
      if (lastSeg.replace('.', '').length >= 9) return;

      if (expr === '0') {
        expr = key;
      } else if (lastSeg === '0' && !lastSeg.includes('.')) {
        expr = expr.slice(0, -1) + key;
      } else {
        expr += key;
      }
      state.sheet.expr = expr;
      updateKeypadDisplay();
    }
  }

  function submitTransaction() {
    const amount = evaluateExpr(state.sheet.expr);
    if (!amount || amount <= 0) {
      showToast('请输入大于 0 的金额');
      return;
    }
    const dateVal = $('txDateInput').value || formatDateStr(todayDate);
    const noteVal = $('txNoteInput').value.trim();

    if (state.sheet.editingId) {
      const idx = state.data.transactions.findIndex((t) => t.id === state.sheet.editingId);
      if (idx !== -1) {
        state.data.transactions[idx] = {
          ...state.data.transactions[idx],
          type: state.sheet.type,
          categoryId: state.sheet.categoryId,
          amount,
          date: dateVal,
          note: noteVal
        };
      }
      showToast('账单已更新');
    } else {
      state.data.transactions.push({
        id: genId(),
        type: state.sheet.type,
        categoryId: state.sheet.categoryId,
        amount,
        date: dateVal,
        note: noteVal
      });
      // 如果记账日期是其他月份，自动切换过去方便查看
      const [y, m] = dateVal.split('-').map(Number);
      if (y && m) {
        state.year = y;
        state.month = m;
      }
      showToast('已记一笔');
    }

    saveData();
    closeTxSheet();
    renderAll();
  }

  function deleteCurrentTransaction() {
    if (!state.sheet.editingId) return;
    state.data.transactions = state.data.transactions.filter(
      (t) => t.id !== state.sheet.editingId
    );
    saveData();
    closeTxSheet();
    renderAll();
    showToast('账单已删除');
  }

  // ===================== 预算弹窗 =====================
  function openBudgetModal(target = 'total') {
    state.budgetModalTarget = target;
    const input = $('budgetAmountInput');
    const presetsWrap = $('budgetPresets');

    if (target === 'total') {
      $('budgetModalTitle').textContent = '设置月度总预算';
      $('budgetModalDesc').textContent = '设置本月总支出上限，达到 80% 及超支时系统会自动提醒。';
      input.value = state.data.budgets.total > 0 ? state.data.budgets.total : '';
      presetsWrap.innerHTML = [2000, 3000, 5000, 8000]
        .map((v) => `<button type="button" class="preset-btn" data-val="${v}">¥${v.toLocaleString()}</button>`)
        .join('');
    } else {
      const cat = getCategory('expense', target);
      $('budgetModalTitle').textContent = `设置「${cat.name}」预算`;
      $('budgetModalDesc').textContent = `为「${cat.name}」分类设置每月支出限额。`;
      const cur = Number(state.data.budgets.categories[target]) || 0;
      input.value = cur > 0 ? cur : '';
      presetsWrap.innerHTML = [300, 500, 1000, 1500]
        .map((v) => `<button type="button" class="preset-btn" data-val="${v}">¥${v.toLocaleString()}</button>`)
        .join('');
    }

    $('budgetModalBackdrop').hidden = false;
    setTimeout(() => input.focus(), 60);
  }

  function saveBudgetModal(clear = false) {
    const val = clear ? 0 : Math.max(0, Number($('budgetAmountInput').value) || 0);
    if (state.budgetModalTarget === 'total') {
      state.data.budgets.total = val;
    } else {
      if (val > 0) {
        state.data.budgets.categories[state.budgetModalTarget] = val;
      } else {
        delete state.data.budgets.categories[state.budgetModalTarget];
      }
    }
    saveData();
    $('budgetModalBackdrop').hidden = true;
    renderAll();
    showToast(val > 0 ? '预算已保存' : '已取消该预算');
  }

  // ===================== 导入导出 =====================
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportCsv() {
    const rows = [['日期', '类型', '分类', '金额', '备注']];
    const sorted = [...state.data.transactions].sort((a, b) => b.date.localeCompare(a.date));
    for (const tx of sorted) {
      const cat = getCategory(tx.type, tx.categoryId);
      const note = (tx.note || '').replace(/"/g, '""');
      rows.push([
        tx.date,
        tx.type === 'expense' ? '支出' : '收入',
        cat.name,
        tx.amount.toFixed(2),
        `"${note}"`
      ]);
    }
    const csv = '\uFEFF' + rows.map((r) => r.join(',')).join('\n');
    downloadFile(`清简记账_${formatDateStr(new Date())}.csv`, csv, 'text/csv;charset=utf-8;');
    showToast('已导出 CSV 表格');
  }

  function exportJson() {
    const payload = JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), ...state.data },
      null,
      2
    );
    downloadFile(`清简记账备份_${formatDateStr(new Date())}.json`, payload, 'application/json');
    showToast('已导出 JSON 备份');
  }

  function handleImportJson(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.transactions)) {
          throw new Error('格式无效');
        }
        state.data = {
          transactions: parsed.transactions,
          budgets: {
            total: Number(parsed.budgets?.total) || 0,
            categories: parsed.budgets?.categories || {}
          }
        };
        saveData();
        renderAll();
        showToast(`成功恢复 ${parsed.transactions.length} 条账单`);
      } catch (err) {
        showToast('备份文件格式不正确');
      }
    };
    reader.readAsText(file);
  }

  // ===================== 视图切换与事件绑定 =====================
  function switchView(viewName) {
    state.view = viewName;
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    $('appMain').scrollTop = 0;
    renderAll();
  }

  function shiftMonth(delta) {
    let m = state.month + delta;
    let y = state.year;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    state.year = y;
    state.month = m;
    state.selectedTrendIndex = null;
    state.selectedDonutCat = null;
    renderAll();
  }

  function bindEvents() {
    // 月份切换
    $('prevMonthBtn').addEventListener('click', () => shiftMonth(-1));
    $('nextMonthBtn').addEventListener('click', () => shiftMonth(1));
    $('monthLabelBtn').addEventListener('click', () => {
      state.year = todayDate.getFullYear();
      state.month = todayDate.getMonth() + 1;
      state.selectedTrendIndex = null;
      state.selectedDonutCat = null;
      renderAll();
      showToast('已回到本月');
    });

    // 搜索栏
    $('searchToggleBtn').addEventListener('click', () => {
      const wrap = $('searchBarWrap');
      wrap.hidden = !wrap.hidden;
      if (!wrap.hidden) {
        $('searchInput').focus();
      } else {
        state.searchQuery = '';
        $('searchInput').value = '';
        $('clearSearchBtn').hidden = true;
        renderHome();
      }
    });

    $('searchInput').addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      $('clearSearchBtn').hidden = !state.searchQuery;
      renderHome();
    });

    $('clearSearchBtn').addEventListener('click', () => {
      state.searchQuery = '';
      $('searchInput').value = '';
      $('clearSearchBtn').hidden = true;
      renderHome();
      $('searchInput').focus();
    });

    // 底部导航
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    $('quickTodayBtn').addEventListener('click', () => {
      state.year = todayDate.getFullYear();
      state.month = todayDate.getMonth() + 1;
      switchView('home');
    });

    // 首页预算条跳转
    $('homeBudgetPreview').addEventListener('click', () => switchView('budget'));

    // 首页筛选胶囊
    $('homeFilterChips').addEventListener('click', (e) => {
      const btn = e.target.closest('.chip');
      if (!btn) return;
      state.homeFilter = btn.dataset.filter;
      $('homeFilterChips')
        .querySelectorAll('.chip')
        .forEach((c) => c.classList.toggle('active', c === btn));
      renderHome();
    });

    // 点击账单编辑
    $('txListContainer').addEventListener('click', (e) => {
      const item = e.target.closest('.tx-item');
      if (!item) return;
      const tx = state.data.transactions.find((t) => t.id === item.dataset.txId);
      if (tx) openTxSheet(tx);
    });

    // 统计页切换
    $('statsTypeToggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.statsType = btn.dataset.type;
      state.selectedDonutCat = null;
      state.selectedTrendIndex = null;
      $('statsTypeToggle')
        .querySelectorAll('.seg-btn')
        .forEach((b) => b.classList.toggle('active', b === btn));
      renderStats();
    });

    $('statsPeriodToggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.statsPeriod = btn.dataset.period;
      state.selectedDonutCat = null;
      state.selectedTrendIndex = null;
      $('statsPeriodToggle')
        .querySelectorAll('.seg-btn')
        .forEach((b) => b.classList.toggle('active', b === btn));
      renderStats();
    });

    // 趋势柱状图点击高亮
    $('trendChartWrap').addEventListener('click', (e) => {
      const rect = e.target.closest('.trend-bar-rect');
      if (!rect) return;
      const idx = Number(rect.dataset.trendIdx);
      state.selectedTrendIndex = state.selectedTrendIndex === idx ? null : idx;
      renderStats();
    });

    // 环形图 / 图例点击高亮
    $('donutChartWrap').addEventListener('click', (e) => {
      const target = e.target.closest('[data-cat-id]');
      if (!target) return;
      const cid = target.dataset.catId;
      state.selectedDonutCat = state.selectedDonutCat === cid ? null : cid;
      renderStats();
    });

    // 记一笔按钮与抽屉
    $('openAddSheetBtn').addEventListener('click', () => openTxSheet(null));
    $('closeTxSheetBtn').addEventListener('click', closeTxSheet);
    $('txSheetBackdrop').addEventListener('click', (e) => {
      if (e.target === $('txSheetBackdrop')) closeTxSheet();
    });

    $('sheetTypeToggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      state.sheet.type = btn.dataset.type;
      state.sheet.categoryId = CATEGORIES[state.sheet.type][0].id;
      syncSheetUI();
    });

    $('sheetCategoryGrid').addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-btn');
      if (!btn) return;
      state.sheet.categoryId = btn.dataset.catId;
      syncSheetUI();
    });

    $('calcKeypad').addEventListener('click', (e) => {
      const btn = e.target.closest('.key-btn');
      if (!btn) return;
      handleKeypadInput(btn.dataset.key);
    });

    $('sheetDeleteBtn').addEventListener('click', deleteCurrentTransaction);

    // 桌面端键盘快捷输入支持
    document.addEventListener('keydown', (e) => {
      if ($('txSheetBackdrop').hidden) return;
      if (document.activeElement === $('txNoteInput') || document.activeElement === $('txDateInput')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitTransaction();
        }
        return;
      }
      if (/^[0-9.+-]$/.test(e.key)) {
        e.preventDefault();
        handleKeypadInput(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeypadInput('backspace');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleKeypadInput('submit');
      } else if (e.key === 'Escape') {
        closeTxSheet();
      }
    });

    // 预算设置弹窗
    $('editTotalBudgetBtn').addEventListener('click', () => openBudgetModal('total'));
    $('categoryBudgetList').addEventListener('click', (e) => {
      const row = e.target.closest('.cat-budget-row');
      if (!row) return;
      openBudgetModal(row.dataset.catBudget);
    });
    $('closeBudgetModalBtn').addEventListener('click', () => ($('budgetModalBackdrop').hidden = true));
    $('budgetModalBackdrop').addEventListener('click', (e) => {
      if (e.target === $('budgetModalBackdrop')) $('budgetModalBackdrop').hidden = true;
    });
    $('budgetPresets').addEventListener('click', (e) => {
      const btn = e.target.closest('.preset-btn');
      if (!btn) return;
      $('budgetAmountInput').value = btn.dataset.val;
    });
    $('saveBudgetBtn').addEventListener('click', () => saveBudgetModal(false));
    $('clearBudgetBtn').addEventListener('click', () => saveBudgetModal(true));

    // 导入导出与重置
    $('exportCsvBtn').addEventListener('click', exportCsv);
    $('exportJsonBtn').addEventListener('click', exportJson);
    $('importJsonBtn').addEventListener('click', () => $('importFileInput').click());
    $('importFileInput').addEventListener('change', (e) => {
      handleImportJson(e.target.files[0]);
      e.target.value = '';
    });

    $('clearDataBtn').addEventListener('click', () => ($('resetModalBackdrop').hidden = false));
    $('closeResetModalBtn').addEventListener('click', () => ($('resetModalBackdrop').hidden = true));
    $('resetModalBackdrop').addEventListener('click', (e) => {
      if (e.target === $('resetModalBackdrop')) $('resetModalBackdrop').hidden = true;
    });

    $('loadDemoDataBtn').addEventListener('click', () => {
      state.data = createDemoData();
      saveData();
      $('resetModalBackdrop').hidden = true;
      renderAll();
      showToast('已恢复示例账单数据');
    });

    $('wipeAllDataBtn').addEventListener('click', () => {
      state.data = { transactions: [], budgets: { total: 0, categories: {} } };
      saveData();
      $('resetModalBackdrop').hidden = true;
      renderAll();
      showToast('已清空全部数据');
    });
  }

  function registerSW() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // 启动应用
  loadData();
  bindEvents();
  renderAll();
  registerSW();
})();
