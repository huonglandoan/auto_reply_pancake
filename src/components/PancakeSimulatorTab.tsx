"use client";

import React, { useState } from "react";
import { PancakePayload, DecisionResult } from "@/lib/simulator";
import TraceDetailsFlow from "./TraceDetailsFlow";

interface PancakeSimulatorTabProps {
  activeTrace: DecisionResult | null;
  activePayload: PancakePayload | null;
  onRunSimulation: (payload: PancakePayload) => void;
}

// Preset values matching PRESETS in app_old.js
const PRESETS = {
  price: {
    text: "Dạ shop ơi cái áo basic size M này bao nhiêu tiền ạ?",
    channel: "shopee",
    custName: "Nguyễn Văn A",
    prodName: "Áo thun cotton basic",
    sku: "ATCB-001",
    price: 199000,
    size: "M",
    stock: 15,
    hasMedia: false,
  },
  size: {
    text: "Mình cao 1m70 nặng 65kg thì mặc size gì vừa shop nhỉ?",
    channel: "tiktok",
    custName: "Trần Thị B",
    prodName: "Quần jean ống rộng",
    sku: "QJOR-002",
    price: 299000,
    size: "L",
    stock: 22,
    hasMedia: false,
  },
  stock: {
    text: "Cho mình hỏi áo này size L còn hàng trong kho không?",
    channel: "facebook",
    custName: "Lê Văn C",
    prodName: "Áo sơ mi oxford",
    sku: "ASMO-003",
    price: 250000,
    size: "L",
    stock: 4,
    hasMedia: false,
  },
  complaint: {
    text: "Shop làm ăn kiểu gì thế, mình mua áo size L mà lại giao nhầm size S, thêu sai cả bảng tên rồi!",
    channel: "shopee",
    custName: "Phạm Minh D",
    prodName: "Áo thun polo custom",
    sku: "ATPC-004",
    price: 320000,
    size: "L",
    stock: 10,
    hasMedia: false,
  },
  media: {
    text: "Áo này mình nhận được bị rách ở nách đây này shop xem giải quyết hộ mình.",
    channel: "zalo",
    custName: "Hoàng Anh E",
    prodName: "Áo khoác gió",
    sku: "AKG-005",
    price: 450000,
    size: "XL",
    stock: 8,
    hasMedia: true,
  },
  unrecognized: {
    text: "Alô shop ơi... hế lô hế lô 123",
    channel: "facebook",
    custName: "Khách Vãng Lai",
    prodName: "Mũ lưỡi trai basic",
    sku: "MLB-006",
    price: 99000,
    size: "F",
    stock: 50,
    hasMedia: false,
  },
};

