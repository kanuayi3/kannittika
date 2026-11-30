import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileSpreadsheet,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  SheetsStatusResponse,
  configureSheetsWebhook,
  fetchSheetsScriptTemplate,
  fetchSheetsStatus,
  syncAllToSheets,
} from '../services/api';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  token: string | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onStatusChanged: () => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  token,
  onClose,
  onRequireAuth,
  onStatusChanged,
}) => {
  const [status, setStatus] = useState<SheetsStatusResponse | null>(null);
  const [scriptCode, setScriptCode] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showScript, setShowScript] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSuccessMsg(null);
    fetchSheetsStatus().then(setStatus).catch(() => {});
    fetchSheetsScriptTemplate()
      .then((res) => setScriptCode(res.code))
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyScript = async () => {
    if (!scriptCode) return;
    try {
      await navigator.clipboard.writeText(scriptCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกโค้ดจากช่องด้านล่าง');
    }
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!token) {
      onRequireAuth();
      return;
    }
    if (!webhookUrl.trim()) {
      setError('กรุณาวาง URL ของ Google Apps Script Web App');
      return;
    }
    setSaving(true);
    try {
      const res = await configureSheetsWebhook(token, webhookUrl.trim());
      setSuccessMsg(
        `เชื่อมต่อกับ "${res.spreadsheetName || 'Google Sheets'}" และซิงค์ข้อมูลเรียบร้อยแล้ว`
      );
      const updated = await fetchSheetsStatus();
      setStatus(updated);
      onStatusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เชื่อมต่อไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async () => {
    if (!token) {
      onRequireAuth();
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setSyncing(true);
    try {
      const res = await syncAllToSheets(token);
      setSuccessMsg(`ซิงค์ข้อมูลสมาชิกและประวัติการประเมินล่าสุดเมื่อ ${res.lastSyncedAt}`);
      const updated = await fetchSheetsStatus();
      setStatus(updated);
      onStatusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ซิงค์ข้อมูลไม่สำเร็จ');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheets-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700" />
            <h2 id="sheets-modal-title" className="text-lg font-semibold text-slate-900">
              การเชื่อมต่อฐานข้อมูล Google Sheets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Current Status */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">สถานะการเชื่อมต่อ Google Sheets</div>
              <div className="mt-1 flex items-center gap-2 text-sm font-semibold text-slate-900">
                {status?.connected ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>เชื่อมต่อแล้ว ({status.spreadsheetName || 'Google Sheets'})</span>
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4 text-amber-600" />
                    <span>กำลังบันทึกในฐานข้อมูลแอป (พร้อมเชื่อมต่อ Google Sheets)</span>
                  </>
                )}
              </div>
              {status?.lastSyncedAt && (
                <div className="mt-1 text-xs text-slate-500 font-mono">
                  ซิงค์ล่าสุด: {status.lastSyncedAt}
                </div>
              )}
            </div>

            {status?.connected && (
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={syncing}
                className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'กำลังซิงค์...' : 'ซิงค์ข้อมูลทั้งหมดทันที'}</span>
              </button>
            )}
          </div>

          {/* Schema Overview from Student PDF */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              โครงสร้างตารางสัมพันธ์ (Relational Schema) ตามใบงานออกแบบระบบ
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-200 p-3.5">
                <div className="font-semibold text-slate-900">1. ตาราง member (Parent 1)</div>
                <p className="mt-1 text-slate-600 font-mono leading-relaxed">
                  member_id, Email (PK), Prefix, first_name, last_name, birth_date, created_at
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3.5">
                <div className="font-semibold text-slate-900">2. ตาราง ASSESSMENT_LOG (Child N)</div>
                <p className="mt-1 text-slate-600 font-mono leading-relaxed">
                  log_id (PK), Email (FK), date_time, q1–q9, total_score, result_text
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Setup Steps */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">
                วิธีเชื่อม Google Sheets จริง (ใช้ได้กับบัญชี Google ทุกประเภท)
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowScript((p) => !p)}
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  {showScript ? 'ซ่อนโค้ด Apps Script' : 'ดูโค้ด Apps Script'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>คัดลอกแล้ว</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>คัดลอก Code.gs</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>
                สร้าง Google Sheet ใหม่ (แนะนำใช้บัญชี <strong>@gmail.com</strong> หากบัญชีสถานศึกษาจำกัดสิทธิ์)
                แล้วเปิดเมนู <strong>ส่วนขยาย (Extensions) &gt; Apps Script</strong>
              </li>
              <li>กดปุ่ม <strong>คัดลอก Code.gs</strong> ด้านบนไปวางแทนโค้ดเดิมทั้งหมด แล้วกดบันทึก (Ctrl+S)</li>
              <li>
                กดปุ่ม <strong>การทำให้ใช้งานได้ (Deploy) &gt; รายการใหม่ (New deployment)</strong>
                เลือกประเภท <strong>เว็บแอป (Web app)</strong>
              </li>
              <li>
                ตรงหัวข้อผู้มีสิทธิ์เข้าถึง (Who has access) เลือกเป็น <strong>ทุกคน (Anyone)</strong>
                กด Deploy และกดอนุญาตสิทธิ์ (Authorize access) จากนั้นคัดลอก <strong>Web app URL</strong> ที่ลงท้ายด้วย{' '}
                <span className="font-mono">/exec</span> มาวางด้านล่าง
              </li>
              <li>
                เมื่อเชื่อมต่อสำเร็จ ข้อมูลจะแสดงในแท็บด้านล่างชื่อ <strong className="font-mono">member</strong> และ{' '}
                <strong className="font-mono">ASSESSMENT_LOG</strong>
              </li>
            </ol>

            {showScript && (
              <pre className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 text-[11px] font-mono text-slate-100">
                {scriptCode}
              </pre>
            )}
          </div>

          <form onSubmit={handleConnect} className="space-y-3 border-t border-slate-200 pt-4">
            <label htmlFor="sheets-webhook-url" className="block text-sm font-medium text-slate-700">
              วางลิงก์ Google Apps Script Web App URL (ขึ้นต้นด้วย https://script.google.com/...)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="sheets-webhook-url"
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="flex-1 min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap"
              >
                {saving ? 'กำลังทดสอบ...' : 'ทดสอบและเชื่อมต่อ'}
              </button>
            </div>
            {!token && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <span>กรุณาเข้าสู่ระบบก่อนจึงจะบันทึกการเชื่อมต่อ Google Sheets ได้</span>
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="font-semibold text-teal-800 underline hover:text-teal-950"
                >
                  เข้าสู่ระบบทันที
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
