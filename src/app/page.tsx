"use client";

import React, { useState, useEffect, useMemo } from "react";
import type { Template, Recipient, LogEntry, PancakePayload, DecisionResult, AppConfig } from "@/lib/types";
import { decideAction } from "@/lib/simulator";
import { DEFAULT_TEMPLATES, DEFAULT_RECIPIENTS, DEFAULT_CONFIG, MOCK_STREAM_PRESETS } from "@/lib/defaults";
import DashboardTab from "@/components/DashboardTab";
import PancakeDataTab from "@/components/PancakeDataTab";
import PancakeSimulatorTab from "@/components/PancakeSimulatorTab";
import TemplatesTab from "@/components/TemplatesTab";
import RecipientsTab from "@/components/RecipientsTab";
import LogsTab from "@/components/LogsTab";
import SettingsTab from "@/components/SettingsTab";

// All default data is imported from @/lib/defaults — no duplication

export default function Page() {
  const [activeTab, setActiveTab] = useState("overview");
  const [theme, setTheme] = useState("dark");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Authorization Overlay state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Global Config, Lists, Logs states
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [templates, setTemplates] = useState<Template[]>(DEFAULT_TEMPLATES);
  const [recipients, setRecipients] = useState<Recipient[]>(DEFAULT_RECIPIENTS);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [webhookStreamData, setWebhookStreamData] = useState<PancakePayload[]>([]);

  // Selected Simulation trace state
  const [activePayload, setActivePayload] = useState<PancakePayload | null>(null);
  const [activeTrace, setActiveTrace] = useState<DecisionResult | null>(null);

  // Initialize and load from local storage
  useEffect(() => {
    // Auth Check
    const authState = localStorage.getItem("pancake_admin_auth") === "true";
    setIsAuthenticated(authState);

    // Theme Check
    const savedTheme = localStorage.getItem("pancake_theme") || "dark";
    setTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);

    // Config Check
    const savedConfig = localStorage.getItem("pancake_config");
    if (savedConfig) {
      setConfig(JSON.parse(savedConfig));
    }

    // Templates Check
    const savedTemplates = localStorage.getItem("pancake_templates");
    if (savedTemplates) {
      setTemplates(JSON.parse(savedTemplates));
    }

    // Recipients Check
    const savedRecipients = localStorage.getItem("pancake_recipients");
    if (savedRecipients) {
      setRecipients(JSON.parse(savedRecipients));
    }

    // Logs Check
    const savedLogs = localStorage.getItem("pancake_logs");
    if (savedLogs) {
      setLogs(JSON.parse(savedLogs));
    } else {
      // Seed initial logs
      const initialLogs = seedMockLogs();
      setLogs(initialLogs);
      localStorage.setItem("pancake_logs", JSON.stringify(initialLogs));
    }

    // Seed webhook feed
    const initialFeed: PancakePayload[] = [];
    const now = Date.now();
    for (let i = 0; i < 5; i++) {
      const preset = MOCK_STREAM_PRESETS[i % MOCK_STREAM_PRESETS.length];
      const convId = "CONV_" + Math.random().toString(36).substring(2, 8).toUpperCase();
      const msgId = "msg_" + Math.random().toString(36).substring(2, 11);
      const timestamp = new Date(now - (5 - i) * 60 * 1000).toISOString();

      const payload: PancakePayload = {
        event: "new_message",
        conversation_id: convId,
        channel: preset.channel,
        customer: { id: "cust_" + i, name: preset.customer_name },
        message: { text: preset.text, timestamp, message_id: msgId, has_media: preset.has_media },
        product: preset.product,
      };

      // Prefill simulator action
      const trace = decideAction(payload, DEFAULT_TEMPLATES, DEFAULT_RECIPIENTS, DEFAULT_CONFIG.intentThreshold);
      (payload as any).processed_action = trace.status;

      initialFeed.unshift(payload);
    }
    setWebhookStreamData(initialFeed);
    // Auto-select item đầu tiên khi load xong
    if (initialFeed.length > 0) {
      const firstItem = initialFeed[0];
      const firstTrace = decideAction(firstItem, DEFAULT_TEMPLATES, DEFAULT_RECIPIENTS, DEFAULT_CONFIG.intentThreshold);
      setActivePayload(firstItem);
      setActiveTrace(firstTrace);
    }
  }, []);

  // Polling simulated live incoming webhook traffic every 20 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const randomPreset = MOCK_STREAM_PRESETS[Math.floor(Math.random() * MOCK_STREAM_PRESETS.length)];
      const convId = "CONV_" + Math.random().toString(36).substring(2, 8).toUpperCase();
      const msgId = "msg_" + Math.random().toString(36).substring(2, 11);
      const timestamp = new Date().toISOString();

      const newWebhook: PancakePayload = {
        event: "new_message",
        conversation_id: convId,
        channel: randomPreset.channel,
        customer: { id: "cust_" + Math.floor(Math.random() * 100), name: randomPreset.customer_name },
        message: { text: randomPreset.text, timestamp, message_id: msgId, has_media: randomPreset.has_media },
        product: randomPreset.product,
      };

      // Resolve action
      const trace = decideAction(newWebhook, templates, recipients, config.intentThreshold);
      (newWebhook as any).processed_action = trace.status;

      setWebhookStreamData((prev) => {
        const next = [newWebhook, ...prev];
        if (next.length > 30) next.pop();
        return next;
      });

      // Nếu chưa có item nào đang được chọn, auto-select item mới nhất
      setActivePayload((currentPayload) => {
        if (!currentPayload) {
          const trace = decideAction(newWebhook, templates, recipients, config.intentThreshold);
          setActiveTrace(trace);
          return newWebhook;
        }
        return currentPayload; // Giữ nguyên item đang xem
      });

      // Quick visual pulse
      const pulseInd = document.querySelector(".pulse-indicator") as HTMLElement;
      if (pulseInd) {
        pulseInd.style.transform = "scale(1.4)";
        setTimeout(() => {
          pulseInd.style.transform = "none";
        }, 300);
      }
    }, 20000);

    return () => clearInterval(interval);
  }, [templates, recipients, config.intentThreshold]);

  // Seed mock logs function
  const seedMockLogs = (): LogEntry[] => {
    const channels = ["shopee", "tiktok", "zalo", "facebook"];
    const messages: Record<string, string> = {
      price: "Sản phẩm này bao nhiêu vậy shop?",
      size: "Size L cao 1m75 nặng 70kg vừa không?",
      stock: "Còn hàng mẫu này không ạ?",
      shipping: "Phí ship về HN bao nhiêu shop?",
      return: "Có được đổi trả nếu không vừa size không?",
      invoice: "Xuất hóa đơn đỏ hộ em nhé",
      complaint: "Giao sai mẫu rồi shop ơi, thêu sai bảng tên nữa",
      other: "Dạ em chào shop ạ!",
    };
    const templateIds: Record<string, string> = {
      price: "#1 (price)",
      size: "#2 (size)",
      stock: "#3 (stock)",
      shipping: "#4 (shipping)",
      return: "#5 (return)",
      invoice: "#6 (invoice)",
      complaint: "N/A",
      other: "N/A",
    };

    const initialLogs: LogEntry[] = [];
    const now = Date.now();

    const distribution = [
      "price", "price", "price", "price", "price", "price", "price",
      "size", "size", "size", "size", "size",
      "stock", "stock", "stock",
      "shipping", "shipping",
      "return",
      "invoice",
      "complaint",
      "other", "other",
    ];

    distribution.forEach((intent, idx) => {
      const channel = channels[idx % channels.length];
      const action = (intent === "complaint" || intent === "return" || intent === "invoice" || intent === "other") ? "transferred_to_sale" : "auto_reply";
      const timeOffset = (distribution.length - idx) * 6.5 * 60 * 60 * 1000;

      initialLogs.push({
        timestamp: new Date(now - timeOffset).toISOString(),
        channel,
        conversation_id: "CONV_" + Math.random().toString(36).substring(2, 8).toUpperCase(),
        customer_message: messages[intent],
        intent,
        template_used: templateIds[intent],
        action,
        status: "success",
      });
    });

    return initialLogs;
  };

  // Compute Stats from Logs
  const stats = useMemo(() => {
    const channelCounts = { shopee: 0, tiktok: 0, zalo: 0, facebook: 0 };
    let autoReplied = 0;
    let transferredToSale = 0;
    let errors = 0;

    logs.forEach((l) => {
      if (channelCounts[l.channel as keyof typeof channelCounts] !== undefined) {
        channelCounts[l.channel as keyof typeof channelCounts]++;
      }
      if (l.action === "auto_reply") {
        autoReplied++;
      } else if (l.action === "transferred_to_sale") {
        transferredToSale++;
      } else if (l.action === "system_error") {
        errors++;
      }
    });

    return {
      totalProcessed: logs.length,
      autoReplied,
      transferredToSale,
      errors,
      channels: channelCounts,
    };
  }, [logs]);

  // Auth Submit Handlers
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "admin123@") {
      localStorage.setItem("pancake_admin_auth", "true");
      setIsAuthenticated(true);
      setLoginError("");
    } else {
      setLoginError("Mật khẩu không chính xác! Vui lòng thử lại.");
      setPassword("");
    }
  };

  const handleLogout = () => {
    if (confirm("Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?")) {
      localStorage.removeItem("pancake_admin_auth");
      setIsAuthenticated(false);
      setPassword("");
    }
  };

  // Theme toggler
  const toggleTheme = () => {
    const newTheme = theme === "dark" ? "light" : "dark";
    setTheme(newTheme);
    localStorage.setItem("pancake_theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  // Run Simulation callback
  const handleRunSimulation = (payload: PancakePayload) => {
    const trace = decideAction(payload, templates, recipients, config.intentThreshold);
    setActivePayload(payload);
    setActiveTrace(trace);

    // Save Log entry
    const newLog: LogEntry = {
      timestamp: payload.message.timestamp,
      channel: payload.channel,
      conversation_id: payload.conversation_id,
      customer_message: payload.message.text,
      intent: trace.intent,
      template_used: trace.templateUsed
        ? `#${trace.templateUsed.id} (${trace.templateUsed.intent})`
        : "N/A",
      action: trace.status,
      status: trace.status === "auto_reply" ? "success" : "ok",
    };

    setLogs((prev) => {
      const next = [...prev, newLog];
      localStorage.setItem("pancake_logs", JSON.stringify(next));
      return next;
    });

    // Update webhook stream items border if conversation id matches
    setWebhookStreamData((prev) =>
      prev.map((item) =>
        item.conversation_id === payload.conversation_id
          ? { ...item, processed_action: trace.status }
          : item
      )
    );
  };

  // Webhook item select
  const handleSelectWebhook = (item: PancakePayload) => {
    // Run decision trace on selected payload
    const trace = decideAction(item, templates, recipients, config.intentThreshold);
    setActivePayload(item);
    setActiveTrace(trace);
  };

  // Settings Save / Reset
  const handleSaveSettings = (newConfig: typeof config) => {
    setConfig(newConfig);
    localStorage.setItem("pancake_config", JSON.stringify(newConfig));
    alert("Lưu cấu hình hệ thống thành công!");
  };

  const handleResetSettings = () => {
    setConfig(DEFAULT_CONFIG);
    localStorage.setItem("pancake_config", JSON.stringify(DEFAULT_CONFIG));
    alert("Khôi phục cấu hình mặc định thành công!");
  };

  // Templates Actions
  const handleSaveTemplate = (t: Template) => {
    const exists = templates.some((tpl) => tpl.id === t.id);
    let nextTemplates = [];
    if (exists) {
      nextTemplates = templates.map((tpl) => (tpl.id === t.id ? t : tpl));
    } else {
      nextTemplates = [...templates, t];
    }
    setTemplates(nextTemplates);
    localStorage.setItem("pancake_templates", JSON.stringify(nextTemplates));
    alert("Lưu kịch bản kịch bản thành công!");
  };

  const handleDeleteTemplate = (id: number) => {
    const nextTemplates = templates.filter((tpl) => tpl.id !== id);
    setTemplates(nextTemplates);
    localStorage.setItem("pancake_templates", JSON.stringify(nextTemplates));
  };

  // Recipients Actions
  const handleSaveRecipient = (r: Recipient) => {
    const exists = recipients.some((rec) => rec.id === r.id);
    let nextRecipients = [];
    if (exists) {
      nextRecipients = recipients.map((rec) => (rec.id === r.id ? r : rec));
    } else {
      nextRecipients = [...recipients, r];
    }
    setRecipients(nextRecipients);
    localStorage.setItem("pancake_recipients", JSON.stringify(nextRecipients));
    alert("Lưu nhân sự thành công!");
  };

  const handleDeleteRecipient = (id: number) => {
    const nextRecipients = recipients.filter((rec) => rec.id !== id);
    setRecipients(nextRecipients);
    localStorage.setItem("pancake_recipients", JSON.stringify(nextRecipients));
  };

  // Clear Logs
  const handleClearLogs = () => {
    setLogs([]);
    localStorage.removeItem("pancake_logs");
  };

  // Active Tab layout headers
  const getHeaderTitleDesc = () => {
    switch (activeTab) {
      case "overview":
        return {
          title: "Tổng quan hệ thống",
          desc: "Theo dõi hiệu suất vận hành và tỷ lệ tự động phản hồi khách hàng.",
        };
      case "webhook-feed":
        return {
          title: "Dữ liệu Pancake đổ về",
          desc: "Theo dõi luồng sự kiện webhook Pancake theo thời gian thực và xem tiến trình tự động.",
        };
      case "simulator-manual":
        return {
          title: "Giả lập Pancake",
          desc: "Nhập tin nhắn thủ công để thử nghiệm từng bước ra quyết định của hệ thống.",
        };
      case "templates":
        return {
          title: "Quản lý mẫu trả lời",
          desc: "Các kịch bản tự động phản hồi tương ứng với từng ý định và từ khóa kích hoạt.",
        };
      case "recipients":
        return {
          title: "Cấu hình Sale cảnh báo",
          desc: "Danh sách quản lý và Sale tiếp nhận hội thoại khi cần hỗ trợ thủ công.",
        };
      case "logs":
        return {
          title: "Nhật ký hoạt động",
          desc: "Nhật ký hội thoại tối thiểu ghi lại toàn bộ tiến trình phân tích.",
        };
      case "settings":
        return {
          title: "Cấu hình chung",
          desc: "Cài đặt các thông số API kết nối và ngưỡng quyết định nghiệp vụ.",
        };
      default:
        return { title: "", desc: "" };
    }
  };

  const headerInfo = getHeaderTitleDesc();

  // Mode click toggler
  const toggleMockMode = () => {
    const updated = { ...config, isMock: !config.isMock };
    setConfig(updated);
    localStorage.setItem("pancake_config", JSON.stringify(updated));
  };

  // Conditional tab panels rendering
  const renderTabPanel = () => {
    switch (activeTab) {
      case "overview":
        return <DashboardTab stats={stats} logs={logs} />;
      case "webhook-feed":
        return (
          <PancakeDataTab
            webhookStreamData={webhookStreamData}
            activeTrace={activeTrace}
            activePayload={activePayload}
            onSelectWebhook={handleSelectWebhook}
          />
        );
      case "simulator-manual":
        return (
          <PancakeSimulatorTab
            activeTrace={activeTrace}
            activePayload={activePayload}
            onRunSimulation={handleRunSimulation}
          />
        );
      case "templates":
        return (
          <TemplatesTab
            templates={templates}
            onSaveTemplate={handleSaveTemplate}
            onDeleteTemplate={handleDeleteTemplate}
          />
        );
      case "recipients":
        return (
          <RecipientsTab
            recipients={recipients}
            onSaveRecipient={handleSaveRecipient}
            onDeleteRecipient={handleDeleteRecipient}
          />
        );
      case "logs":
        return <LogsTab logs={logs} onClearLogs={handleClearLogs} />;
      case "settings":
        return (
          <SettingsTab
            config={config}
            onSaveSettings={handleSaveSettings}
            onResetSettings={handleResetSettings}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      {/* MAIN APP CONTAINER */}
      <div className={`app-container ${!isAuthenticated ? "blur-bg" : ""}`}>
        
        {/* SIDEBAR NAVIGATION */}
        <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`} id="app-sidebar">
          <div className="logo-area">
            <div className="logo-icon">
              <svg viewBox="0 0 100 100" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="100" height="100" rx="28" fill="url(#kraken-grad)" />
                <path d="M50 22C40.0589 22 32 30.0589 32 40C32 46.5186 35.4543 52.2309 40.6121 55.4377C40.218 56.4069 40 57.4727 40 58.5858C40 62.4598 43.1402 65.6 47.0142 65.6C48.9669 65.6 50.7259 64.8016 52 63.5097C53.2741 64.8016 55.0331 65.6 56.9858 65.6C60.8598 65.6 64 62.4598 64 58.5858C64 57.4727 63.782 56.4069 63.3879 55.4377C68.5457 52.2309 72 46.5186 72 40C72 30.0589 63.9411 22 50 22Z" fill="white" />
                <path d="M36 48C34.8954 48 34 48.8954 34 50C34 55.5228 38.4772 60 44 60H46C46.5523 60 47 59.5523 47 59V57C47 56.4477 46.5523 56 46 56H44C40.6863 56 38 53.3137 38 50C38 48.8954 37.1046 48 36 48Z" fill="#7132f5" opacity="0.3" />
                <path d="M64 48C62.8954 48 62 48.8954 62 50C62 53.3137 59.3137 56 56 56H54C53.4477 56 53 56.4477 53 57V59C53 59.5523 53.4477 60 54 60H56C61.5228 60 66 55.5228 66 50C66 48.8954 65.1046 48 64 48Z" fill="#7132f5" opacity="0.3" />
                <defs>
                  <linearGradient id="kraken-grad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#8b5cf6" />
                    <stop offset={1} stopColor="#7132f5" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div className="logo-text">
              <h1>Pancake AI</h1>
              <span>Auto-Reply Engine</span>
            </div>
            <button className="btn-menu-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close Menu">
              <i className="ri-close-line"></i>
            </button>
          </div>

          <nav className="nav-menu">
            <button className={`nav-item ${activeTab === "overview" ? "active" : ""}`} onClick={() => { setActiveTab("overview"); setMobileMenuOpen(false); }}>
              <i className="ri-dashboard-3-line"></i>
              <span>Tổng quan</span>
            </button>
            <button className={`nav-item ${activeTab === "webhook-feed" ? "active" : ""}`} onClick={() => { setActiveTab("webhook-feed"); setMobileMenuOpen(false); }}>
              <i className="ri-pulse-line"></i>
              <span>Dữ liệu Pancake</span>
            </button>
            <button className={`nav-item ${activeTab === "simulator-manual" ? "active" : ""}`} onClick={() => { setActiveTab("simulator-manual"); setMobileMenuOpen(false); }}>
              <i className="ri-tools-line"></i>
              <span>Giả lập Pancake</span>
            </button>
            <button className={`nav-item ${activeTab === "templates" ? "active" : ""}`} onClick={() => { setActiveTab("templates"); setMobileMenuOpen(false); }}>
              <i className="ri-file-list-3-line"></i>
              <span>Mẫu trả lời (Sheet)</span>
            </button>
            <button className={`nav-item ${activeTab === "recipients" ? "active" : ""}`} onClick={() => { setActiveTab("recipients"); setMobileMenuOpen(false); }}>
              <i className="ri-contacts-book-line"></i>
              <span>Danh sách Sale</span>
            </button>
            <button className={`nav-item ${activeTab === "logs" ? "active" : ""}`} onClick={() => { setActiveTab("logs"); setMobileMenuOpen(false); }}>
              <i className="ri-history-line"></i>
              <span>Nhật ký (Logs)</span>
            </button>
            <button className={`nav-item ${activeTab === "settings" ? "active" : ""}`} onClick={() => { setActiveTab("settings"); setMobileMenuOpen(false); }}>
              <i className="ri-settings-4-line"></i>
              <span>Cấu hình chung</span>
            </button>
            <button className="nav-item text-red" onClick={handleLogout} style={{ marginTop: "auto" }}>
              <i className="ri-logout-box-line"></i>
              <span>Đăng xuất</span>
            </button>
          </nav>

          <div className="sidebar-footer">
            <button className={`mode-indicator ${config.isMock ? "mock-mode" : "live-mode"}`} onClick={toggleMockMode} title="Nhấp để chuyển đổi Mock/Live mode">
              <span className="pulse-dot"></span>
              <span>{config.isMock ? "Mock Mode (Offline)" : "Live Mode (Active Server)"}</span>
            </button>
            <div className="author-tag">
              <span>Powered by Ailaikit</span>
            </div>
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="main-content">
          
          {/* TOP STATUS BAR */}
          <header className="top-header">
            <button className="btn-menu-toggle" onClick={() => setMobileMenuOpen(true)} aria-label="Toggle Menu">
              <i className="ri-menu-line"></i>
            </button>
            <div className="header-title">
              <h2>{headerInfo.title}</h2>
              <p>{headerInfo.desc}</p>
            </div>
            <div className="user-status">
              <div className="config-summary">
                <span className="badge" id="badge-sheet-status">
                  <i className="ri-google-line"></i> Sheet Connected
                </span>
                <span className="badge" id="badge-threshold-status">
                  <i className="ri-shield-check-line"></i> Threshold: {config.intentThreshold.toFixed(2)}
                </span>
                <button className="btn-action-icon" onClick={toggleTheme} title="Chuyển đổi sáng/tối" style={{ marginLeft: "8px", fontSize: "18px", borderRadius: "50%", width: "36px", height: "36px", display: "inline-flex" }}>
                  <i className={theme === "dark" ? "ri-sun-line" : "ri-moon-line"}></i>
                </button>
              </div>
            </div>
          </header>

          {/* TAB PANELS */}
          <div className="tab-panels">
            {renderTabPanel()}
          </div>
        </main>
      </div>

      {/* LOGIN SCREEN OVERLAY */}
      {!isAuthenticated && (
        <div className="login-screen-overlay" id="login-screen" style={{ display: "flex" }}>
          <div className="login-card">
            <div className="login-icon">
              <i className="ri-lock-password-line"></i>
            </div>
            <h2>Đăng Nhập Quản Trị</h2>
            <p>Vui lòng nhập mật khẩu admin để truy cập hệ thống</p>
            
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group" style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu của bạn..."
                  required
                />
                <button type="button" className="btn-toggle-pwd" onClick={() => setShowPassword(!showPassword)} aria-label="Toggle Password Visibility">
                  <i className={showPassword ? "ri-eye-line" : "ri-eye-off-line"}></i>
                </button>
              </div>
              {loginError && <div className="error-msg" style={{ display: "block" }}>{loginError}</div>}
              <button type="submit" className="btn btn-primary btn-block">Xác Nhận</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
