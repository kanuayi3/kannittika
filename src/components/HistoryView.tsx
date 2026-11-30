import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  Lock,
  Mail,
  PlusCircle,
  Search,
} from 'lucide-react';
import {
  AssessmentLogRecord,
  MemberPublic,
  QUESTIONS_9Q,
  SCORE_CHOICES,
  SeverityLevel,
  interpret9QScore,
  validateBirthDate8Digits,
  validateEmailFormat,
} from '../shared/assessment9q';
import {
  downloadPersonalCsv,
  fetchMyAssessmentHistory,
  lookupAssessmentHistory,
} from '../services/api';

interface HistoryViewProps {
  token: string | null;
  member: MemberPublic | null;
  onAuthenticated: (token: string, member: MemberPublic) => void;
  onStartAssessment: () => void;
}

const LEVEL_META: Record<
  SeverityLevel,
  { label: string; emoji: string; textColor: string; bgColor: string; borderColor: string }
> = {
  normal: {
    label: 'ปกติ (< 7)',
    emoji: '😊',
    textColor: 'text-emerald-800',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
  },
  mild: {
    label: 'ระดับน้อย (7–12)',
    emoji: '🙂',
    textColor: 'text-amber-800',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
  },
  moderate: {
    label: 'ระดับปานกลาง (13–18)',
    emoji: '😟',
    textColor: 'text-orange-800',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
  },
  severe: {
    label: 'ระดับรุนแรง (≥ 19)',
    emoji: '🆘',
    textColor: 'text-red-800',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
  },
};

