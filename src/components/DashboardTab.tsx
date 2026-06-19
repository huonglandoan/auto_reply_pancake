"use client";

import React, { useState, useMemo } from "react";

interface DashboardProps {
  stats: {
    totalProcessed: number;
    autoReplied: number;
    transferredToSale: number;
    errors: number;
    channels: {
      shopee: number;
      tiktok: number;
      zalo: number;
      facebook: number;
    };
  };
  logs: any[];
}

const INTENT_LABELS: Record<string, string> = {
  price: "Hỏi giá (price)",
  size: "Tư vấn size (size)",
  stock: "Tồn kho (stock)",
  shipping: "Giao hàng (shipping)",
  return: "Đổi trả (return)",
  invoice: "Hóa đơn (invoice)",
  complaint: "Khiếu nại (complaint)",
  other: "Ý định khác (other)",
};

const INTENT_COLORS: Record<string, string> = {
  price: "#7132f5",
  size: "#06b6d4",
  stock: "#3b82f6",
  shipping: "#6366f1",
  return: "#f59e0b",
  invoice: "#149e61",
  complaint: "#ef4444",
  other: "#9497a9",
};

export default function DashboardTab({ stats, logs }: DashboardProps) {
  const [intentChartType, setIntentChartType] = useState<"column" | "bar" | "doughnut">("column");
  const [trendChartType, setTrendChartType] = useState<"area" | "line" | "column">("area");
  const [channelChartType, setChannelChartType] = useState<"progress" | "column" | "bar">("progress");

  // Calculate percentage rates
  const total = stats.totalProcessed || 1;
  const autoRate = Math.round((stats.autoReplied / total) * 100);
  const transferRate = Math.round((stats.transferredToSale / total) * 100);

  // Group stats by intent from logs
  const intentCounts = useMemo(() => {
    const counts: Record<string, number> = {
      price: 0,
      size: 0,
      stock: 0,
      shipping: 0,
      return: 0,
      invoice: 0,
      complaint: 0,
      other: 0,
    };
    logs.forEach((log) => {
      if (log.intent && typeof counts[log.intent] !== "undefined") {
        counts[log.intent]++;
      } else if (log.intent) {
        counts.other++;
      }
    });
    return counts;
  }, [logs]);

  const totalIntents = Object.values(intentCounts).reduce((a, b) => a + b, 0);

  // Intent Chart Renderers
  const renderIntentChart = () => {
    if (totalIntents === 0) {
      return <div className="text-center font-muted py-8">Chưa có dữ liệu phân tích ý định. Hãy chạy giả lập.</div>;
    }

    if (intentChartType === "column") {
      const maxVal = Math.max(...Object.values(intentCounts), 4);
      return (
        <div className="chart-column-container">
          {Object.keys(intentCounts).map((key) => {
            const val = intentCounts[key];
            const pct = (val / maxVal) * 100;
            return (
              <div key={key} className="chart-column-item">
                <div className="chart-column-bar-wrapper">
                  <div
                    className="chart-column-bar"
                    style={{
                      height: `${Math.max(8, pct)}%`,
                      background: key === "complaint" ? "var(--color-danger)" : `linear-gradient(to top, ${INTENT_COLORS[key]}cc, ${INTENT_COLORS[key]})`,
                    }}
                  >
                    {/* Số lượng trên đỉnh cột */}
                    <div className="chart-column-value" style={{ position: "absolute", top: "-22px", left: "50%", transform: "translateX(-50%)", fontWeight: 700, fontSize: "12px", color: "var(--text-main)", whiteSpace: "nowrap" }}>
                      {val}
                    </div>
                  </div>
                </div>
                {/* Tên đầy đủ xuống dòng */}
                <span className="chart-column-label" style={{ fontSize: "10px", textAlign: "center", lineHeight: 1.2, wordBreak: "break-word", maxWidth: "56px", display: "block" }}>
                  {INTENT_LABELS[key]}
                </span>
              </div>
            );
          })}
        </div>
      );
    }

    if (intentChartType === "bar") {
      const maxVal = Math.max(...Object.values(intentCounts), 4);
      return (
        <div className="chart-bar-container">
          {Object.keys(intentCounts).map((key) => {
            const val = intentCounts[key];
            const pct = (val / maxVal) * 80;
            const color = INTENT_COLORS[key];
            return (
              <div key={key} className="chart-bar-item">
                <span className="chart-bar-label" style={{ color: "var(--text-main)" }}>{INTENT_LABELS[key]}</span>
                <div className="chart-bar-track">
                  <div
                    className="chart-bar-fill"
                    style={{
                      width: `${Math.max(5, pct)}%`,
                      background: `linear-gradient(to right, ${color}bb, ${color})`,
                    }}
                  >
                    <span className="chart-bar-value-bubble">{val}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    if (intentChartType === "doughnut") {
      // Full pie (không có lỗ ở giữa), SVG 380x380
      const cx = 190, cy = 190, r = 175;
      const svgW = 380, svgH = 380;

      type Segment = { key: string; startAngle: number; endAngle: number; midAngle: number; pct: number; count: number };
      const segments: Segment[] = [];
      let accDeg = -90;

      Object.keys(intentCounts).forEach((key) => {
        const count = intentCounts[key];
        if (count === 0) return;
        const pct = count / totalIntents;
        const startAngle = accDeg;
        const endAngle = accDeg + pct * 360;
        const midAngle = (startAngle + endAngle) / 2;
        segments.push({ key, startAngle, endAngle, midAngle, pct, count });
        accDeg = endAngle;
      });

      const toRad = (deg: number) => (deg * Math.PI) / 180;

      // Full pie slice: M center → rim start → arc → center
      const piePath = (start: number, end: number) => {
        const s = toRad(start), e = toRad(end);
        const large = end - start > 180 ? 1 : 0;
        const x1 = cx + r * Math.cos(s), y1 = cy + r * Math.sin(s);
        const x2 = cx + r * Math.cos(e), y2 = cy + r * Math.sin(e);
        return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
      };

      return (
        <div style={{ display: "flex", gap: "28px", alignItems: "flex-start", flexWrap: "wrap" }}>
          {/* Full Pie SVG */}
          <div style={{ flexShrink: 0 }}>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} width={svgW} height={svgH}>
              {/* Slices */}
              {segments.map(({ key, startAngle, endAngle }) => (
                <path
                  key={key}
                  d={piePath(startAngle, endAngle)}
                  fill={INTENT_COLORS[key]}
                  stroke="var(--bg-secondary)"
                  strokeWidth="2"
                />
              ))}
              {/* % + số lượng — nền pill mờ phía sau để luôn dễ đọc */}
              {segments.map(({ key, midAngle, pct, count }) => {
                if (pct < 0.10) return null; // Slice < 10% quá nhỏ để hiển thị label
                const labelR = r * 0.65;
                const lx = cx + labelR * Math.cos(toRad(midAngle));
                const ly = cy + labelR * Math.sin(toRad(midAngle));
                const pctText = `${Math.round(pct * 100)}%`;
                const countText = `${count} tin`;
                // Pill background: chiều rộng ước tính theo độ dài text
                const pillW = Math.max(pctText.length, countText.length) * 7.5 + 16;
                const pillH = 36;
                return (
                  <g key={key + "_lbl"}>
                    {/* Nền pill tối mờ */}
                    <rect
                      x={lx - pillW / 2}
                      y={ly - pillH / 2}
                      width={pillW}
                      height={pillH}
                      rx="8"
                      ry="8"
                      fill="rgba(0,0,0,0.45)"
                    />
                    {/* % lớn, trắng, đậm */}
                    <text
                      x={lx} y={ly - 6}
                      fontSize="13" fontWeight="800" fill="#ffffff"
                      textAnchor="middle" dominantBaseline="middle"
                      style={{ letterSpacing: "0.3px" }}
                    >
                      {pctText}
                    </text>
                    {/* Số lượng nhỏ hơn, vàng nhạt */}
                    <text
                      x={lx} y={ly + 9}
                      fontSize="10" fontWeight="600" fill="rgba(255,255,200,0.92)"
                      textAnchor="middle" dominantBaseline="middle"
                    >
                      {countText}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Legend chia 2 cột — tổng ở header */}
          <div style={{ flex: 1, minWidth: "220px", paddingTop: "8px" }}>
            <div style={{
              fontSize: "12px", color: "var(--text-muted)", marginBottom: "12px",
              fontWeight: 600, borderBottom: "1px solid var(--card-border)", paddingBottom: "8px"
            }}>
              Tổng: <strong style={{ color: "var(--text-main)", fontSize: "16px" }}>{totalIntents}</strong> ý định
            </div>
            <div style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px 20px",
            }}>
              {Object.keys(intentCounts).map((key) => {
                const count = intentCounts[key];
                const percent = totalIntents > 0 ? Math.round((count / totalIntents) * 100) : 0;
                const color = INTENT_COLORS[key];
                return (
                  <div key={key} style={{
                    display: "flex", alignItems: "flex-start", gap: "8px",
                    opacity: count === 0 ? 0.3 : 1,
                  }}>
                    <div style={{
                      width: "14px", height: "14px", borderRadius: "4px",
                      background: color, flexShrink: 0, marginTop: "2px"
                    }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "12px", color: "var(--text-main)", lineHeight: 1.3 }}>
                        {INTENT_LABELS[key]}
                      </div>
                      <div style={{ fontSize: "11px", color: color, fontWeight: 700 }}>
                        {count} tin — {percent}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      );
    }
  };

  // Trend Chart Calculation & Renderer
  const trendChartData = useMemo(() => {
    // Dùng mảng tĩnh thay toLocaleDateString để tránh hydration mismatch
    // giữa Node.js (server) và browser (client) render locale khác nhau
    const WEEKDAY_SHORT = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const days: string[] = [];
    const counts: number[] = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const wd = WEEKDAY_SHORT[d.getDay()];
      const dayLabel = `${wd}, ngày ${d.getDate()}`;
      days.push(dayLabel);

      const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const endOfDay = startOfDay + 24 * 60 * 60 * 1000;

      const dayLogsCount = logs.filter((log) => {
        const t = new Date(log.timestamp).getTime();
        return t >= startOfDay && t < endOfDay;
      }).length;
      counts.push(dayLogsCount);
    }
    return { days, counts };
  }, [logs]);

  const renderTrendChart = () => {
    const { days, counts } = trendChartData;
    const width = 500;
    const height = 200;
    const padding = 30;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;
    const maxVal = Math.max(...counts, 4);

    // Generate path points
    const points = counts.map((count, idx) => {
      const x = padding + (idx / (counts.length - 1)) * chartWidth;
      const y = padding + chartHeight - (count / maxVal) * chartHeight;
      return { x, y };
    });

    // Grid lines
    const gridLines = [];
    for (let i = 0; i <= 3; i++) {
      const y = padding + (i / 3) * chartHeight;
      const val = Math.round(maxVal - (i / 3) * maxVal);
      gridLines.push(
        <React.Fragment key={i}>
          <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="var(--card-border)" strokeWidth="1" strokeDasharray="4,4" />
          <text x={padding - 5} y={y + 4} fontSize="10" fill="var(--text-muted)" textAnchor="end">{val}</text>
        </React.Fragment>
      );
    }

    if (trendChartType === "area" || trendChartType === "line") {
      const pathD = points.reduce((acc, p, idx) => {
        return acc + (idx === 0 ? `M ${p.x} ${p.y}` : ` L ${p.x} ${p.y}`);
      }, "");

      const areaD = pathD + ` L ${points[points.length - 1].x} ${padding + chartHeight} L ${points[0].x} ${padding + chartHeight} Z`;

      return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "100%", overflow: "visible" }}>
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-purple)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="var(--color-purple)" stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {gridLines}
          {trendChartType === "area" && <path d={areaD} fill="url(#areaGrad)" />}
          <path d={pathD} fill="none" stroke="var(--color-purple)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {points.map((p, idx) => (
            <g key={idx}>
              <circle cx={p.x} cy={p.y} r="4" fill="var(--color-purple)" stroke="var(--bg-secondary)" strokeWidth="2" />
              <text x={p.x} y={p.y - 8} fontSize="10" fontWeight="700" fill="var(--text-main)" textAnchor="middle">{counts[idx]}</text>
              <text x={p.x} y={height - 5} fontSize="10" fill="var(--text-muted)" textAnchor="middle">{days[idx]}</text>
            </g>
          ))}
        </svg>
      );
    }

    if (trendChartType === "column") {
      const colWidth = 24;
      return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "100%", overflow: "visible" }}>
          {gridLines}
          {points.map((p, idx) => {
            const colHeight = (counts[idx] / maxVal) * chartHeight;
            const colX = p.x - colWidth / 2;
            const colY = padding + chartHeight - colHeight;
            return (
              <g key={idx}>
                <rect x={colX} y={colY} width={colWidth} height={colHeight} fill="var(--color-purple)" rx="4" ry="4" style={{ transition: "all 0.3s ease", cursor: "pointer" }} />
                <text x={p.x} y={colY - 6} fontSize="10" fontWeight="700" fill="var(--text-main)" textAnchor="middle">{counts[idx]}</text>
                <text x={p.x} y={height - 5} fontSize="10" fill="var(--text-muted)" textAnchor="middle">{days[idx]}</text>
              </g>
            );
          })}
        </svg>
      );
    }
  };

  // Channel Performance Calculation & Renderer
  const channelPerformanceData = useMemo(() => {
    const channels = ["shopee", "tiktok", "zalo", "facebook"];
    const channelStats: Record<string, { auto: number; sale: number }> = {
      shopee: { auto: 0, sale: 0 },
      tiktok: { auto: 0, sale: 0 },
      zalo: { auto: 0, sale: 0 },
      facebook: { auto: 0, sale: 0 },
    };

    logs.forEach((log) => {
      const c = log.channel;
      if (channelStats[c]) {
        if (log.action === "auto_reply") {
          channelStats[c].auto++;
        } else {
          channelStats[c].sale++;
        }
      }
    });

    return channelStats;
  }, [logs]);

  const renderChannelPerformance = () => {
    const channels = ["shopee", "tiktok", "zalo", "facebook"];
    const channelLabels: Record<string, string> = { shopee: "Shopee", tiktok: "TikTok Shop", zalo: "Zalo OA", facebook: "Facebook" };
    const channelIcons: Record<string, string> = { shopee: "shopping-bag-3", tiktok: "video", zalo: "chat-3", facebook: "facebook-circle" };
    const channelStats = channelPerformanceData;

    if (channelChartType === "progress") {
      return (
        <div className="channel-perf-list" style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%", padding: "10px 0" }}>
          {channels.map((c) => {
            const autoCount = channelStats[c].auto;
            const saleCount = channelStats[c].sale;
            const totalC = autoCount + saleCount;
            const autoPct = totalC > 0 ? (autoCount / totalC) * 100 : 0;
            const salePct = totalC > 0 ? (saleCount / totalC) * 100 : 0;

            return (
              <div key={c} className="channel-perf-item" style={{ display: "flex", flexDirection: "column", gap: "6px", width: "100%" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 600 }}>
                  <span>
                    <i className={`ri-${channelIcons[c]}-line`} style={{ color: "var(--color-purple)", fontSize: "14px", marginRight: "4px" }}></i> {channelLabels[c]}
                  </span>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    Tự động: <strong style={{ color: "var(--color-success)" }}>{autoCount}</strong> | Chuyển tiếp: <strong style={{ color: "var(--color-warning)" }}>{saleCount}</strong>
                  </span>
                </div>
                <div className="progress-bar-wrapper" style={{ height: "10px", display: "flex", background: "var(--bg-tertiary)", borderRadius: "5px", overflow: "hidden", width: "100%" }}>
                  {totalC > 0 ? (
                    <>
                      <div style={{ width: `${autoPct}%`, background: "linear-gradient(to right, #4ade80, #22c55e)", height: "100%" }} title={`Tự động: ${autoCount} (${Math.round(autoPct)}%)`}></div>
                      <div style={{ width: `${salePct}%`, background: "linear-gradient(to right, #fb923c, #f97316)", height: "100%" }} title={`Chuyển tiếp: ${saleCount} (${Math.round(salePct)}%)`}></div>
                    </>
                  ) : (
                    <div style={{ width: "100%", background: "var(--bg-tertiary)", height: "100%" }}></div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      );
    }

    // Render SVGs for columns/bars
    const width = 500;
    const height = 200;
    const padding = 30;
    const maxVal = Math.max(...channels.map((c) => Math.max(channelStats[c].auto, channelStats[c].sale)), 4);

    const svgDefs = (
      <defs>
        <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
        <linearGradient id="orangeGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#f97316" />
        </linearGradient>
      </defs>
    );

    const legend = (
      <g transform={`translate(${width - 180}, 5)`}>
        <rect x="0" y="0" width="10" height="10" fill="url(#greenGrad)" rx="2" />
        <text x="14" y="9" fontSize="9" fill="var(--text-muted)">Tự động</text>
        <rect x="70" y="0" width="10" height="10" fill="url(#orangeGrad)" rx="2" />
        <text x="84" y="9" fontSize="9" fill="var(--text-muted)">Chuyển tiếp</text>
      </g>
    );

    if (channelChartType === "column") {
      const chartWidth = width - 2 * padding;
      const chartHeight = height - 2 * padding;
      const groupWidth = chartWidth / 4;
      const colWidth = 14;

      const gridLines = [];
      for (let i = 0; i <= 3; i++) {
        const y = padding + (i / 3) * chartHeight;
        const val = Math.round(maxVal - (i / 3) * maxVal);
        gridLines.push(
          <React.Fragment key={i}>
            <line x1={padding} y1={y} x2={width - padding} y2={y} stroke="var(--card-border)" strokeWidth="1" strokeDasharray="4,4" />
            <text x={padding - 5} y={y + 4} fontSize="10" fill="var(--text-muted)" textAnchor="end">{val}</text>
          </React.Fragment>
        );
      }

      return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "100%", overflow: "visible" }}>
          {svgDefs}
          {gridLines}
          {channels.map((c, idx) => {
            const autoCount = channelStats[c].auto;
            const saleCount = channelStats[c].sale;
            const hAuto = (autoCount / maxVal) * chartHeight;
            const hSale = (saleCount / maxVal) * chartHeight;

            const groupX = padding + idx * groupWidth;
            const xAuto = groupX + (groupWidth - 2 * colWidth - 6) / 2;
            const xSale = xAuto + colWidth + 6;

            const yAuto = padding + chartHeight - hAuto;
            const ySale = padding + chartHeight - hSale;

            return (
              <g key={c}>
                <rect x={xAuto} y={yAuto} width={colWidth} height={hAuto} fill="url(#greenGrad)" rx="3" style={{ cursor: "pointer" }} />
                {autoCount > 0 && <text x={xAuto + colWidth / 2} y={yAuto - 4} fontSize="9" fontWeight="700" fill="var(--color-success)" textAnchor="middle">{autoCount}</text>}
                <rect x={xSale} y={ySale} width={colWidth} height={hSale} fill="url(#orangeGrad)" rx="3" style={{ cursor: "pointer" }} />
                {saleCount > 0 && <text x={xSale + colWidth / 2} y={ySale - 4} fontSize="9" fontWeight="700" fill="var(--color-warning)" textAnchor="middle">{saleCount}</text>}
                <text x={groupX + groupWidth / 2} y={height - 5} fontSize="10" fontWeight="600" fill="var(--text-main)" textAnchor="middle">{channelLabels[c]}</text>
              </g>
            );
          })}
          {legend}
        </svg>
      );
    }

    if (channelChartType === "bar") {
      const leftPadding = 80;
      const rightPadding = 30;
      const chartWidth = width - leftPadding - rightPadding;
      const chartHeight = height - 2 * padding;
      const rowHeight = chartHeight / 4;
      const colHeight = 10;

      const gridLines = [];
      for (let i = 0; i <= 3; i++) {
        const x = leftPadding + (i / 3) * chartWidth;
        const val = Math.round((i / 3) * maxVal);
        gridLines.push(
          <React.Fragment key={i}>
            <line x1={x} y1={padding} x2={x} y2={height - padding} stroke="var(--card-border)" strokeWidth="1" strokeDasharray="4,4" />
            <text x={x} y={height - padding + 14} fontSize="10" fill="var(--text-muted)" textAnchor="middle">{val}</text>
          </React.Fragment>
        );
      }

      return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: "100%", overflow: "visible" }}>
          {svgDefs}
          {gridLines}
          {channels.map((c, idx) => {
            const autoCount = channelStats[c].auto;
            const saleCount = channelStats[c].sale;
            const wAuto = (autoCount / maxVal) * chartWidth;
            const wSale = (saleCount / maxVal) * chartWidth;

            const rowY = padding + idx * rowHeight;
            const yAuto = rowY + (rowHeight - 2 * colHeight - 4) / 2;
            const ySale = yAuto + colHeight + 4;

            return (
              <g key={c}>
                <rect x={leftPadding} y={yAuto} width={wAuto} height={colHeight} fill="url(#greenGrad)" rx="2" style={{ cursor: "pointer" }} />
                {autoCount > 0 && <text x={leftPadding + wAuto + 5} y={yAuto + 9} fontSize="9" fontWeight="700" fill="var(--color-success)">{autoCount}</text>}
                <rect x={leftPadding} y={ySale} width={wSale} height={colHeight} fill="url(#orangeGrad)" rx="2" style={{ cursor: "pointer" }} />
                {saleCount > 0 && <text x={leftPadding + wSale + 5} y={ySale + 9} fontSize="9" fontWeight="700" fill="var(--color-warning)">{saleCount}</text>}
                <text x={leftPadding - 8} y={rowY + rowHeight / 2 + 4} fontSize="10" fontWeight="600" fill="var(--text-main)" textAnchor="end">{channelLabels[c]}</text>
              </g>
            );
          })}
          {legend}
        </svg>
      );
    }
  };

  return (
    <>
      {/* Quick Stat Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <i className="ri-message-3-line"></i>
          </div>
          <div className="stat-data">
            <span className="stat-value">{stats.totalProcessed}</span>
            <span className="stat-label">Tổng tin nhắn nhận</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <i className="ri-checkbox-circle-line"></i>
          </div>
          <div className="stat-data">
            <span className="stat-value">{stats.autoReplied}</span>
            <span className="stat-label">Tự động trả lời thành công</span>
          </div>
          <div className="stat-rate">{autoRate}%</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <i className="ri-user-shared-line"></i>
          </div>
          <div className="stat-data">
            <span className="stat-value">{stats.transferredToSale}</span>
            <span className="stat-label">Chuyển tiếp cho Sale</span>
          </div>
          <div className="stat-rate">{transferRate}%</div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">
            <i className="ri-error-warning-line"></i>
          </div>
          <div className="stat-data">
            <span className="stat-value">{stats.errors}</span>
            <span className="stat-label">Lỗi hệ thống</span>
          </div>
        </div>
      </div>

      <div className="content-row">
        {/* Channel Distribution */}
        <div className="card flex-1">
          <div className="card-header">
            <h3>Phân bổ theo kênh</h3>
          </div>
          <div className="card-body">
            <div className="channel-list">
              {["shopee", "tiktok", "zalo", "facebook"].map((c) => {
                const names: Record<string, string> = { shopee: "Shopee", tiktok: "TikTok Shop", zalo: "Zalo OA", facebook: "Facebook Messenger" };
                const icons: Record<string, string> = { shopee: "shopping-bag-3", tiktok: "video", zalo: "chat-3", facebook: "facebook-circle" };
                const barColors: Record<string, string> = { shopee: "purple", tiktok: "cyan", zalo: "blue", facebook: "indigo" };
                const count = stats.channels[c as keyof typeof stats.channels] || 0;
                const pct = stats.totalProcessed > 0 ? (count / stats.totalProcessed) * 100 : 0;

                return (
                  <div key={c} className="channel-progress">
                    <div className="channel-header-row">
                      <span className="channel-name">
                        <i className={`ri-${icons[c]}-line`}></i> {names[c]}
                      </span>
                      <span className="channel-val">{count} tin</span>
                    </div>
                    <div className="progress-bar-wrapper">
                      <div className={`progress-bar ${barColors[c]}`} style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Operational Tips */}
        <div className="card flex-1">
          <div className="card-header">
            <h3>Hướng dẫn vận hành</h3>
          </div>
          <div className="card-body operational-tips">
            <div className="tip-item">
              <div className="tip-num">1</div>
              <div className="tip-content">
                <h4>Cấu hình mẫu câu trả lời</h4>
                <p>Truy cập tab <strong>Mẫu trả lời (Sheet)</strong> để thêm mới hoặc sửa đổi kịch bản. Bạn có thể sử dụng các biến như <code>{`{customer_name}`}</code>, <code>{`{product_name}`}</code>, <code>{`{price}`}</code>...</p>
              </div>
            </div>
            <div className="tip-item">
              <div className="tip-num">2</div>
              <div className="tip-content">
                <h4>Kiểm thử kịch bản tự động</h4>
                <p>Vào tab <strong>Giả lập pancake</strong> để thử nghiệm gửi tin nhắn. Công cụ sẽ phân tích từng bước logic để hiển thị nguyên nhân vì sao bot gửi tin hoặc chuyển tiếp cho Sale.</p>
              </div>
            </div>
            <div className="tip-item">
              <div className="tip-num">3</div>
              <div className="tip-content">
                <h4>Nhận cảnh báo qua Zalo</h4>
                <p>Khi có khiếu nại (intent complaint), tin nhắn chứa hình ảnh/video, hoặc bot không tìm thấy kịch bản thích hợp, hệ thống sẽ kích hoạt chuyển tiếp Sale và gửi thông báo Zalo OA.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Intent Chart */}
      <div className="card mt-4">
        <div className="card-header space-between">
          <div>
            <h3>Biểu đồ thống kê ý định khách hàng</h3>
            <span className="subtext">Phân tích tần suất các loại câu hỏi thường gặp</span>
          </div>
          <div className="header-actions">
            <select
              id="overview-chart-type"
              className="chart-type-select"
              style={{ width: "250px" }}
              value={intentChartType}
              onChange={(e) => setIntentChartType(e.target.value as any)}
            >
              <option value="column">Biểu đồ cột đứng (Column)</option>
              <option value="bar">Biểu đồ thanh ngang (Bar)</option>
              <option value="doughnut">Biểu đồ bánh vòng (Doughnut)</option>
            </select>
          </div>
        </div>
        <div className="card-body">
          <div className="chart-wrapper" id="analytics-chart-container">
            {renderIntentChart()}
          </div>
        </div>
      </div>

      {/* Row containing Trend and Performance charts */}
      <div className="content-row mt-4">
        <div className="card flex-1">
          <div className="card-header space-between">
            <div>
              <h3>Xu hướng xử lý tin nhắn (7 ngày gần nhất)</h3>
            </div>
            <div className="header-actions">
              <select
                id="trend-chart-type"
                className="chart-type-select"
                value={trendChartType}
                onChange={(e) => setTrendChartType(e.target.value as any)}
              >
                <option value="area">Biểu đồ vùng (Area)</option>
                <option value="line">Biểu đồ đường (Line)</option>
                <option value="column">Biểu đồ cột (Column)</option>
              </select>
            </div>
          </div>
          <div className="card-body">
            <div className="chart-wrapper" id="trend-chart-container" style={{ minHeight: "200px" }}>
              {renderTrendChart()}
            </div>
          </div>
        </div>

        <div className="card flex-1">
          <div className="card-header space-between">
            <div>
              <h3>Hiệu suất tự động phản hồi theo Kênh</h3>
            </div>
            <div className="header-actions">
              <select
                id="channel-chart-type"
                className="chart-type-select"
                value={channelChartType}
                onChange={(e) => setChannelChartType(e.target.value as any)}
              >
                <option value="progress">Thanh phân chia (Progress)</option>
                <option value="column">Cột nhóm (Column)</option>
                <option value="bar">Thanh ngang (Bar)</option>
              </select>
            </div>
          </div>
          <div className="card-body">
            <div className="chart-wrapper" id="channel-performance-chart-container" style={{ minHeight: "200px", display: "flex", alignItems: "center", width: "100%" }}>
              {renderChannelPerformance()}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
