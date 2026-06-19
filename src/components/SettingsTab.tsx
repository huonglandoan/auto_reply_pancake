"use client";

import React, { useState, useEffect } from "react";

interface SettingsConfig {
  pancakeUrl: string;
  pancakeKey: string;
  zaloToken: string;
  googleSheetId: string;
  intentThreshold: number;
  cacheMinutes: number;
  maxRetry: number;
  isMock: boolean;
}

interface SettingsTabProps {
  config: SettingsConfig;
  onSaveSettings: (newConfig: SettingsConfig) => void;
  onResetSettings: () => void;
}

export default function SettingsTab({
  config,
  onSaveSettings,
  onResetSettings,
}: SettingsTabProps) {
  const [pancakeUrl, setPancakeUrl] = useState(config.pancakeUrl);
  const [pancakeKey, setPancakeKey] = useState(config.pancakeKey);
  const [zaloToken, setZaloToken] = useState(config.zaloToken);
  const [googleSheetId, setGoogleSheetId] = useState(config.googleSheetId);
  const [intentThreshold, setIntentThreshold] = useState(config.intentThreshold);
  const [cacheMinutes, setCacheMinutes] = useState(config.cacheMinutes);
  const [maxRetry, setMaxRetry] = useState(config.maxRetry);
  const [isMock, setIsMock] = useState(config.isMock);

  // Sync state with props when prop updates
  useEffect(() => {
    setPancakeUrl(config.pancakeUrl);
    setPancakeKey(config.pancakeKey);
    setZaloToken(config.zaloToken);
    setGoogleSheetId(config.googleSheetId);
    setIntentThreshold(config.intentThreshold);
    setCacheMinutes(config.cacheMinutes);
    setMaxRetry(config.maxRetry);
    setIsMock(config.isMock);
  }, [config]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      pancakeUrl,
      pancakeKey,
      zaloToken,
      googleSheetId,
      intentThreshold,
      cacheMinutes,
      maxRetry,
      isMock,
    });
  };

  const handleReset = () => {
    if (confirm("Bạn có muốn khôi phục toàn bộ cài đặt về mặc định?")) {
      onResetSettings();
    }
  };

  return (
    <form onSubmit={handleFormSubmit} className="settings-grid" style={{ display: "grid" }}>
      {/* API Configuration */}
      <div className="card">
        <div className="card-header">
          <h3>Cấu hình Kết nối API</h3>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label htmlFor="cfg-pancake-url">Pancake API URL</label>
            <input
              type="text"
              id="cfg-pancake-url"
              value={pancakeUrl}
              onChange={(e) => setPancakeUrl(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="cfg-pancake-key">Pancake API Key</label>
            <input
              type="password"
              id="cfg-pancake-key"
              value={pancakeKey}
              onChange={(e) => setPancakeKey(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="cfg-zalo-token">Zalo OA Access Token</label>
            <input
              type="password"
              id="cfg-zalo-token"
              value={zaloToken}
              onChange={(e) => setZaloToken(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="cfg-google-sheet-id">Google Sheet ID</label>
            <input
              type="text"
              id="cfg-google-sheet-id"
              value={googleSheetId}
              onChange={(e) => setGoogleSheetId(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="checkbox-label" style={{ marginTop: "10px" }}>
              <input
                type="checkbox"
                id="cfg-mock-mode"
                checked={isMock}
                onChange={(e) => setIsMock(e.target.checked)}
              />
              <span>
                <strong>Chế độ Mock (Offline)</strong> - Giả lập tất cả dữ liệu cục bộ
              </span>
            </label>
            <p className="field-hint">
              Khi tắt chế độ này, hệ thống sẽ cố gắng gửi request thực tới Pancake và Google Sheets API thông qua endpoint server.
            </p>
          </div>
        </div>
      </div>

      {/* Core Rules Configuration */}
      <div className="card">
        <div className="card-header">
          <h3>Tham số Nghiệp vụ & Quyết định</h3>
        </div>
        <div className="card-body">
          <div className="form-group">
            <label htmlFor="cfg-threshold">
              Ngưỡng tự tin tối thiểu (Intent Threshold){" "}
              <span className="badge badge-sm" id="threshold-val-lbl">
                {intentThreshold.toFixed(2)}
              </span>
            </label>
            <input
              type="range"
              id="cfg-threshold"
              min="0.1"
              max="1.0"
              step="0.05"
              value={intentThreshold}
              onChange={(e) => setIntentThreshold(Number(e.target.value))}
            />
            <p className="field-hint">
              Nếu điểm tin cậy của việc nhận diện ý định nhỏ hơn ngưỡng này, bot sẽ không trả lời tự động mà chuyển tiếp trực tiếp sang Sale.
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="cfg-cache-min">Thời gian Cache Google Sheet (Phút)</label>
            <input
              type="number"
              id="cfg-cache-min"
              value={cacheMinutes}
              onChange={(e) => setCacheMinutes(Number(e.target.value))}
              min="1"
              max="60"
            />
            <p className="field-hint">
              Tối ưu hiệu năng, tránh gửi request quá nhiều lên Google API gây dính rate limit.
            </p>
          </div>

          <div className="form-group">
            <label htmlFor="cfg-max-retry">Số lần thử lại khi gửi tin lỗi</label>
            <select
              id="cfg-max-retry"
              value={maxRetry}
              onChange={(e) => setMaxRetry(Number(e.target.value))}
            >
              <option value="1">1 lần</option>
              <option value="2">2 lần</option>
              <option value="3">3 lần (Mặc định)</option>
              <option value="5">5 lần</option>
            </select>
          </div>

          <div className="form-group" style={{ display: "flex", gap: "8px" }}>
            <button type="submit" className="btn btn-primary" id="btn-save-settings">
              <i className="ri-save-line"></i> Lưu cấu hình hệ thống
            </button>
            <button
              type="button"
              className="btn btn-outline"
              id="btn-reset-settings"
              onClick={handleReset}
            >
              Khôi phục mặc định
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