export const HistoryView: React.FC<HistoryViewProps> = ({
  token,
  member,
  onAuthenticated,
  onStartAssessment,
}) => {
  const [logs, setLogs] = useState<AssessmentLogRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filterLevel, setFilterLevel] = useState<'all' | SeverityLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Lookup form state when user is not logged in
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupBirthDate, setLookupBirthDate] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setLogs([]);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    fetchMyAssessmentHistory(token)
      .then((res) => {
        if (active) setLogs(res.logs);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดประวัติได้');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    const email = lookupEmail.trim().toLowerCase();
    if (!validateEmailFormat(email)) {
      setLookupError('กรุณากรอกอีเมลให้ถูกต้อง');
      return;
    }
    const birthCheck = validateBirthDate8Digits(lookupBirthDate);
    if (!birthCheck.valid) {
      setLookupError(birthCheck.message || 'กรุณากรอกวันเดือนปีเกิด 8 หลัก');
      return;
    }
    setLookupLoading(true);
    try {
      const res = await lookupAssessmentHistory({
        email,
        birth_date: lookupBirthDate.trim(),
      });
      onAuthenticated(res.token, res.member);
      setLogs(res.logs);
      setLookupBirthDate('');
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'ไม่พบข้อมูลหรือข้อมูลยืนยันไม่ถูกต้อง');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;
    try {
      await downloadPersonalCsv(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่งออก CSV ไม่สำเร็จ');
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      if (filterLevel !== 'all' && log.level !== filterLevel) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          log.log_id.toLowerCase().includes(q) ||
          log.date_time.toLowerCase().includes(q) ||
          log.result_text.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [logs, filterLevel, searchQuery]);

  const trendPoints = useMemo(() => {
    return [...logs].slice(0, 12).reverse();
  }, [logs]);

  if (!token || !member) {
    return (
      <section className="mx-auto max-w-xl">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">
            ค้นหาและเรียกดูประวัติการประเมินรายบุคคล
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            กรอกอีเมลเดิมและวันเดือนปีเกิด 8 หลัก (ววดดปปปป) ที่ใช้ลงทะเบียน เพื่อยืนยันความเป็นเจ้าของข้อมูลและเปิดดูประวัติการทำแบบประเมินย้อนหลังของคุณ
          </p>

          <form onSubmit={handleLookup} className="mt-6 space-y-4" noValidate>
            {lookupError && (
              <div
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                role="alert"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                <span>{lookupError}</span>
              </div>
            )}

            <div>
              <label htmlFor="lookup-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                อีเมล (Email)
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="lookup-email"
                  type="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="example@gmail.com"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="lookup-birthdate"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                วันเดือนปีเกิด 8 หลัก (รหัสผ่านยืนยันตัวตน)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="lookup-birthdate"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={lookupBirthDate}
                  onChange={(e) => setLookupBirthDate(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="ววดดปปปป เช่น 29102534"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 font-mono tabular-nums text-sm text-slate-900 placeholder:font-sans focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={lookupLoading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors"
            >
              <Search className="h-4 w-4" />
              <span>{lookupLoading ? 'กำลังค้นหาประวัติ...' : 'ตรวจสอบและเรียกดูประวัติ'}</span>
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            ประวัติการประเมินรายบุคคล
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
            <span>
              {member.Prefix}
              {member.first_name} {member.last_name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs">{member.Email}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-xs">
              ทั้งหมด {logs.length} ครั้ง
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {logs.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>ส่งออก CSV (Google Sheets)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartAssessment}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4" />
            <span>ทำแบบประเมินใหม่</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          role="alert"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-3">
          <div className="h-5 w-48 bg-slate-100 rounded animate-pulse" />
          <div className="h-12 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-12 w-full bg-slate-100 rounded animate-pulse" />
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <FileSpreadsheet className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            ยังไม่มีประวัติการทำแบบประเมิน 9Q
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            เมื่อคุณทำแบบประเมินครั้งแรก ผลคะแนนและคำแนะนำจะถูกบันทึกไว้ที่นี่และซิงค์ลง Google Sheets
          </p>
          <button
            type="button"
            onClick={onStartAssessment}
            className="mt-5 min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            <span>เริ่มทำแบบประเมิน 9Q ครั้งแรก</span>
          </button>
        </div>
      ) : (
        <>
          {trendPoints.length >= 2 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  แนวโน้มคะแนน 9Q ย้อนหลัง ({trendPoints.length} ครั้งล่าสุด)
                </h2>
                <span className="text-xs text-slate-500 font-mono tabular-nums">คะแนนเต็ม 27</span>
              </div>
              <div className="w-full overflow-x-auto">
                <svg
                  viewBox="0 0 640 160"
                  className="w-full min-w-[440px] h-40"
                  role="img"
                  aria-label="กราฟแนวโน้มคะแนนแบบประเมิน 9Q"
                >
                  {[0, 7, 13, 19, 27].map((tick) => {
                    const y = 135 - (tick / 27) * 115;
                    return (
                      <g key={tick}>
                        <line
                          x1="36"
                          y1={y}
                          x2="620"
                          y2={y}
                          stroke={tick === 13 ? '#fca5a5' : '#e2e8f0'}
                          strokeDasharray={tick === 13 ? '4 4' : undefined}
                        />
                        <text
                          x="28"
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-mono"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}
                  {(() => {
                    const stepX =
                      trendPoints.length > 1 ? 560 / (trendPoints.length - 1) : 0;
                    const coords = trendPoints.map((pt, i) => ({
                      x: 48 + i * stepX,
                      y: 135 - (pt.total_score / 27) * 115,
                      pt,
                    }));
                    const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
                    return (
                      <>
                        <polyline
                          fill="none"
                          stroke="#0f766e"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polyline}
                        />
                        {coords.map((c) => (
                          <g key={c.pt.log_id}>
                            <circle
                              cx={c.x}
                              cy={c.y}
                              r="5"
                              fill="#ffffff"
                              stroke="#0f766e"
                              strokeWidth="2.5"
                            />
                            <text
                              x={c.x}
                              y={c.y - 10}
                              textAnchor="middle"
                              className="fill-slate-700 text-[11px] font-mono font-semibold"
                            >
                              {c.pt.total_score}
                            </text>
                            <text
                              x={c.x}
                              y="153"
                              textAnchor="middle"
                              className="fill-slate-400 text-[9px] font-mono"
                            >
                              {c.pt.date_time.slice(5, 10)}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100">
                {(
                  [
                    { key: 'all', label: 'ทั้งหมด' },
                    { key: 'normal', label: 'ปกติ' },
                    { key: 'mild', label: 'น้อย' },
                    { key: 'moderate', label: 'ปานกลาง' },
                    { key: 'severe', label: 'รุนแรง' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilterLevel(tab.key)}
                    className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      filterLevel === tab.key
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาวันที่หรือรหัส log_id..."
                  className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
              {filteredLogs.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  ไม่พบรายการที่ตรงกับตัวกรอง
                </div>
              ) : (
                filteredLogs.map((log) => {
                  const meta = LEVEL_META[log.level];
                  const isExpanded = expandedId === log.log_id;
                  const interp = interpret9QScore(log.total_score, log.q9);

                  return (
                    <div key={log.log_id} className="bg-white">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : log.log_id)}
                        className="w-full px-4 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors"
                        aria-expanded={isExpanded}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="text-2xl shrink-0" aria-hidden="true">
                            {meta.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-900 truncate">
                              {log.result_text}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span className="font-mono tabular-nums">{log.date_time}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{log.log_id}</span>
                              {log.risk_alert && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-red-600">
                                    แนะนำสายด่วน 1323
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div className="font-mono tabular-nums text-base font-bold text-slate-900">
                              {log.total_score} / 27
                            </div>
                            <div className={`text-[11px] font-medium ${meta.textColor}`}>
                              {meta.label}
                            </div>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            {QUESTIONS_9Q.map((q) => {
                              const val = Number(log[q.id] || 0);
                              const choiceLabel =
                                SCORE_CHOICES.find((c) => c.value === val)?.label || '';
                              return (
                                <div
                                  key={q.id}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                                >
                                  <div className="text-slate-500 truncate">
                                    {q.number}. {q.shortLabel}
                                  </div>
                                  <div className="mt-1 flex items-center justify-between font-medium text-slate-900">
                                    <span>{choiceLabel}</span>
                                    <span className="font-mono tabular-nums text-teal-700">
                                      {val} คะแนน
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs text-slate-700 space-y-1.5">
                            <div className="font-semibold text-slate-900">คำแนะนำสำหรับผลลัพธ์นี้:</div>
                            {interp.recommendations.slice(0, 2).map((rec, idx) => (
                              <div key={idx}>• {rec}</div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
