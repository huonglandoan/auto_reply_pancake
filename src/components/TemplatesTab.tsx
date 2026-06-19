"use client";

import React, { useState, useMemo } from "react";
import { Template } from "@/lib/simulator";

interface TemplatesTabProps {
  templates: Template[];
  onSaveTemplate: (template: Template) => void;
  onDeleteTemplate: (id: number) => void;
}

export default function TemplatesTab({
  templates,
  onSaveTemplate,
  onDeleteTemplate,
}: TemplatesTabProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterIntent, setFilterIntent] = useState("all");
  const [filterChannel, setFilterChannel] = useState("all");

  // Modal open states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("Thêm kịch bản phản hồi mới");

  // Modal form states
  const [id, setId] = useState<number | null>(null);
  const [intent, setIntent] = useState("price");
  const [channel, setChannel] = useState("all");
  const [keywords, setKeywords] = useState("");
  const [replyTemplate, setReplyTemplate] = useState("");
  const [priority, setPriority] = useState(8);
  const [autoReply, setAutoReply] = useState<"YES" | "NO">("YES");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [note, setNote] = useState("");

  // Filters computed templates
  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      const matchesSearch =
        t.keywords.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.reply_template.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesIntent = filterIntent === "all" || t.intent === filterIntent;
      const matchesChannel = filterChannel === "all" || t.channel === filterChannel;
      return matchesSearch && matchesIntent && matchesChannel;
    });
  }, [templates, searchTerm, filterIntent, filterChannel]);

  // Open modal for add
  const handleAddClick = () => {
    setModalTitle("Thêm kịch bản phản hồi mới");
    setId(null);
    setIntent("price");
    setChannel("all");
    setKeywords("");
    setReplyTemplate("");
    setPriority(8);
    setAutoReply("YES");
    setStatus("active");
    setNote("");
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleEditClick = (t: Template) => {
    setModalTitle("Chỉnh sửa kịch bản phản hồi");
    setId(t.id);
    setIntent(t.intent);
    setChannel(t.channel);
    setKeywords(t.keywords);
    setReplyTemplate(t.reply_template);
    setPriority(t.priority);
    setAutoReply(t.auto_reply);
    setStatus(t.status);
    setNote(t.note || "");
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const templateId = id !== null ? id : Math.max(0, ...templates.map((t) => t.id)) + 1;
    onSaveTemplate({
      id: templateId,
      intent,
      keywords,
      reply_template: replyTemplate,
      channel,
      auto_reply: autoReply,
      priority,
      status,
      note,
    });
    setIsModalOpen(false);
  };

  // Export templates as CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "intent,keywords,reply_template,channel,auto_reply,priority,status,note\n";

    templates.forEach((t) => {
      const escape = (str: string) => str.replaceAll('"', '""');
      csvContent += `"${escape(t.intent)}","${escape(t.keywords)}","${escape(t.reply_template)}","${escape(
        t.channel
      )}","${escape(t.auto_reply)}",${t.priority},"${escape(t.status)}","${escape(t.note || "")}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "reply_templates.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="card">
        <div className="card-header space-between">
          <div className="header-actions-left">
            <h3>Danh sách mẫu trả lời tự động</h3>
            <span className="subtext">
              Đồng bộ từ Google Sheet: <strong>Reply Templates</strong>
            </span>
          </div>
          <div className="header-actions">
            <button className="btn btn-outline" onClick={handleExportCSV}>
              <i className="ri-download-line"></i> Xuất CSV
            </button>
            <button className="btn btn-primary" onClick={handleAddClick}>
              <i className="ri-add-line"></i> Thêm mẫu trả lời
            </button>
          </div>
        </div>

        <div className="table-filter-bar">
          <div className="filter-group search-box">
            <i className="ri-search-line"></i>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm mẫu bằng từ khóa hoặc nội dung..."
            />
          </div>

          <div className="filter-group">
            <label htmlFor="tpl-filter-intent">Ý định (Intent)</label>
            <select
              id="tpl-filter-intent"
              value={filterIntent}
              onChange={(e) => setFilterIntent(e.target.value)}
            >
              <option value="all">Tất cả</option>
              <option value="price">price (Giá)</option>
              <option value="size">size (Kích thước)</option>
              <option value="stock">stock (Tồn kho)</option>
              <option value="shipping">shipping (Vận chuyển)</option>
              <option value="return">return (Đổi trả)</option>
              <option value="invoice">invoice (Hóa đơn)</option>
              <option value="embroidery">embroidery (Thêu)</option>
              <option value="promotion">promotion (Khuyến mãi)</option>
              <option value="complaint">complaint (Khiếu nại)</option>
              <option value="other">other (Khác)</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="tpl-filter-channel">Kênh bán</label>
            <select
              id="tpl-filter-channel"
              value={filterChannel}
              onChange={(e) => setFilterChannel(e.target.value)}
            >
              <option value="all">Tất cả</option>
              <option value="shopee">Shopee</option>
              <option value="tiktok">TikTok Shop</option>
              <option value="zalo">Zalo OA</option>
              <option value="facebook">Facebook Messenger</option>
            </select>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Intent</th>
                <th>Từ khóa (kích hoạt)</th>
                <th style={{ width: "35%" }}>Mẫu trả lời (hỗ trợ biến)</th>
                <th>Kênh</th>
                <th>Tự động gửi</th>
                <th>Ưu tiên</th>
                <th>Trạng thái</th>
                <th style={{ width: "12%" }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {filteredTemplates.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center font-muted">
                    Không tìm thấy kịch bản mẫu nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredTemplates.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span className="badge font-weight-600">{t.intent}</span>
                    </td>
                    <td>
                      <code>{t.keywords}</code>
                    </td>
                    <td
                      className="font-muted"
                      style={{
                        maxWidth: "250px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                      title={t.reply_template}
                    >
                      {t.reply_template}
                    </td>
                    <td>
                      <span className={`status-badge ${t.channel === "all" ? "success" : "warning"}`}>
                        {t.channel}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${t.auto_reply === "YES" ? "success" : "warning"}`}>
                        {t.auto_reply}
                      </span>
                    </td>
                    <td>
                      <strong>{t.priority}/10</strong>
                    </td>
                    <td>
                      <span className={`status-badge ${t.status === "active" ? "success" : "danger"}`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="td-actions">
                      <button className="btn-action-icon edit" onClick={() => handleEditClick(t)} title="Chỉnh sửa">
                        <i className="ri-edit-2-line"></i>
                      </button>
                      <button
                        className="btn-action-icon delete"
                        onClick={() => {
                          if (confirm("Bạn có chắc chắn muốn xóa kịch bản mẫu này?")) {
                            onDeleteTemplate(t.id);
                          }
                        }}
                        title="Xóa"
                      >
                        <i className="ri-delete-bin-6-line"></i>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD/EDIT TEMPLATE */}
      {isModalOpen && (
        <div className="modal-backdrop" style={{ display: "flex" }}>
          <div className="modal-card">
            <div className="modal-header">
              <h3>{modalTitle}</h3>
              <button className="btn-close" onClick={() => setIsModalOpen(false)}>
                <i className="ri-close-line"></i>
              </button>
            </div>
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group flex-1">
                    <label htmlFor="tpl-edit-intent">
                      Ý định (Intent) <span className="required">*</span>
                    </label>
                    <select
                      id="tpl-edit-intent"
                      value={intent}
                      onChange={(e) => setIntent(e.target.value)}
                      required
                    >
                      <option value="price">price (Giá)</option>
                      <option value="size">size (Kích thước)</option>
                      <option value="stock">stock (Tồn kho)</option>
                      <option value="shipping">shipping (Vận chuyển)</option>
                      <option value="return">return (Đổi trả)</option>
                      <option value="invoice">invoice (Hóa đơn)</option>
                      <option value="embroidery">embroidery (Thêu)</option>
                      <option value="promotion">promotion (Khuyến mãi)</option>
                      <option value="complaint">complaint (Khiếu nại - Luôn chuyển Sale)</option>
                      <option value="other">other (Ý định khác)</option>
                    </select>
                  </div>

                  <div className="form-group flex-1">
                    <label htmlFor="tpl-edit-channel">
                      Kênh áp dụng <span className="required">*</span>
                    </label>
                    <select
                      id="tpl-edit-channel"
                      value={channel}
                      onChange={(e) => setChannel(e.target.value)}
                      required
                    >
                      <option value="all">Tất cả kênh (all)</option>
                      <option value="shopee">Shopee</option>
                      <option value="tiktok">TikTok Shop</option>
                      <option value="zalo">Zalo OA</option>
                      <option value="facebook">Facebook Messenger</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="tpl-edit-keywords">
                    Từ khóa kích hoạt (cách nhau bởi dấu phẩy) <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="tpl-edit-keywords"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="Ví dụ: giá, bao nhiêu, tiền, cost, price"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="tpl-edit-text">
                    Nội dung mẫu trả lời <span className="required">*</span>
                  </label>
                  <textarea
                    id="tpl-edit-text"
                    rows={4}
                    value={replyTemplate}
                    onChange={(e) => setReplyTemplate(e.target.value)}
                    placeholder="Nhập mẫu tin nhắn, sử dụng các biến {customer_name}, {product_name}, {price}, {size}, {stock}, {SKU}..."
                    required
                  ></textarea>
                  <p className="field-hint">
                    Mẹo: Sử dụng đúng cú pháp các biến trong ngoặc nhọn để tự động cá nhân hóa thông tin.
                  </p>
                </div>

                <div className="form-row">
                  <div className="form-group flex-1">
                    <label htmlFor="tpl-edit-priority">
                      Độ ưu tiên khi trùng khớp (1-10){" "}
                      <span className="badge badge-sm">{priority}</span>
                    </label>
                    <input
                      type="range"
                      id="tpl-edit-priority"
                      min={1}
                      max={10}
                      step={1}
                      value={priority}
                      onChange={(e) => setPriority(Number(e.target.value))}
                    />
                  </div>

                  <div className="form-group flex-1">
                    <label htmlFor="tpl-edit-autoreply">Tự động trả lời</label>
                    <select
                      id="tpl-edit-autoreply"
                      value={autoReply}
                      onChange={(e) => setAutoReply(e.target.value as any)}
                    >
                      <option value="YES">Có (YES - Tự động phản hồi qua Pancake)</option>
                      <option value="NO">Không (NO - Chuyển sang cho Sale trực ca)</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group flex-1">
                    <label htmlFor="tpl-edit-status">Trạng thái hoạt động</label>
                    <select
                      id="tpl-edit-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                    >
                      <option value="active">Kích hoạt (active)</option>
                      <option value="inactive">Tạm ngưng (inactive)</option>
                    </select>
                  </div>
                  <div className="form-group flex-1">
                    <label htmlFor="tpl-edit-note">Ghi chú nội bộ</label>
                    <input
                      type="text"
                      id="tpl-edit-note"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ví dụ: Áp dụng cho chương trình sale hè"
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>
                  Hủy bỏ
                </button>
                <button type="submit" className="btn btn-primary">
                  Lưu kịch bản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
