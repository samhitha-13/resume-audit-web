
import { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  Target,
  MessageCircle,
  History,
  Settings,
  Bell,
  Search,
  Upload,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Menu,
  X,
  FileCheck2,
  TrendingUp,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import ResumeUpload from "./pages/ResumeUpload";
import "./App.css";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Resume Analysis", icon: FileText },
  { label: "Skill Gap", icon: Target },
  { label: "AI Career Assistant", icon: MessageCircle },
  { label: "Analysis History", icon: History },
];

const activityData = [
  { day: "Mon", score: 58 },
  { day: "Tue", score: 65 },
  { day: "Wed", score: 62 },
  { day: "Thu", score: 73 },
  { day: "Fri", score: 69 },
  { day: "Sat", score: 82 },
  { day: "Sun", score: 88 },
];

const recentAnalyses = [
  {
    name: "Software Developer Resume",
    date: "Today, 10:42 AM",
    score: 86,
    status: "Strong match",
  },
  {
    name: "Frontend Developer Resume",
    date: "Yesterday, 4:15 PM",
    score: 72,
    status: "Needs improvement",
  },
  {
    name: "Data Analyst Resume",
    date: "Dec 14, 2026",
    score: 64,
    status: "Needs improvement",
  },
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  const ActiveIcon =
    navigation.find((item) => item.label === activePage)?.icon ||
    LayoutDashboard;

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <FileCheck2 size={22} />
          </div>
          <span>
            Resume<span className="brand-highlight">Audit</span>
          </span>
          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.label}
                className={`nav-item ${activePage === item.label ? "nav-active" : ""
                  }`}
                onClick={() => {
                  setActivePage(item.label);
                  setMenuOpen(false);
                }}
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-divider" />

          <button
            className={`nav-item ${activePage === "Settings" ? "nav-active" : ""
              }`}
            onClick={() => setActivePage("Settings")}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile-card">
            <div className="avatar">S</div>
            <div className="profile-info">
              <strong>My Workspace</strong>
              <span>Free plan</span>
            </div>
            <span className="profile-more">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div className="breadcrumb">
              Workspace <span>/</span> {activePage}
            </div>
          </div>

          <div className="topbar-actions">
            <button className="search-button" aria-label="Search">
              <Search size={19} />
            </button>
            <button
              className="notification-button"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span className="notification-dot" />
            </button>
            <div className="topbar-avatar">S</div>
          </div>
        </header>

        {activePage === "Dashboard" ? (
          <div className="page-container">
            <section className="welcome-section">
              <div>
                <div className="eyebrow">
                  <Sparkles size={15} /> YOUR CAREER, REIMAGINED
                </div>
                <h1>Good evening!</h1>
                <p>
                  Let's make your next career move a little more confident.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActivePage("Resume Analysis")}
              >
                <Upload size={18} />
                Analyse a resume
              </button>
            </section>

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-top">
                  <span>Total analyses</span>
                  <div className="stat-icon blue">
                    <FileText size={19} />
                  </div>
                </div>
                <div className="stat-value">12</div>
                <div className="stat-foot">
                  <span className="positive">
                    <TrendingUp size={14} /> 3 this week
                  </span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Average match score</span>
                  <div className="stat-icon purple">
                    <Target size={19} />
                  </div>
                </div>
                <div className="stat-value">
                  78<span className="stat-unit">/100</span>
                </div>
                <div className="stat-foot">Across all analyses</div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Skills identified</span>
                  <div className="stat-icon green">
                    <CheckCircle2 size={19} />
                  </div>
                </div>
                <div className="stat-value">24</div>
                <div className="stat-foot">Across your resumes</div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Skills to improve</span>
                  <div className="stat-icon orange">
                    <AlertCircle size={19} />
                  </div>
                </div>
                <div className="stat-value">8</div>
                <div className="stat-foot">Potential learning areas</div>
              </div>
            </section>

            <section className="content-grid">
              <div className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Analysis activity</h2>
                    <p>Your resume match score trend</p>
                  </div>
                  <span className="period-label">Last 7 days</span>
                </div>

                <div className="chart-summary">
                  <strong>88%</strong>
                  <span className="chart-increase">
                    <TrendingUp size={15} /> +12% this week
                  </span>
                </div>

                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={activityData}
                      margin={{ top: 12, right: 8, left: -24, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient
                          id="scoreGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="0%"
                            stopColor="#78a9ed"
                            stopOpacity={0.25}
                          />
                          <stop
                            offset="95%"
                            stopColor="#78a9ed"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid stroke="#edf1f7" vertical={false} />
                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#94a3b8", fontSize: 12 }}
                        dy={10}
                      />
                      <YAxis
                        domain={[0, 100]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value) => [
                          `${value}%`,
                          "Match score",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#6d9fe5"
                        strokeWidth={3}
                        fill="url(#scoreGradient)"
                        dot={{ fill: "#6d9fe5", r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel quick-panel">
                <div className="panel-heading">
                  <div>
                    <h2>Quick actions</h2>
                    <p>What would you like to do?</p>
                  </div>
                </div>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Resume Analysis")}
                >
                  <div className="quick-icon quick-blue">
                    <Upload size={20} />
                  </div>
                  <div>
                    <strong>Analyse a resume</strong>
                    <span>Get your resume insights</span>
                  </div>
                  <ArrowUpRight size={18} className="action-arrow" />
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("Skill Gap")}
                >
                  <div className="quick-icon quick-purple">
                    <Target size={20} />
                  </div>
                  <div>
                    <strong>Explore skill gaps</strong>
                    <span>Discover what to learn next</span>
                  </div>
                  <ArrowUpRight size={18} className="action-arrow" />
                </button>

                <button
                  className="quick-action"
                  onClick={() => setActivePage("AI Career Assistant")}
                >
                  <div className="quick-icon quick-green">
                    <MessageCircle size={20} />
                  </div>
                  <div>
                    <strong>Ask your AI assistant</strong>
                    <span>Get personalised career guidance</span>
                  </div>
                  <ArrowUpRight size={18} className="action-arrow" />
                </button>
              </div>
            </section>

            <section className="panel recent-panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent analyses</h2>
                  <p>Pick up where you left off</p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActivePage("Analysis History")}
                >
                  View all <ArrowRight size={16} />
                </button>
              </div>

              <div className="analysis-list">
                {recentAnalyses.map((analysis) => (
                  <div className="analysis-row" key={analysis.name}>
                    <div className="file-icon">
                      <FileText size={20} />
                    </div>
                    <div className="analysis-info">
                      <strong>{analysis.name}</strong>
                      <span>{analysis.date}</span>
                    </div>
                    <div className="analysis-score">
                      <strong>{analysis.score}</strong>
                      <span>/100</span>
                    </div>
                    <div
                      className={`analysis-status ${analysis.score >= 80
                          ? "status-good"
                          : "status-warning"
                        }`}
                    >
                      {analysis.status}
                    </div>
                    <button
                      className="row-arrow"
                      aria-label={`View ${analysis.name}`}
                      onClick={() => setActivePage("Resume Analysis")}
                    >
                      <ArrowUpRight size={18} />
                    </button>
                  </div>
                ))}
              </div>

              <p className="demo-note">
                Sample dashboard data — real analysis results will appear here
                once the backend is connected.
              </p>
            </section>

            <footer className="footer">
              <span>© 2026 ResumeAudit</span>
              <span>Built to help you move forward.</span>
            </footer>
          </div>
        ) : activePage === "Resume Analysis" ? (
          <ResumeUpload />
        ) : (
          <div className="placeholder-page">
            <div className="placeholder-icon">
              <ActiveIcon size={28} />
            </div>
            <h1>{activePage}</h1>
            <p>
              This section is part of the ResumeAudit roadmap. We'll build it
              step by step.
            </p>
            <button
              className="primary-button"
              onClick={() => setActivePage("Dashboard")}
            >
              Back to dashboard <ArrowRight size={17} />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