export default function PancakeSimulatorTab({
  activeTrace,
  activePayload,
  onRunSimulation,
}: PancakeSimulatorTabProps) {
  const [text, setText] = useState("Dạ shop ơi cái áo basic size M này bao nhiêu tiền ạ?");
  const [channel, setChannel] = useState("shopee");
  const [custName, setCustName] = useState("Nguyễn Văn A");
  const [prodName, setProdName] = useState("Áo thun cotton basic");
  const [sku, setSku] = useState("ATCB-001");
  const [price, setPrice] = useState(199000);
  const [size, setSize] = useState("M");
  const [stock, setStock] = useState(15);
  const [hasMedia, setHasMedia] = useState(false);

  const applyPreset = (type: keyof typeof PRESETS) => {
    const data = PRESETS[type];
    setText(data.text);
    setChannel(data.channel);
    setCustName(data.custName);
    setProdName(data.prodName);
    setSku(data.sku);
    setPrice(data.price);
    setSize(data.size);
    setStock(data.stock);
    setHasMedia(data.hasMedia);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const timestamp = new Date().toISOString();
    const convId = "conv_" + Math.random().toString(36).substring(2, 11).toUpperCase();
    const msgId = "msg_" + Math.random().toString(36).substring(2, 11);

    const payload: PancakePayload = {
      event: "new_message",
      conversation_id: convId,
      channel,
      customer: { id: "cust_001", name: custName },
      message: { text, timestamp, message_id: msgId, has_media: hasMedia },
      product: { name: prodName, SKU: sku, price, size, stock },
    };

    onRunSimulation(payload);
  };

  return (
    <div className="simulator-layout">
      {/* Left Panel: Manual Form */}
      <div className="sim-left card">
        {/* Webhook Presets */}
        <div className="form-group">
          <label>Mẫu tin nhắn nhanh (Presets)</label>
          <div className="presets-row">
            <button type="button" className="btn btn-sm btn-outline preset-btn" onClick={() => applyPreset("price")}>
              Hỏi giá áo
            </button>
            <button type="button" className="btn btn-sm btn-outline preset-btn" onClick={() => applyPreset("size")}>
              Hỏi size quần
            </button>
            <button type="button" className="btn btn-sm btn-outline preset-btn" onClick={() => applyPreset("stock")}>
              Hỏi tồn kho
            </button>
            <button type="button" className="btn btn-sm btn-outline preset-btn" onClick={() => applyPreset("complaint")}>
              Khiếu nại giao sai
            </button>
            <button type="button" className="btn btn-sm btn-outline preset-btn" onClick={() => applyPreset("media")}>
              Tin nhắn có ảnh
            </button>
            <button type="button" className="btn btn-sm btn-outline preset-btn" onClick={() => applyPreset("unrecognized")}>
              Hỏi linh tinh
            </button>
          </div>
        </div>

        <hr className="divider" />

        <form onSubmit={handleSubmit} id="webhook-sim-form">
          {/* Message text */}
          <div className="form-group">
            <label htmlFor="sim-message-text">
              Nội dung tin nhắn khách hàng <span className="required">*</span>
            </label>
            <textarea
              id="sim-message-text"
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Ví dụ: Dạ cái áo thun M còn hàng không ạ, giá bao nhiêu?"
              required
            ></textarea>
          </div>

          {/* Has media */}
          <div className="form-row">
            <div className="form-group flex-1">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  id="sim-has-media"
                  checked={hasMedia}
                  onChange={(e) => setHasMedia(e.target.checked)}
                />
                <span>Tin nhắn chứa tệp đính kèm (Ảnh/Video)</span>
              </label>
            </div>
          </div>

          {/* Channel and Customer info */}
          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="sim-channel">
                Kênh bán hàng <span className="required">*</span>
              </label>
              <select id="sim-channel" value={channel} onChange={(e) => setChannel(e.target.value)} required>
                <option value="shopee">Shopee</option>
                <option value="tiktok">TikTok Shop</option>
                <option value="zalo">Zalo OA</option>
                <option value="facebook">Facebook Messenger</option>
              </select>
            </div>

            <div className="form-group flex-1">
              <label htmlFor="sim-cust-name">Tên khách hàng</label>
              <input
                type="text"
                id="sim-cust-name"
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group-title">Sản phẩm liên kết (nếu có trong hội thoại)</div>

          {/* Product attributes */}
          <div className="form-row">
            <div className="form-group flex-2">
              <label htmlFor="sim-prod-name">Tên sản phẩm</label>
              <input
                type="text"
                id="sim-prod-name"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
              />
            </div>
            <div className="form-group flex-1">
              <label htmlFor="sim-prod-sku">Mã SKU</label>
              <input
                type="text"
                id="sim-prod-sku"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group flex-1">
              <label htmlFor="sim-prod-price">Giá (VNĐ)</label>
              <input
                type="number"
                id="sim-prod-price"
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </div>
            <div className="form-group flex-1">
              <label htmlFor="sim-prod-size">Size</label>
              <input
                type="text"
                id="sim-prod-size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              />
            </div>
            <div className="form-group flex-1">
              <label htmlFor="sim-prod-stock">Tồn kho</label>
              <input
                type="number"
                id="sim-prod-stock"
                value={stock}
                onChange={(e) => setStock(Number(e.target.value))}
              />
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block animate-btn" id="btn-run-simulation">
            <i className="ri-play-fill"></i> Chạy Giả Lập Quyết Định
          </button>
        </form>
      </div>

      {/* Right side: Tracing component */}
      <TraceDetailsFlow trace={activeTrace} payload={activePayload} />
    </div>
  );
}
