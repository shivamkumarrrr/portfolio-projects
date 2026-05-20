"use client";
"use client";
import { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from "recharts";

// ─── DATA GENERATORS ───
const generatePortfolioData = () => {
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let val = 42000;
  return months.map((m) => {
    val += Math.random() * 6000 - 1800;
    val = Math.max(val, 30000);
    return { month: m, value: Math.round(val), projected: Math.round(val * (1 + Math.random() * 0.08)) };
  });
};

const spendingData = [
  { name: "Housing", amount: 1840, color: "#00E5A0" },
  { name: "Food", amount: 620, color: "#00B8D4" },
  { name: "Transport", amount: 380, color: "#7B61FF" },
  { name: "Shopping", amount: 540, color: "#FF6B8A" },
  { name: "Subscriptions", amount: 210, color: "#FFB547" },
  { name: "Savings", amount: 1200, color: "#36F1CD" },
];

const allocationData = [
  { name: "Stocks", value: 45, color: "#00E5A0" },
  { name: "Crypto", value: 18, color: "#7B61FF" },
  { name: "Bonds", value: 22, color: "#00B8D4" },
  { name: "Cash", value: 15, color: "#FFB547" },
];

const initialTransactions = [
  { id: 1, name: "Apple Inc.", ticker: "AAPL", type: "buy", amount: "+12.4", value: "$2,148.60", time: "2m ago", icon: "📈" },
  { id: 2, name: "Ethereum", ticker: "ETH", type: "sell", amount: "-0.85", value: "$1,920.00", time: "8m ago", icon: "⟠" },
  { id: 3, name: "Tesla Inc.", ticker: "TSLA", type: "buy", amount: "+5.0", value: "$875.50", time: "14m ago", icon: "📈" },
  { id: 4, name: "Bitcoin", ticker: "BTC", type: "buy", amount: "+0.04", value: "$2,680.00", time: "22m ago", icon: "₿" },
  { id: 5, name: "S&P 500 ETF", ticker: "SPY", type: "buy", amount: "+8.0", value: "$3,960.00", time: "31m ago", icon: "📊" },
];

const newTransactionPool = [
  { name: "NVIDIA Corp.", ticker: "NVDA", type: "buy", amount: "+3.2", value: "$3,480.00", icon: "📈" },
  { name: "Solana", ticker: "SOL", type: "sell", amount: "-14.0", value: "$1,260.00", icon: "◎" },
  { name: "Amazon Inc.", ticker: "AMZN", type: "buy", amount: "+6.0", value: "$1,122.00", icon: "📈" },
  { name: "Cardano", ticker: "ADA", type: "buy", amount: "+2400", value: "$960.00", icon: "◆" },
  { name: "Microsoft", ticker: "MSFT", type: "buy", amount: "+4.5", value: "$1,890.00", icon: "📈" },
  { name: "Polygon", ticker: "MATIC", type: "sell", amount: "-800", value: "$480.00", icon: "⬡" },
];

// ─── ANIMATED NUMBER ───
const AnimatedNumber = ({ target, prefix = "", suffix = "", duration = 1200, decimals = 0 }) => {
  const [current, setCurrent] = useState(0);
  const startTime = useRef(null);
  const rafId = useRef(null);

  useEffect(() => {
    startTime.current = performance.now();
    const animate = (now) => {
      const elapsed = now - startTime.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrent(eased * target);
      if (progress < 1) rafId.current = requestAnimationFrame(animate);
    };
    rafId.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId.current);
  }, [target, duration]);

  return <span>{prefix}{current.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}{suffix}</span>;
};

// ─── CUSTOM TOOLTIP ───
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: "rgba(10,12,20,0.95)", border: "1px solid rgba(0,229,160,0.2)",
      borderRadius: 12, padding: "12px 16px", backdropFilter: "blur(12px)",
      boxShadow: "0 8px 32px rgba(0,0,0,0.4)"
    }}>
      <p style={{ color: "#7A7D85", fontSize: 11, marginBottom: 4, letterSpacing: "0.06em" }}>{label}</p>
      <p style={{ color: "#00E5A0", fontSize: 18, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
        €{payload[0].value.toLocaleString()}
      </p>
      {payload[1] && (
        <p style={{ color: "#7B61FF", fontSize: 12, marginTop: 2, fontFamily: "'JetBrains Mono', monospace" }}>
          Projected: €{payload[1].value.toLocaleString()}
        </p>
      )}
    </div>
  );
};

