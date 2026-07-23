(function () {
  "use strict";

  function showBootError(message) {
    document.body.classList.add("app-error");
    const notice = document.createElement("div");
    notice.className = "boot-error";
    notice.setAttribute("role", "alert");
    notice.innerHTML = `<strong>图表资源加载失败</strong><span>${message}</span>`;
    document.body.prepend(notice);
  }

  const data = window.REPORT_DATA;
  if (!data) {
    showBootError("未找到 ./data.js，请确认该文件已上传到 GitHub Pages 的 index.html 同级目录。");
    return;
  }
  if (!window.echarts) {
    showBootError("未找到 ./echarts.min.js，请确认该文件已上传到 GitHub Pages 的 index.html 同级目录。");
    return;
  }

  document.documentElement.classList.add("js-enhanced");

  const rootStyle = getComputedStyle(document.documentElement);
  const token = (name, fallback) => rootStyle.getPropertyValue(name).trim() || fallback;
  const colors = {
    ink: token("--vi-color-heading", "#171c61"),
    text: token("--vi-color-text", "#4c4948"),
    muted: token("--vi-color-text-muted", "#666464"),
    line: token("--vi-color-border", "#d9e1e5"),
    blue: token("--vi-xiangjiang-blue", "#2c9fc8"),
    teal: token("--vi-common-blue", "#0068b7"),
    green: token("--vi-harmony-green", "#00a29a"),
    red: token("--vi-common-red", "#e60012"),
    gold: token("--vi-eco-yellow", "#fcc92c"),
    orange: token("--vi-orange", "#ea6522"),
    pale: token("--vi-quality-gray", "#b8b5b4"),
    paper: token("--vi-color-surface-soft", "#f4f8fa"),
    white: "#ffffff",
    vision: token("--vi-vision-blue", "#171c61"),
    progress: token("--vi-progress-blue", "#6b9dd2")
  };
  const chartPalette = [colors.blue, colors.teal, colors.green, colors.gold, colors.pale];

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const charts = new Map();
  const chartOptions = new Map();
  const chartTimers = new Map();

  function getChart(id) {
    const element = document.getElementById(id);
    if (!element) return null;
    if (!charts.has(id)) charts.set(id, echarts.init(element, null, { renderer: "canvas" }));
    return charts.get(id);
  }

  function setChart(id, option) {
    const chart = getChart(id);
    if (!chart) return;
    const element = document.getElementById(id);
    const enhancedSeries = (option.series || []).map((series) => {
      const enhanced = {
        ...series,
        emphasis: series.silent ? series.emphasis : { focus: "series", ...(series.emphasis || {}) }
      };
      if (series.type === "bar") {
        enhanced.animationDelay = (dataIndex) => Math.min(dataIndex * 55, 360);
        enhanced.itemStyle = { borderRadius: 3, ...(series.itemStyle || {}) };
      }
      if (series.type === "line") {
        enhanced.smooth = typeof series.smooth === "number" ? series.smooth : 0.16;
      }
      return enhanced;
    });
    const enhancedOption = {
      ...option,
      animation: !prefersReducedMotion,
      animationDuration: 820,
      animationDurationUpdate: 520,
      animationEasing: "cubicOut",
      animationEasingUpdate: "cubicOut",
      textStyle: {
        color: colors.ink,
        fontFamily: '"Microsoft YaHei", "Noto Sans SC", "Source Han Sans SC", "PingFang SC", Arial, sans-serif',
        fontSize: 12
      },
      series: enhancedSeries
    };
    chartOptions.set(id, enhancedOption);
    chart.setOption(enhancedOption, true);
    if (element?.classList.contains("is-chart-visible")) spotlightChart(id);
  }

  function numeric(value) {
    if (typeof value === "number") return value;
    const parsed = Number(String(value).replace(/[%\s,]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function numberText(value, digits) {
    const amount = numeric(value);
    const decimals = typeof digits === "number" ? digits : (Number.isInteger(amount) ? 0 : 2);
    return amount.toLocaleString("zh-CN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function sourceCaption(chartId, title, metric, period, unit, source) {
    const chartElement = document.getElementById(chartId);
    const caption = chartElement && chartElement.closest("figure")?.querySelector("figcaption");
    if (!caption) return;
    caption.replaceChildren();
    const strong = document.createElement("strong");
    strong.textContent = title;
    const meta = document.createElement("span");
    meta.textContent = `指标：${metric}｜时间：${period}｜单位：${unit}`;
    const citation = document.createElement("span");
    citation.textContent = `来源：${source}`;
    caption.append(strong, meta, citation);
  }

  function axisBase(dark) {
    const axisColor = dark ? "rgba(255,255,255,0.68)" : colors.muted;
    const splitColor = dark ? "rgba(255,255,255,0.12)" : colors.line;
    return {
      axisLine: { lineStyle: { color: splitColor } },
      axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 12 },
      splitLine: { lineStyle: { color: splitColor, type: "dashed" } }
    };
  }

  function tooltipBase(dark) {
    return {
      trigger: "axis",
      backgroundColor: dark ? "#ffffff" : colors.vision,
      borderWidth: 0,
      textStyle: { color: dark ? colors.ink : "#ffffff", fontSize: 13 },
      confine: true
    };
  }

  function spotlightChart(id) {
    if (prefersReducedMotion || id === "heroChart") return;
    const previousTimer = chartTimers.get(id);
    if (previousTimer) window.clearTimeout(previousTimer);
    const timer = window.setTimeout(() => {
      const chart = charts.get(id);
      const option = chartOptions.get(id);
      const firstSeries = option?.series?.find((series) => !series.silent && Array.isArray(series.data));
      if (!chart || !firstSeries?.data?.length) return;
      const yAxis = Array.isArray(option.yAxis) ? option.yAxis[0] : option.yAxis;
      const dataIndex = yAxis?.type === "category" ? 0 : firstSeries.data.length - 1;
      const seriesIndex = option.series.indexOf(firstSeries);
      chart.dispatchAction({ type: "highlight", seriesIndex, dataIndex });
      chart.dispatchAction({ type: "showTip", seriesIndex, dataIndex });
      window.setTimeout(() => {
        chart.dispatchAction({ type: "hideTip" });
        chart.dispatchAction({ type: "downplay", seriesIndex, dataIndex });
      }, 1350);
    }, 760);
    chartTimers.set(id, timer);
  }

  function renderHeroContent() {
    const kpiContainer = document.getElementById("heroKpis");
    data.overview.kpis.forEach((item) => {
      const block = document.createElement("div");
      block.className = "hero-kpi";
      const value = document.createElement("strong");
      const number = document.createElement("span");
      number.className = "hero-kpi-number";
      number.dataset.value = String(item.value);
      number.dataset.digits = String(Number.isInteger(item.value) ? 0 : 2);
      number.textContent = numberText(item.value);
      const unit = document.createElement("span");
      unit.className = "hero-kpi-unit";
      unit.textContent = item.unit;
      value.append(number, unit);
      const label = document.createElement("span");
      label.textContent = item.label;
      const source = document.createElement("small");
      source.textContent = item.source;
      block.append(value, label, source);
      kpiContainer.appendChild(block);
    });

    const fillList = (id, items) => {
      const list = document.getElementById(id);
      items.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        list.appendChild(li);
      });
    };
    fillList("strengthList", data.overview.strengths);
    fillList("pressureList", data.overview.pressures);
    document.getElementById("overviewSource").textContent = `来源：${data.overview.source}`;
    document.getElementById("methodText").textContent = data.meta.method;
  }

  function renderCompanyDistribution() {
    const categories = ["沪深主板", "科创板", "创业板", "省国资委", "省文资委", "省财政厅"];
    const values = [18, 2, 1, 17, 3, 1];
    setChart("companyDistributionChart", {
      tooltip: {
        ...tooltipBase(false),
        trigger: "item",
        formatter: ({ name, value }) => `${name}<br><strong>${value}家</strong>`
      },
      grid: { left: 88, right: 36, top: 28, bottom: 34 },
      xAxis: { type: "value", ...axisBase(false), splitNumber: 4 },
      yAxis: {
        type: "category",
        data: categories,
        inverse: true,
        ...axisBase(false),
        axisLabel: { color: colors.ink, fontSize: 12 }
      },
      series: [{
        type: "bar",
        data: values.map((value, index) => ({
          value,
          itemStyle: { color: index < 3 ? colors.blue : colors.teal }
        })),
        barMaxWidth: 24,
        label: { show: true, position: "right", color: colors.ink, formatter: "{c}家" }
      }]
    });
  }

  function optionElements(select, values) {
    values.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  }

  function renderCompanyTable() {
    const columns = data.basicCompanies.columns;
    const rows = data.basicCompanies.rows;
    const regulatorSelect = document.getElementById("companyRegulatorFilter");
    const industrySelect = document.getElementById("companyIndustryFilter");
    const searchInput = document.getElementById("companySearch");
    optionElements(regulatorSelect, [...new Set(rows.map((row) => row["监管部门"]))].sort());
    optionElements(industrySelect, [...new Set(rows.map((row) => row["所属行业"]))].sort());

    function update() {
      const regulator = regulatorSelect.value;
      const industry = industrySelect.value;
      const term = searchInput.value.trim().toLowerCase();
      const filtered = rows.filter((row) => {
        const matchRegulator = !regulator || row["监管部门"] === regulator;
        const matchIndustry = !industry || row["所属行业"] === industry;
        const matchTerm = !term || row["公司名称"].toLowerCase().includes(term);
        return matchRegulator && matchIndustry && matchTerm;
      });
      const tbody = document.querySelector("#companyTable tbody");
      tbody.replaceChildren();
      filtered.forEach((row) => {
        const tr = document.createElement("tr");
        columns.forEach((column) => {
          const td = document.createElement("td");
          td.textContent = row[column];
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      document.getElementById("companyResultCount").textContent = `显示 ${filtered.length} / ${rows.length} 家`;
    }

    regulatorSelect.addEventListener("change", update);
    industrySelect.addEventListener("change", update);
    searchInput.addEventListener("input", update);
    update();
    renderGenericTable(document.getElementById("appendixTable"), data.companyAppendix);
  }

  function renderGenericTable(table, payload) {
    table.replaceChildren();
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    payload.columns.forEach((column) => {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = column;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    const tbody = document.createElement("tbody");
    payload.rows.forEach((row) => {
      const tr = document.createElement("tr");
      payload.columns.forEach((column) => {
        const td = document.createElement("td");
        td.textContent = row[column];
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
  }

  function renderTrendChart(chartId, seriesKey, dark) {
    const series = data.trends[seriesKey];
    const hasGrowth = Array.isArray(series.growth);
    const textColor = dark ? colors.white : colors.ink;
    setChart(chartId, {
      color: [dark ? colors.progress : colors.blue, dark ? colors.gold : colors.teal],
      tooltip: {
        ...tooltipBase(dark),
        formatter(params) {
          const items = Array.isArray(params) ? params : [params];
          const year = items[0]?.axisValue || "";
          const lines = items.map((item) => {
            const suffix = item.seriesName === "同比增速" ? "%" : series.unit;
            return `${item.marker}${item.seriesName}：${numberText(item.value)}${suffix}`;
          });
          return `${year}<br>${lines.join("<br>")}`;
        }
      },
      legend: {
        top: 16,
        right: 20,
        textStyle: { color: textColor, fontSize: 12 },
        data: hasGrowth ? [series.label, "同比增速"] : [series.label]
      },
      grid: { left: 68, right: hasGrowth ? 66 : 30, top: 66, bottom: 50 },
      xAxis: {
        type: "category",
        data: data.trends.years,
        ...axisBase(dark),
        axisLabel: { color: dark ? "#b6c0bd" : colors.muted, fontSize: 12 }
      },
      yAxis: [
        {
          type: "value",
          name: series.unit,
          nameTextStyle: { color: dark ? "#b6c0bd" : colors.muted },
          min: 0,
          ...axisBase(dark)
        },
        ...(hasGrowth ? [{
          type: "value",
          name: "%",
          nameTextStyle: { color: dark ? "#b6c0bd" : colors.muted },
          axisLabel: { color: dark ? "#b6c0bd" : colors.muted, formatter: "{value}%", fontSize: 12 },
          axisLine: { lineStyle: { color: dark ? "#5b6965" : colors.line } },
          axisTick: { show: false },
          splitLine: { show: false }
        }] : [])
      ],
      series: [
        {
          name: series.label,
          type: "bar",
          data: series.values,
          barMaxWidth: 42,
          itemStyle: { color: dark ? colors.progress : colors.blue }
        },
        ...(hasGrowth ? [{
          name: "同比增速",
          type: "line",
          yAxisIndex: 1,
          data: series.growth,
          symbol: "circle",
          symbolSize: 7,
          lineStyle: { width: 3, color: dark ? colors.gold : colors.teal },
          itemStyle: { color: dark ? colors.gold : colors.teal }
        }] : [])
      ]
    });
    sourceCaption(chartId, `${series.label}及变化趋势`, hasGrowth ? `${series.label}、同比增速` : series.label, "2021—2025年", `${series.unit}、%`, series.source);
  }

  function bindTabs(containerId, handler) {
    const container = document.getElementById(containerId);
    const buttons = [...container.querySelectorAll("button[data-series]")];
    container.setAttribute("role", "tablist");
    buttons.forEach((button) => {
      button.setAttribute("role", "tab");
      const active = button.classList.contains("is-active");
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    const activate = (button) => {
      buttons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
        item.tabIndex = active ? 0 : -1;
      });
      handler(button.dataset.series);
    };
    container.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-series]");
      if (button) activate(button);
    });
    container.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      const current = buttons.indexOf(document.activeElement);
      if (current < 0) return;
      event.preventDefault();
      const next = event.key === "Home"
        ? 0
        : (event.key === "End" ? buttons.length - 1 : (current + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length);
      buttons[next].focus();
      activate(buttons[next]);
    });
  }

  function renderRankingChart(chartId, structure, title) {
    const items = structure.labels.map((label, index) => ({ label, value: structure.values[index] }));
    items.sort((a, b) => b.value - a.value);
    setChart(chartId, {
      tooltip: {
        trigger: "item",
        formatter: ({ name, value }) => `${name}<br><strong>${numberText(value, 2)}%</strong>`,
        backgroundColor: colors.ink,
        borderWidth: 0,
        textStyle: { color: "#ffffff" },
        confine: true
      },
      grid: { left: 92, right: 40, top: 34, bottom: 34 },
      xAxis: { type: "value", axisLabel: { formatter: "{value}%", color: colors.muted }, ...axisBase(false) },
      yAxis: {
        type: "category",
        data: items.map((item) => item.label),
        inverse: true,
        ...axisBase(false),
        axisLabel: { color: colors.ink, fontSize: 12, width: 82, overflow: "truncate" }
      },
      series: [{
        type: "bar",
        data: items.map((item, index) => ({
          value: item.value,
          itemStyle: { color: chartPalette[index % chartPalette.length] }
        })),
        barMaxWidth: 25,
        label: { show: true, position: "right", color: colors.ink, formatter: ({ value }) => `${numberText(value, 2)}%` }
      }]
    });
    sourceCaption(chartId, title, "企业占比", "2025年", "%", structure.source);
  }

  function renderBalance() {
    renderTrendChart("balanceChart", "assets", false);
    bindTabs("balanceTabs", (key) => renderTrendChart("balanceChart", key, false));
  }

  function renderPerformance() {
    renderTrendChart("performanceChart", "revenue", false);
    renderRankingChart("performanceStructureChart", data.structures.revenue, "营业总收入结构");
    bindTabs("performanceTabs", (key) => {
      renderTrendChart("performanceChart", key, false);
      if (key === "revenue") {
        renderRankingChart("performanceStructureChart", data.structures.revenue, "营业总收入结构");
      } else {
        renderRankingChart("performanceStructureChart", data.structures.profit, "利润总额结构");
      }
    });
  }

  function renderMarket() {
    renderTrendChart("marketCapChart", "marketCap", true);
    const pb = data.structures.pb;
    const dividend = data.trends.dividendYield;
    setChart("marketStructureChart", {
      title: [
        { text: "市净率结构", left: 26, top: 15, textStyle: { color: colors.white, fontSize: 13, fontWeight: 600 } },
        { text: "平均股息率", left: 26, top: 172, textStyle: { color: colors.white, fontSize: 13, fontWeight: 600 } }
      ],
      tooltip: { ...tooltipBase(true), trigger: "item" },
      grid: [
        { left: 26, right: 26, top: 56, height: 62 },
        { left: 52, right: 30, top: 218, bottom: 48 }
      ],
      xAxis: [
        {
          gridIndex: 0,
          type: "value",
          max: 100,
          axisLabel: { color: "#b6c0bd", formatter: "{value}%" },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false }
        },
        {
          gridIndex: 1,
          type: "category",
          data: data.trends.years,
          ...axisBase(true),
          axisLabel: { color: "#b6c0bd", fontSize: 12 }
        }
      ],
      yAxis: [
        { gridIndex: 0, type: "category", data: ["企业占比"], show: false },
        {
          gridIndex: 1,
          type: "value",
          min: 0.7,
          max: 1.5,
          axisLabel: { color: "#b6c0bd", formatter: "{value}%" },
          axisLine: { lineStyle: { color: "#5b6965" } },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: "rgba(255,255,255,0.12)", type: "dashed" } }
        }
      ],
      series: [
        ...pb.labels.map((label, index) => ({
          name: label,
          type: "bar",
          stack: "pb",
          xAxisIndex: 0,
          yAxisIndex: 0,
          data: [pb.values[index]],
          barWidth: 34,
          itemStyle: { color: [colors.progress, colors.gold, colors.green][index] },
          label: { show: true, position: "inside", color: index === 1 ? colors.ink : "#ffffff", formatter: `${label}\n${pb.values[index]}%`, fontSize: 11 }
        })),
        {
          name: "平均股息率",
          type: "line",
          xAxisIndex: 1,
          yAxisIndex: 1,
          data: dividend.values,
          symbolSize: 7,
          lineStyle: { color: colors.gold, width: 3 },
          itemStyle: { color: colors.gold },
          label: { show: true, position: "top", color: "#eef2f0", formatter: "{c}%", fontSize: 11 }
        }
      ]
    });
    sourceCaption("marketStructureChart", "估值结构与股东回报", "市净率区间、平均股息率", "2021—2025年（市净率为2025年）", "%", `${pb.source}；${dividend.source}`);
  }

  function renderCapital() {
    const series = data.trends.privatePlacement;
    setChart("capitalChart", {
      tooltip: {
        trigger: "axis",
        formatter: (items) => `${items[0].axisValue}<br>${items[0].marker}实际募资：${numberText(items[0].value, 2)}亿元`,
        ...tooltipBase(false)
      },
      grid: { left: 70, right: 30, top: 36, bottom: 52 },
      xAxis: { type: "category", data: data.trends.years, ...axisBase(false) },
      yAxis: { type: "value", name: "亿元", nameTextStyle: { color: colors.muted }, ...axisBase(false) },
      series: [{
        type: "bar",
        data: series.values,
        barMaxWidth: 46,
        itemStyle: { color: colors.blue },
        label: { show: true, position: "top", color: colors.ink, formatter: ({ value }) => numberText(value, 2) }
      }]
    });
    sourceCaption("capitalChart", "定向增发实际募资", "实际募资金额", "2021—2025年", "亿元", series.source);

    const facts = [
      [`${data.capital.privatePlacementCount}笔`, "累计定向增发"],
      [`${numberText(data.capital.privatePlacementTotal, 2)}亿元`, "定增实际募资总额"],
      [`${data.capital.mergerCount}起`, "并购重组案例"],
      [`${data.capital.mergerSuccess}起 / ${numberText(data.capital.mergerValue, 1)}亿元`, "成功案例 / 交易总价值"]
    ];
    const container = document.getElementById("capitalFacts");
    facts.forEach(([value, label]) => {
      const item = document.createElement("div");
      item.className = "capital-fact";
      const strong = document.createElement("strong");
      strong.textContent = value;
      const span = document.createElement("span");
      span.textContent = label;
      item.append(strong, span);
      container.appendChild(item);
    });
    document.getElementById("capitalConclusion").textContent = `${data.capital.conclusion} 来源：${data.capital.source}`;
  }

  function renderInnovationTrend(seriesKey) {
    const primary = data.trends[seriesKey];
    const secondary = seriesKey === "rdSpend"
      ? data.trends.rdIntensity
      : (seriesKey === "rdPeople" ? data.trends.rdPeopleShare : null);
    const secondaryLabel = secondary ? secondary.label : "同比增速";
    const secondaryValues = secondary ? secondary.values : primary.growth;
    const source = secondary ? [...new Set([primary.source, secondary.source])].join("；") : primary.source;

    setChart("innovationChart", {
      color: [colors.blue, colors.teal],
      tooltip: {
        ...tooltipBase(false),
        formatter(items) {
          return `${items[0].axisValue}<br>${items[0].marker}${primary.label}：${numberText(items[0].value)}${primary.unit}<br>${items[1].marker}${secondaryLabel}：${numberText(items[1].value, 2)}%`;
        }
      },
      legend: { top: 16, right: 20, data: [primary.label, secondaryLabel], textStyle: { color: colors.ink, fontSize: 12 } },
      grid: { left: 70, right: 66, top: 66, bottom: 50 },
      xAxis: { type: "category", data: data.trends.years, ...axisBase(false) },
      yAxis: [
        { type: "value", name: primary.unit, nameTextStyle: { color: colors.muted }, min: 0, ...axisBase(false) },
        { type: "value", name: "%", nameTextStyle: { color: colors.muted }, axisLabel: { color: colors.muted, formatter: "{value}%", fontSize: 12 }, axisLine: { lineStyle: { color: colors.line } }, axisTick: { show: false }, splitLine: { show: false } }
      ],
      series: [
        { name: primary.label, type: "bar", data: primary.values, barMaxWidth: 42, itemStyle: { color: colors.blue } },
        { name: secondaryLabel, type: "line", yAxisIndex: 1, data: secondaryValues, symbol: "circle", symbolSize: 7, lineStyle: { width: 3, color: colors.teal }, itemStyle: { color: colors.teal } }
      ]
    });
    sourceCaption("innovationChart", `${primary.label}与${secondaryLabel}`, `${primary.label}、${secondaryLabel}`, "2021—2025年", `${primary.unit}、%`, source);
  }

  function renderInnovation() {
    renderInnovationTrend("rdSpend");
    renderRankingChart("rdStructureChart", data.structures.rd, "研发投入结构");
    bindTabs("innovationTabs", renderInnovationTrend);
  }

  function renderOverseas() {
    const revenue = data.trends.overseasRevenue;
    const share = data.trends.overseasShare;
    setChart("overseasChart", {
      tooltip: {
        ...tooltipBase(false),
        formatter(items) {
          return `${items[0].axisValue}<br>${items[0].marker}境外业务收入：${numberText(items[0].value, 2)}亿元<br>${items[1].marker}收入占比：${numberText(items[1].value, 2)}%`;
        }
      },
      legend: { top: 18, right: 26, data: ["境外业务收入", "收入占比"], textStyle: { color: colors.ink } },
      grid: { left: 72, right: 68, top: 68, bottom: 52 },
      xAxis: { type: "category", data: data.trends.years, ...axisBase(false) },
      yAxis: [
        { type: "value", name: "亿元", nameTextStyle: { color: colors.muted }, ...axisBase(false) },
        { type: "value", name: "%", axisLabel: { formatter: "{value}%", color: colors.muted }, axisLine: { lineStyle: { color: colors.line } }, axisTick: { show: false }, splitLine: { show: false } }
      ],
      series: [
        { name: "境外业务收入", type: "bar", data: revenue.values, barMaxWidth: 54, itemStyle: { color: colors.blue } },
        { name: "收入占比", type: "line", yAxisIndex: 1, data: share.values, symbolSize: 8, lineStyle: { width: 3, color: colors.green }, itemStyle: { color: colors.green } }
      ]
    });
    sourceCaption("overseasChart", "境外业务收入与收入占比", "境外业务收入、境外业务收入占比", "2021—2025年", "亿元、%", `${revenue.source}；${share.source}`);
  }

  function renderEsg() {
    const esg = data.trends.esg;
    setChart("esgChart", {
      tooltip: {
        trigger: "axis",
        formatter: (items) => `${items[0].axisValue}<br>${items[0].marker}评分均值：${numberText(items[0].value, 2)}分`,
        ...tooltipBase(false)
      },
      grid: { left: 62, right: 30, top: 46, bottom: 52 },
      xAxis: { type: "category", data: data.trends.years, ...axisBase(false) },
      yAxis: { type: "value", min: 5.4, max: 6.1, name: "分", nameTextStyle: { color: colors.muted }, ...axisBase(false) },
      series: [{
        type: "line",
        data: esg.values,
        symbolSize: 9,
        lineStyle: { width: 3, color: colors.red },
        itemStyle: { color: colors.red },
        label: { show: true, position: "top", color: colors.ink, formatter: ({ value }) => numberText(value, 2) }
      }]
    });
    sourceCaption("esgChart", "Wind ESG评分均值", "Wind ESG综合评分均值", "2021—2025年", "分", esg.source);

    const tax = data.trends.tax;
    const donations = data.trends.donations;
    setChart("socialChart", {
      tooltip: {
        ...tooltipBase(false),
        formatter(items) {
          return `${items[0].axisValue}<br>${items[0].marker}税收贡献：${numberText(items[0].value, 2)}亿元<br>${items[1].marker}对外捐赠：${numberText(items[1].value, 2)}万元`;
        }
      },
      legend: { top: 12, right: 18, data: ["税收贡献", "对外捐赠"], textStyle: { color: colors.ink, fontSize: 12 } },
      grid: { left: 64, right: 68, top: 58, bottom: 52 },
      xAxis: { type: "category", data: data.trends.years, ...axisBase(false) },
      yAxis: [
        { type: "value", name: "亿元", nameTextStyle: { color: colors.muted }, ...axisBase(false) },
        { type: "value", name: "万元", nameTextStyle: { color: colors.muted }, axisLabel: { color: colors.muted }, axisLine: { lineStyle: { color: colors.line } }, axisTick: { show: false }, splitLine: { show: false } }
      ],
      series: [
        { name: "税收贡献", type: "line", data: tax.values, symbolSize: 7, lineStyle: { color: colors.blue, width: 3 }, itemStyle: { color: colors.blue } },
        { name: "对外捐赠", type: "line", yAxisIndex: 1, data: donations.values, symbolSize: 7, lineStyle: { color: colors.green, width: 3 }, itemStyle: { color: colors.green } }
      ]
    });
    sourceCaption("socialChart", "税收贡献与对外捐赠", "税收贡献、对外捐赠", "2021—2025年", "亿元、万元", `${tax.source}；${donations.source}`);
  }

  const regionalMetrics = [
    { label: "总资产", group: "operations", field: "总资产", unit: "亿元", reading: "湖南总资产5046.55亿元，位列中部六省第3。" },
    { label: "营业总收入", group: "operations", field: "总营收", unit: "亿元", reading: "湖南营业总收入3047.03亿元，位列中部六省第3。" },
    { label: "利润总额", group: "operations", field: "总利润", unit: "亿元", reading: "湖南利润总额164.07亿元，位列中部六省第3。" },
    { label: "科创板企业数量", group: "boards", field: "科创板", unit: "家", reading: "湖南科创板省属国有上市公司2家，在中部六省中数量领先。" },
    { label: "创业板企业数量", group: "boards", field: "创业板", unit: "家", reading: "湖南创业板省属国有上市公司1家，成长型企业储备仍显不足。" },
    { label: "北交所企业数量", group: "boards", field: "北交所", unit: "家", reading: "湖南暂无北交所省属国有上市公司。" },
    { label: "净利率", group: "profitability", field: "净利率", unit: "%", reading: "湖南净利率4.64%，位列中部六省第3。" },
    { label: "净资产收益率", group: "profitability", field: "净资产收益率", unit: "%", reading: "湖南净资产收益率5.9%，位列中部六省第3。" },
    { label: "营收增长率", group: "growth", field: "营收增长率", unit: "%", reading: "湖南营收增长率2.36%，位列中部六省第3。" },
    { label: "净利润增长率", group: "growth", field: "净利润增长率", unit: "%", reading: "湖南净利润增长率16.75%，位列中部六省第1，但报告指出主要受贵金属价格周期带动。" },
    { label: "资产负债率", group: "debt", field: "资产负债率", unit: "%", reading: "湖南资产负债率51.58%，为中部六省最低。" },
    { label: "EBIT利息保障倍数", group: "debt", field: "EBIT利息保障倍数", unit: "倍", reading: "湖南EBIT利息保障倍数7.43，位列中部六省第1。" },
    { label: "总市值", group: "market", field: "市值", unit: "亿元", reading: "湖南总市值3359.98亿元，位列中部六省第3。" },
    { label: "平均市值", group: "market", field: "平均市值", unit: "亿元", reading: "湖南平均市值160亿元，位列中部六省第4。" },
    { label: "上市公司数量", group: "market", field: "上市公司数量", unit: "家", reading: "湖南省属国有上市公司21家，位列中部六省第2。" },
    { label: "千亿市值企业数量", group: "marketDistribution", field: "1000以上", unit: "家", reading: "湖南暂无市值1000亿元以上的省属国有上市公司。" },
    { label: "定向增发金额", group: "capital", field: "定向增发（实际募资总额）", unit: "亿元", reading: "2025年湖南定向增发实际募资32.15亿元，位列中部六省第3。" },
    { label: "并购重组数量", group: "capital", field: "并购重组数量", unit: "次", reading: "2025年湖南发生1起并购重组。" },
    { label: "研发经费投入强度", group: "innovation", field: "研发经费投入强度", unit: "%", reading: "湖南研发经费投入强度3.53%，位列中部六省第1。" },
    { label: "研发人员占比", group: "innovation", field: "研发人员占比", unit: "%", reading: "湖南研发人员占比16.77%，位列中部六省第1。" },
    { label: "有效发明专利数", group: "innovation", field: "有效发明专利数", unit: "件", reading: "湖南有效发明专利11940件，位列中部六省第2。" },
    { label: "海外营收", group: "overseas", field: "海外营收", unit: "亿元", reading: "湖南海外营收433.65亿元，位列中部六省第3。" },
    { label: "海外营收占比", group: "overseas", field: "海外营收占总营收占比", unit: "%", reading: "湖南海外营收占比14.23%，位列中部六省第2。" }
  ];

  function renderRegional() {
    const select = document.getElementById("regionalMetricSelect");
    regionalMetrics.forEach((metric, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = metric.label;
      select.appendChild(option);
    });

    function update() {
      const metric = regionalMetrics[Number(select.value) || 0];
      const payload = data.middleProvinces[metric.group];
      const items = payload.rows
        .filter((row) => row["省份"] !== "总计")
        .map((row) => ({ name: row["省份"], value: numeric(row[metric.field]) }));
      items.sort((a, b) => b.value - a.value);
      setChart("regionalChart", {
        tooltip: {
          trigger: "item",
          formatter: ({ name, value }) => `${name}<br><strong>${numberText(value)}${metric.unit}</strong>`,
          backgroundColor: colors.ink,
          borderWidth: 0,
          textStyle: { color: "#ffffff" },
          confine: true
        },
        grid: { left: 72, right: 70, top: 34, bottom: 42 },
        xAxis: { type: "value", name: metric.unit, nameTextStyle: { color: colors.muted }, ...axisBase(false) },
        yAxis: { type: "category", data: items.map((item) => item.name), inverse: true, ...axisBase(false), axisLabel: { color: colors.ink, fontSize: 12 } },
        series: [{
          type: "bar",
          data: items.map((item) => ({
            value: item.value,
            itemStyle: { color: item.name === "湖南" ? colors.blue : colors.progress }
          })),
          barMaxWidth: 38,
          label: { show: true, position: "right", color: colors.ink, formatter: ({ value }) => `${numberText(value)}${metric.unit}` }
        }]
      });
      document.getElementById("regionalReading").textContent = metric.reading;
      sourceCaption("regionalChart", `中部六省${metric.label}对比`, metric.label, "2025年", metric.unit, payload.source);
      renderGenericTable(document.getElementById("regionalTable"), payload);
    }

    select.addEventListener("change", update);
    update();
  }

  function renderIndustry() {
    const industrySelect = document.getElementById("industrySelect");
    const metricSelect = document.getElementById("industryMetricSelect");
    data.industries.forEach((industry, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = industry.title;
      industrySelect.appendChild(option);
    });

    function populateMetrics(industry) {
      metricSelect.replaceChildren();
      industry.table.rows.forEach((row, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = row["企业核心指标"];
        metricSelect.appendChild(option);
      });
    }

    function updateIndustry(resetMetric) {
      const industry = data.industries[Number(industrySelect.value) || 0];
      if (resetMetric) populateMetrics(industry);
      const metricIndex = Math.min(Number(metricSelect.value) || 0, industry.table.rows.length - 1);
      const row = industry.table.rows[metricIndex];
      const metricName = row["企业核心指标"];
      const entities = industry.table.columns.slice(1);
      const values = entities.map((entity) => numeric(row[entity]));
      const unit = entities.some((entity) => String(row[entity]).includes("%"))
        ? "%"
        : (metricName.match(/（([^）]+)）/)?.[1] || "");

      setChart("industryChart", {
        tooltip: {
          trigger: "item",
          formatter: ({ name, value }) => `${name}<br><strong>${numberText(value)}${unit}</strong>`,
          backgroundColor: colors.ink,
          borderWidth: 0,
          textStyle: { color: "#ffffff" },
          confine: true
        },
        grid: { left: 116, right: 74, top: 34, bottom: 42 },
        xAxis: { type: "value", name: unit, nameTextStyle: { color: colors.muted }, scale: true, ...axisBase(false) },
        yAxis: {
          type: "category",
          data: entities,
          inverse: true,
          ...axisBase(false),
          axisLabel: { color: colors.ink, fontSize: 12, width: 104, overflow: "truncate" }
        },
        series: [{
          type: "bar",
          data: values.map((value, index) => ({
            value,
            itemStyle: { color: entities[index] === "行业平均值" ? colors.pale : [colors.blue, colors.teal, colors.green, colors.orange][index % 4] }
          })),
          barMaxWidth: 34,
          label: { show: true, position: "right", color: colors.ink, formatter: ({ value }) => `${numberText(value)}${unit}` }
        }]
      });

      document.getElementById("industryTitle").textContent = industry.title;
      document.getElementById("industrySummary").textContent = industry.summary;
      sourceCaption("industryChart", `${industry.title}对标`, metricName, "2025年", unit || "见指标", industry.source);
      renderGenericTable(document.getElementById("industryTable"), industry.table);
    }

    industrySelect.addEventListener("change", () => updateIndustry(true));
    metricSelect.addEventListener("change", () => updateIndustry(false));
    populateMetrics(data.industries[0]);
    updateIndustry(false);
  }

  function renderRecommendations() {
    const list = document.getElementById("recommendationList");
    data.recommendations.forEach((item, index) => {
      const details = document.createElement("details");
      details.className = "recommendation-item";
      if (index === 0) details.open = true;
      const summary = document.createElement("summary");
      const number = document.createElement("span");
      number.className = "recommendation-number";
      number.textContent = item.number;
      const title = document.createElement("span");
      title.className = "recommendation-title";
      title.textContent = item.title;
      const state = document.createElement("span");
      state.className = "recommendation-state";
      state.textContent = "展开 / 收起";
      summary.append(number, title, state);
      const body = document.createElement("div");
      body.className = "recommendation-body";
      const ol = document.createElement("ol");
      item.actions.forEach((action) => {
        const li = document.createElement("li");
        li.textContent = action;
        ol.appendChild(li);
      });
      const source = document.createElement("p");
      source.className = "recommendation-source";
      source.textContent = `来源：${item.source}`;
      body.append(ol, source);
      details.append(summary, body);
      const updateState = () => {
        state.textContent = details.open ? "收起" : "展开";
        summary.setAttribute("aria-expanded", String(details.open));
      };
      details.addEventListener("toggle", updateState);
      updateState();
      list.appendChild(details);
    });
  }

  function setupNavigation() {
    const menuButton = document.getElementById("menuButton");
    const backdrop = document.getElementById("sidebarBackdrop");
    const navLinks = [...document.querySelectorAll(".section-nav a")];
    const closeNav = () => {
      document.body.classList.remove("nav-open");
      menuButton.setAttribute("aria-expanded", "false");
      backdrop.hidden = true;
    };
    menuButton.addEventListener("click", () => {
      const open = document.body.classList.toggle("nav-open");
      menuButton.setAttribute("aria-expanded", String(open));
      backdrop.hidden = !open;
    });
    backdrop.addEventListener("click", closeNav);
    navLinks.forEach((link) => link.addEventListener("click", closeNav));

    const sectionMap = new Map(navLinks.map((link) => [link.getAttribute("href").slice(1), link]));
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      navLinks.forEach((link) => link.classList.toggle("is-active", link === sectionMap.get(visible.target.id)));
    }, { rootMargin: "-18% 0px -68% 0px", threshold: [0, 0.1, 0.4] });
    document.querySelectorAll(".section-anchor").forEach((section) => observer.observe(section));

    const backToTop = document.getElementById("backToTop");
    const updateTopButton = () => backToTop.classList.toggle("is-visible", window.scrollY > 800);
    window.addEventListener("scroll", updateTopButton, { passive: true });
    backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" }));
    updateTopButton();
  }

  function setupResize() {
    let frame = 0;
    const resizeCharts = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => charts.forEach((chart) => chart.resize()));
    };
    window.addEventListener("resize", resizeCharts, { passive: true });
    window.visualViewport?.addEventListener("resize", resizeCharts, { passive: true });
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(resizeCharts);
      document.querySelectorAll(".chart").forEach((element) => observer.observe(element));
    }
  }

  function animateHeroCounters() {
    const counters = [...document.querySelectorAll(".hero-kpi-number")];
    if (prefersReducedMotion) return;
    const startTime = performance.now();
    const duration = 1050;
    const formats = counters.map((counter) => {
      const digits = Number(counter.dataset.digits || 0);
      counter.textContent = numberText(0, digits);
      return {
        counter,
        target: numeric(counter.dataset.value),
        digits,
        formatter: new Intl.NumberFormat("zh-CN", {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits
        })
      };
    });
    const tick = (time) => {
      const progress = Math.min((time - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      formats.forEach(({ counter, target, digits, formatter }) => {
        const value = digits ? target * eased : Math.round(target * eased);
        counter.textContent = formatter.format(value);
      });
      if (progress < 1) window.requestAnimationFrame(tick);
    };
    window.requestAnimationFrame(tick);
  }

  function setupMotion() {
    const sections = [...document.querySelectorAll(".hero, .report-intro, .content-section, .methodology")];
    const chartElements = [...document.querySelectorAll(".chart")];
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      sections.forEach((section) => section.classList.add("is-revealed"));
      chartElements.forEach((element) => element.classList.add("is-chart-visible"));
      return;
    }

    document.documentElement.classList.add("motion-ready");
    const sectionObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        if (entry.target.classList.contains("hero")) animateHeroCounters();
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });

    const chartObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        const chart = charts.get(element.id);
        const option = chartOptions.get(element.id);
        element.classList.add("is-chart-visible");
        if (chart && option) {
          chart.clear();
          chart.setOption(option, true);
          spotlightChart(element.id);
        }
        observer.unobserve(element);
      });
    }, { rootMargin: "80px 0px -8% 0px", threshold: 0.12 });

    sections.forEach((section) => sectionObserver.observe(section));
    chartElements.forEach((element) => chartObserver.observe(element));
  }

  function setupReadingProgress() {
    const progress = document.getElementById("readingProgress");
    if (!progress) return;
    let frame = 0;
    const update = () => {
      const available = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const ratio = Math.min(Math.max(window.scrollY / available, 0), 1);
      progress.style.transform = `scaleX(${ratio})`;
      frame = 0;
    };
    const requestUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    update();
  }

  function init() {
    renderHeroContent();
    renderCompanyDistribution();
    renderCompanyTable();
    renderBalance();
    renderPerformance();
    renderMarket();
    renderCapital();
    renderInnovation();
    renderOverseas();
    renderEsg();
    renderRegional();
    renderIndustry();
    renderRecommendations();
    setupNavigation();
    setupResize();
    setupMotion();
    setupReadingProgress();
  }

  init();
})();
