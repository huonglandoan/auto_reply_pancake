"use client";

import React, { useState } from "react";
import { Recipient } from "@/lib/simulator";

interface RecipientsTabProps {
  recipients: Recipient[];
  onSaveRecipient: (recipient: Recipient) => void;
  onDeleteRecipient: (id: number) => void;
}

export default function RecipientsTab({
  recipients,
  onSaveRecipient,
  onDeleteRecipient,
}: RecipientsTabProps) {
  // Modal open states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("Thêm nhân sự tiếp nhận mới");

  // Modal form states
  const [id, setId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<"sale" | "owner" | "developer">("sale");
  const [zaloId, setZaloId] = useState("");
  const [email, setEmail] = useState("");
  const [alertType, setAlertType] = useState<"transfer" | "complaint" | "error" | "all">("transfer");
  const [status, setStatus] = useState<"active" | "inactive">("active");

  // Open modal for add
  const handleAddClick = () => {
    setModalTitle("Thêm nhân sự tiếp nhận mới");
    setId(null);
    setName("");
    setRole("sale");
    setZaloId("");
    setEmail("");
    setAlertType("transfer");
    setStatus("active");
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleEditClick = (r: Recipient) => {
    setModalTitle("Chỉnh sửa nhân sự trực");
    setId(r.id);
    setName(r.name);
    setRole(r.role);
    setZaloId(r.zalo_id);
    setEmail(r.email || "");
    setAlertType(r.alert_type);
    setStatus(r.status);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const recipientId = id !== null ? id : Math.max(0, ...recipients.map((r) => r.id)) + 1;
    onSaveRecipient({
      id: recipientId,
      name,
      role,
      zalo_id: zaloId,
      email,
      alert_type: alertType,
      status,
    });
    setIsModalOpen(false);
  };

  // Export recipients as CSV
  const handleExportCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "role,name,zalo_id,email,alert_type,status\n";

    recipients.forEach((r) => {
      const escape = (str: string) => str.replaceAll('"', '""');
      csvContent += `"${escape(r.role)}","${escape(r.name)}","${escape(r.zalo_id)}","${escape(
        r.email || ""
      )}","${escape(r.alert_type)}","${escape(r.status)}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "recipient_config.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div className="card">
        <div className="card-header space-between">
          <div className="header-actions-left">
            <h3>Cấu hình người nhận thông báo (Zalo/Email)</h3>
            <span className="subtext">
              Đồng bộ từ Google Sheet: <strong>Recipient Config</strong>
            </span>
          </div>
          <div className="header-actions">
            <button className="btn btn-outline" onClick={handleExportCSV}>
              <i className="ri-download-line"></i> Xuất CSV
            </button>
            <button className="btn btn-primary" onClick={handleAddClick}>
              <i className="ri-add-line"></i> Thêm nhân sự
            </button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Vai trò</th>
                <th>Tên nhân sự</th>
                <th>Zalo ID (nhận thông báo)</th>
                <th>Email (tùy chọn)</th>
                <th>Loại cảnh báo nhận</th>
                <th>Trạng thái</th>
                <th style={{ width: "15%" }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {recipients.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center font-muted">
                    Chưa cấu hình nhân sự nhận thông báo.
                  </td>
                </tr>
              ) : (
                recipients.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <span className="badge">{r.role}</span>
                    </td>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>
                      <code>{r.zalo_id}</code>
                    </td>
                    <td className="font-muted">{r.email || "-"}</td>
                    <td>
                      <span className="status-badge warning">{r.alert_type}</span>
                    </td>
                    <td>
                      <span className={`status-badge ${r.status === "active" ? "success" : "danger"}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="td-actions">
                      <button className="btn-action-icon edit" onClick={() => handleEditClick(r)} title="Sửa">
                        <i className="ri-edit-2-line"></i>
                      </button>
                      <button
                        className="btn-action-icon delete"
                        onClick={() => {
                          if (confirm("Bạn có chắc chắn muốn xóa nhân sự này khỏi danh sách nhận cảnh báo?")) {
                            onDeleteRecipient(r.id);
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

      {/* MODAL: ADD/EDIT RECIPIENT */}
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
                    <label htmlFor="rec-edit-name">
                      Tên nhân sự <span className="required">*</span>
                    </label>
                    <input
                      type="text"
                      id="rec-edit-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ví dụ: Nguyễn Văn B"
                      required
                    />
                  </div>

                  <div className="form-group flex-1">
                    <label htmlFor="rec-edit-role">
                      Vai trò <span className="required">*</span>
                    </label>
                    <select
                      id="rec-edit-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value as any)}
                      required
                    >
                      <option value="sale">sale (Nhân viên Sale trực ca)</option>
                      <option value="owner">owner (Chủ cửa hàng/Quản lý)</option>
                      <option value="developer">developer (Kỹ thuật/Hỗ trợ)</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="rec-edit-zalo">
                    Zalo ID tiếp nhận <span className="required">*</span>
                  </label>
                  <input
                    type="text"
                    id="rec-edit-zalo"
                    value={zaloId}
                    onChange={(e) => setZaloId(e.target.value)}
                    placeholder="Nhập Zalo ID ví dụ: 090xxxxxxxx"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="rec-edit-email">Email (tùy chọn)</label>
                  <input
                    type="email"
                    id="rec-edit-email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@domain.com"
                  />
                </div>

                <div className="form-row">
                  <div className="form-group flex-1">
                    <label htmlFor="rec-edit-alert">Nhận loại cảnh báo</label>
                    <select
                      id="rec-edit-alert"
                      value={alertType}
                      onChange={(e) => setAlertType(e.target.value as any)}
                    >
                      <option value="transfer">Chỉ khi chuyển Sale (transfer)</option>
                      <option value="complaint">Khi có khiếu nại gấp (complaint)</option>
                      <option value="error">Khi hệ thống gặp lỗi (error)</option>
                      <option value="all">Nhận tất cả loại tin báo (all)</option>
                    </select>
                  </div>

                  <div className="form-group flex-1">
                    <label htmlFor="rec-edit-status">Trạng thái</label>
                    <select
                      id="rec-edit-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                    >
                      <option value="active">Đang hoạt động (active)</option>
                      <option value="inactive">Tạm tắt (inactive)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>
                  Hủy bỏ
                </button>
                <button type="submit" className="btn btn-primary">
                  Lưu nhân sự
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