// ─── SPARKLINE ───
const Sparkline = ({ data, color, width = 80, height = 28 }) => {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) =>
    `${(i / (data.length - 1)) * width},${height - ((v - min) / range) * height}`
  ).join(" ");
  return (
    <svg width={width} height={height} style={{ overflow: "visible" }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

// ─── MAIN DASHBOARD ───
export default function FinTechDashboard() {
  const [portfolioData] = useState(generatePortfolioData);
  const [activeNav, setActiveNav] = useState("dashboard");
  const [transactions, setTransactions] = useState(initialTransactions);
  const [liveBalance, setLiveBalance] = useState(67842.5);
  const [tickerIdx, setTickerIdx] = useState(0);
  const [chartPeriod, setChartPeriod] = useState("1Y");
  const [mounted, setMounted] = useState(false);
  const [hoveredSpend, setHoveredSpend] = useState(null);

  // Live balance fluctuation
  useEffect(() => {
    const iv = setInterval(() => {
      setLiveBalance((b) => b + (Math.random() - 0.48) * 120);
    }, 3000);
    return () => clearInterval(iv);
  }, []);

  // Live transaction feed
  useEffect(() => {
    const iv = setInterval(() => {
      setTickerIdx((i) => {
        const next = i % newTransactionPool.length;
        const tx = { ...newTransactionPool[next], id: Date.now(), time: "Just now" };
        setTransactions((prev) => [tx, ...prev.slice(0, 4)]);
        return i + 1;
      });
    }, 6000);
    return () => clearInterval(iv);
  }, []);

  // Mount animation
  useEffect(() => {
    setTimeout(() => setMounted(true), 100);
  }, []);

  const navItems = [
    { id: "dashboard", icon: "⬡", label: "Dashboard" },
    { id: "portfolio", icon: "◈", label: "Portfolio" },
    { id: "trading", icon: "⇄", label: "Trading" },
    { id: "cards", icon: "▭", label: "Cards" },
    { id: "analytics", icon: "◉", label: "Analytics" },
    { id: "settings", icon: "⚙", label: "Settings" },
  ];

  const kpis = [
    { label: "Total Portfolio", value: liveBalance, prefix: "€", delta: "+12.4%", up: true, spark: [40, 42, 38, 45, 50, 48, 55, 60, 58, 65, 67, 68] },
    { label: "Monthly Return", value: 3842.2, prefix: "€", delta: "+5.7%", up: true, spark: [20, 25, 22, 28, 30, 35, 32, 38, 36, 40, 42, 38] },
    { label: "Active Positions", value: 24, prefix: "", delta: "+3 this week", up: true, spark: [15, 16, 18, 17, 19, 20, 21, 20, 22, 23, 24, 24] },
    { label: "Risk Score", value: 6.8, prefix: "", suffix: "/10", delta: "Moderate", up: null, spark: [5, 5.5, 6, 5.8, 6.2, 6.5, 6.3, 6.8, 6.5, 7, 6.8, 6.8] },
  ];

  const maxSpend = Math.max(...spendingData.map((d) => d.amount));

  const stagger = (i) => ({
    opacity: mounted ? 1 : 0,
    transform: mounted ? "translateY(0)" : "translateY(20px)",
    transition: `all 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${i * 0.07}s`,
  });

  return (
    <div style={{
      display: "flex", minHeight: "100vh", background: "#08090E",
      fontFamily: "'Outfit', sans-serif", color: "#E8E9ED",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 4px; }
        @keyframes pulse-glow { 0%,100% { box-shadow: 0 0 0 0 rgba(0,229,160,0.15); } 50% { box-shadow: 0 0 20px 4px rgba(0,229,160,0.08); } }
        @keyframes live-dot { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes slide-in { from { opacity: 0; transform: translateX(-16px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes gradient-shift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
      `}</style>

      {/* ─── SIDEBAR ─── */}
      <nav style={{
        width: 220, background: "#0B0D14", borderRight: "1px solid rgba(255,255,255,0.05)",
        padding: "24px 14px", display: "flex", flexDirection: "column", flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 10px", marginBottom: 40 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #00E5A0, #00B8D4)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 18, fontWeight: 700, color: "#08090E",
          }}>N</div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, letterSpacing: "-0.02em" }}>NordVault</div>
            <div style={{ fontSize: 10, color: "#4A4D56", letterSpacing: "0.08em", textTransform: "uppercase" }}>Private Banking</div>
          </div>
        </div>

        <div style={{ fontSize: 10, color: "#3A3D46", letterSpacing: "0.12em", textTransform: "uppercase", padding: "0 12px", marginBottom: 10 }}>
          Menu
        </div>
        {navItems.map((item) => (
          <button key={item.id} onClick={() => setActiveNav(item.id)} style={{
            display: "flex", alignItems: "center", gap: 10, padding: "11px 12px",
            borderRadius: 10, border: "none", cursor: "pointer", marginBottom: 2,
            background: activeNav === item.id ? "rgba(0,229,160,0.08)" : "transparent",
            color: activeNav === item.id ? "#00E5A0" : "#5A5D66",
            fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: activeNav === item.id ? 500 : 400,
            transition: "all 0.2s", width: "100%", textAlign: "left",
          }}>
            <span style={{ fontSize: 16, width: 20, textAlign: "center" }}>{item.icon}</span>
            {item.label}
            {item.id === "trading" && (
              <span style={{
                marginLeft: "auto", background: "#00E5A0", color: "#08090E",
                fontSize: 9, fontWeight: 700, borderRadius: 6, padding: "2px 6px",
              }}>LIVE</span>
            )}
          </button>
        ))}

        <div style={{ marginTop: "auto", background: "rgba(0,229,160,0.04)", border: "1px solid rgba(0,229,160,0.1)", borderRadius: 14, padding: 16 }}>
          <div style={{ fontSize: 11, color: "#5A5D66", marginBottom: 6 }}>Vault Status</div>
          <div style={{ fontSize: 20, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace", color: "#00E5A0" }}>SECURE</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#00E5A0", animation: "live-dot 2s infinite" }} />
            <span style={{ fontSize: 10, color: "#4A4D56" }}>256-bit encrypted</span>
          </div>
        </div>
      </nav>

      {/* ─── MAIN ─── */}
      <main style={{ flex: 1, padding: "24px 28px", overflowY: "auto", overflowX: "hidden" }}>

        {/* HEADER */}
        <div style={{ ...stagger(0), display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
          <div>
            <p style={{ fontSize: 12, color: "#4A4D56", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 4 }}>
              Tuesday, May 20, 2026
            </p>
            <h1 style={{ fontSize: 26, fontWeight: 600, letterSpacing: "-0.025em" }}>
              Good evening, <span style={{ color: "#00E5A0" }}>Shivam</span>
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "rgba(0,229,160,0.06)", border: "1px solid rgba(0,229,160,0.15)",
              borderRadius: 20, padding: "6px 14px",
            }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#00E5A0", animation: "live-dot 1.5s infinite" }} />
              <span style={{ fontSize: 11, color: "#00E5A0", fontWeight: 500 }}>Markets Open</span>
            </div>
            <div style={{
              width: 38, height: 38, borderRadius: 12,
              background: "linear-gradient(135deg, #7B61FF, #00B8D4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 14, fontWeight: 600, cursor: "pointer",
            }}>SV</div>
          </div>
        </div>

        {/* KPI ROW */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
          {kpis.map((kpi, i) => (
            <div key={i} style={{
              ...stagger(i + 1),
              background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 16, padding: "18px 20px",
              animation: i === 0 ? "pulse-glow 4s infinite" : "none",
              transition: "border-color 0.2s, transform 0.2s",
              cursor: "pointer",
            }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(0,229,160,0.2)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.transform = "translateY(0)"; }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 10 }}>
                <span style={{ fontSize: 11, color: "#5A5D66", letterSpacing: "0.06em" }}>{kpi.label}</span>
                <Sparkline data={kpi.spark} color={kpi.up ? "#00E5A0" : "#FFB547"} />
              </div>
              <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em", marginBottom: 6 }}>
                <AnimatedNumber target={kpi.value} prefix={kpi.prefix} suffix={kpi.suffix || ""} decimals={kpi.value % 1 !== 0 ? 2 : 0} />
              </div>
              <span style={{
                fontSize: 11, fontWeight: 500,
                color: kpi.up === null ? "#FFB547" : kpi.up ? "#00E5A0" : "#FF6B8A",
              }}>{kpi.delta}</span>
            </div>
          ))}
        </div>

        {/* MAIN CHART + SIDEBAR */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 14, marginBottom: 14 }}>

          {/* PORTFOLIO CHART */}
          <div style={{
            ...stagger(5),
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16, padding: 20,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>Portfolio Performance</h3>
                <span style={{ fontSize: 11, color: "#4A4D56" }}>Actual vs. projected returns</span>
              </div>
              <div style={{ display: "flex", gap: 4 }}>
                {["1M", "3M", "6M", "1Y"].map((p) => (
                  <button key={p} onClick={() => setChartPeriod(p)} style={{
                    background: chartPeriod === p ? "rgba(0,229,160,0.12)" : "transparent",
                    border: `1px solid ${chartPeriod === p ? "rgba(0,229,160,0.25)" : "rgba(255,255,255,0.06)"}`,
                    borderRadius: 8, padding: "5px 12px", fontSize: 11, cursor: "pointer",
                    color: chartPeriod === p ? "#00E5A0" : "#5A5D66",
                    fontFamily: "'JetBrains Mono', monospace", fontWeight: 500,
                    transition: "all 0.2s",
                  }}>{p}</button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={portfolioData}>
                <defs>
                  <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E5A0" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#00E5A0" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7B61FF" stopOpacity={0.1} />
                    <stop offset="100%" stopColor="#7B61FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#3A3D46" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#3A3D46" }} axisLine={false} tickLine={false} tickFormatter={(v) => `€${(v/1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="value" stroke="#00E5A0" strokeWidth={2} fill="url(#grad1)" animationDuration={1500} />
                <Area type="monotone" dataKey="projected" stroke="#7B61FF" strokeWidth={1.5} strokeDasharray="4 4" fill="url(#grad2)" animationDuration={2000} />
              </AreaChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", gap: 20, marginTop: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#5A5D66" }}>
                <div style={{ width: 12, height: 2, background: "#00E5A0", borderRadius: 1 }} />Actual
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#5A5D66" }}>
                <div style={{ width: 12, height: 2, background: "#7B61FF", borderRadius: 1, borderTop: "1px dashed #7B61FF" }} />Projected
              </div>
            </div>
          </div>

          {/* LIVE TRANSACTIONS */}
          <div style={{
            ...stagger(6),
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16, padding: 20, display: "flex", flexDirection: "column",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 500 }}>Live Activity</h3>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#00E5A0", animation: "live-dot 1.2s infinite" }} />
                <span style={{ fontSize: 10, color: "#4A4D56", fontFamily: "'JetBrains Mono', monospace" }}>REAL-TIME</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
              {transactions.map((tx, i) => (
                <div key={tx.id} style={{
                  display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                  borderRadius: 10, background: i === 0 ? "rgba(0,229,160,0.04)" : "transparent",
                  border: i === 0 ? "1px solid rgba(0,229,160,0.08)" : "1px solid transparent",
                  animation: i === 0 ? "slide-in 0.4s ease" : "none",
                  transition: "background 0.2s",
                }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 9,
                    background: tx.type === "buy" ? "rgba(0,229,160,0.1)" : "rgba(255,107,138,0.1)",
                    display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15,
                  }}>{tx.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{tx.name}</div>
                    <div style={{ fontSize: 10, color: "#4A4D56", fontFamily: "'JetBrains Mono', monospace" }}>{tx.ticker} · {tx.time}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 500, fontFamily: "'JetBrains Mono', monospace" }}>{tx.value}</div>
                    <div style={{
                      fontSize: 10, fontFamily: "'JetBrains Mono', monospace",
                      color: tx.type === "buy" ? "#00E5A0" : "#FF6B8A",
                    }}>{tx.amount}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* BOTTOM ROW */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 320px", gap: 14 }}>

          {/* SPENDING BREAKDOWN */}
          <div style={{
            ...stagger(7),
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16, padding: 20,
          }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>Monthly Spending</h3>
            <span style={{ fontSize: 11, color: "#4A4D56", display: "block", marginBottom: 18 }}>May 2026 breakdown</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {spendingData.map((item, i) => (
                <div key={i}
                  onMouseEnter={() => setHoveredSpend(i)}
                  onMouseLeave={() => setHoveredSpend(null)}
                  style={{ cursor: "pointer", transition: "transform 0.15s", transform: hoveredSpend === i ? "translateX(4px)" : "none" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 12, color: hoveredSpend === i ? "#E8E9ED" : "#7A7D85", transition: "color 0.2s" }}>{item.name}</span>
                    <span style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace", color: "#E8E9ED", fontWeight: 500 }}>€{item.amount}</span>
                  </div>
                  <div style={{ height: 4, background: "rgba(255,255,255,0.04)", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{
                      height: "100%", borderRadius: 2, background: item.color,
                      width: mounted ? `${(item.amount / maxSpend) * 100}%` : "0%",
                      transition: `width 1s cubic-bezier(0.16, 1, 0.3, 1) ${i * 0.1}s`,
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ALLOCATION PIE */}
          <div style={{
            ...stagger(8),
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16, padding: 20,
          }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 4 }}>Asset Allocation</h3>
            <span style={{ fontSize: 11, color: "#4A4D56", display: "block", marginBottom: 12 }}>Portfolio distribution</span>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={allocationData} dataKey="value" cx="50%" cy="50%" innerRadius={48} outerRadius={72}
                    paddingAngle={3} strokeWidth={0} animationBegin={400} animationDuration={1200}>
                    {allocationData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 }}>
              {allocationData.map((item, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "8px 10px",
                  background: "rgba(255,255,255,0.02)", borderRadius: 8,
                }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: item.color, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 11, color: "#7A7D85" }}>{item.name}</div>
                    <div style={{ fontSize: 14, fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>{item.value}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* CARD PREVIEW */}
          <div style={{
            ...stagger(9),
            background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 16, padding: 20, display: "flex", flexDirection: "column",
          }}>
            <h3 style={{ fontSize: 15, fontWeight: 500, marginBottom: 16 }}>Your Card</h3>
            <div style={{
              background: "linear-gradient(135deg, #0D2137 0%, #0A1628 50%, #121D2E 100%)",
              borderRadius: 16, padding: "22px 20px", flex: 1,
              border: "1px solid rgba(0,229,160,0.1)",
              display: "flex", flexDirection: "column", justifyContent: "space-between",
              position: "relative", overflow: "hidden",
            }}>
              <div style={{
                position: "absolute", top: -30, right: -30, width: 120, height: 120,
                borderRadius: "50%", background: "rgba(0,229,160,0.05)",
              }} />
              <div style={{
                position: "absolute", bottom: -40, left: 20, width: 80, height: 80,
                borderRadius: "50%", background: "rgba(123,97,255,0.05)",
              }} />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: "0.04em" }}>NordVault</div>
                <div style={{ fontSize: 10, color: "#4A4D56", fontFamily: "'JetBrains Mono', monospace" }}>PLATINUM</div>
              </div>
              <div style={{ margin: "20px 0" }}>
                <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 17, letterSpacing: "0.15em", color: "rgba(255,255,255,0.7)" }}>
                  •••• •••• •••• 4291
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 9, color: "#4A4D56", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 2 }}>Cardholder</div>
                  <div style={{ fontSize: 12, fontWeight: 500 }}>SHIVAM V.</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 9, color: "#4A4D56", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 2 }}>Expires</div>
                  <div style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>08/27</div>
                </div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}>
              {["Freeze", "Details", "Limits"].map((label) => (
                <button key={label} style={{
                  background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)",
                  borderRadius: 8, padding: "8px 16px", fontSize: 11, color: "#7A7D85",
                  cursor: "pointer", fontFamily: "'Outfit', sans-serif", transition: "all 0.2s",
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "rgba(0,229,160,0.2)"; e.currentTarget.style.color = "#E8E9ED"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)"; e.currentTarget.style.color = "#7A7D85"; }}
                >{label}</button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
