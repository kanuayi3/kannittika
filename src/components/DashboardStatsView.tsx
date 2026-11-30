import React, { useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  FileSpreadsheet,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { DashboardStats, SeverityLevel } from '../shared/assessment9q';
import { fetchDashboardStats } from '../services/api';

interface DashboardStatsViewProps {
  onStartAssessment: () => void;
  onOpenSheetsSetup: () => void;
}

const LEVEL_CONFIG: Array<{
  key: SeverityLevel;
  label: string;
  range: string;
  color: string;
  barClass: string;
}> = [
  {
    key: 'normal',
    label: 'ไม่มีอาการ / น้อยมาก',
    range: '< 7 คะแนน',
    color: '#16a34a',
    barClass: 'bg-emerald-600',
  },
  {
    key: 'mild',
    label: 'ระดับน้อย',
    range: '7–12 คะแนน',
    color: '#d97706',
    barClass: 'bg-amber-500',
  },
  {
    key: 'moderate',
    label: 'ระดับปานกลาง',
    range: '13–18 คะแนน',
    color: '#ea580c',
    barClass: 'bg-orange-600',
  },
  {
    key: 'severe',
    label: 'ระดับรุนแรง',
    range: '≥ 19 คะแนน',
    color: '#dc2626',
    barClass: 'bg-red-600',
  },
];

export const DashboardStatsView: React.FC<DashboardStatsViewProps> = ({
  onStartAssessment,
  onOpenSheetsSetup,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดสถิติได้');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading && !stats) {
    return (
      <section className="mx-auto max-w-6xl space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-slate-200 bg-white p-5 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-xl border border-slate-200 bg-white p-6 animate-pulse" />
      </section>
    );
  }

  if (error || !stats) {
    return (
      <section className="mx-auto max-w-4xl rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-sm text-red-800">{error || 'ไม่พบข้อมูลสถิติ'}</p>
        <button
          type="button"
          onClick={loadStats}
          className="mt-3 min-h-[40px] rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
        >
          ลองโหลดใหม่
        </button>
      </section>
    );
  }

  const riskPercent =
    stats.totalAssessments > 0
      ? Math.round((stats.riskAlertCount / stats.totalAssessments) * 100)
      : 0;

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Dashboard สถิติการเข้าประเมินโรคซึมเศร้า (9Q)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            สรุปข้อมูลภาพรวมแบบไม่ระบุตัวตน เพื่อรักษาความลับข้อมูลสุขภาพส่วนบุคคลของผู้ใช้งานทุกคน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSheetsSetup}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            <span>
              {stats.sheetsConnected ? 'เชื่อมต่อ Google Sheets แล้ว' : 'เชื่อมต่อ Google Sheets'}
            </span>
          </button>
          <button
            type="button"
            onClick={loadStats}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>อัปเดตข้อมูล</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>สมาชิกที่ลงทะเบียน</span>
            <Users className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {stats.totalMembers}
          </div>
          <div className="mt-1 text-xs text-slate-500">บัญชีในตาราง member</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>จำนวนครั้งที่ประเมิน</span>
            <Activity className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {stats.totalAssessments}
          </div>
          <div className="mt-1 text-xs text-slate-500">รายการใน ASSESSMENT_LOG</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>คะแนนเฉลี่ย 9Q</span>
            <BarChart3 className="h-4 w-4 text-teal-700" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {stats.averageScore.toFixed(1)}
            <span className="text-sm font-normal text-slate-400"> / 27</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">ค่าเฉลี่ยรวมทุกรายการ</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>กลุ่มเฝ้าระวังสายด่วน 1323</span>
            <ShieldAlert className="h-4 w-4 text-red-600" />
          </div>
          <div className="mt-2 font-mono tabular-nums text-3xl font-bold text-slate-900">
            {stats.riskAlertCount}
            <span className="ml-2 text-sm font-medium text-red-600">({riskPercent}%)</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">คะแนน ≥ 13 หรือข้อ 9 &gt; 0</div>
        </div>
      </div>

      {stats.totalAssessments === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <BarChart3 className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">
            ยังไม่มีข้อมูลสถิติการประเมินในระบบ
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            กราฟการกระจายระดับความรุนแรงและค่าเฉลี่ยรายข้อจะแสดงผลทันทีเมื่อมีการทำแบบประเมิน 9Q ครั้งแรก
          </p>
          <button
            type="button"
            onClick={onStartAssessment}
            className="mt-5 min-h-[44px] inline-flex items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            <span>เริ่มทำแบบประเมิน 9Q</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Distribution across 4 levels */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">
              สัดส่วนผลการประเมินแยกตาม 4 ระดับความรุนแรง
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              จำแนกตามเกณฑ์มาตรฐานแบบประเมิน 9Q (คะแนนเต็ม 27)
            </p>

            <div className="mt-6 space-y-4">
              {LEVEL_CONFIG.map((cfg) => {
                const count = stats.levelCounts[cfg.key] || 0;
                const pct =
                  stats.totalAssessments > 0
                    ? Math.round((count / stats.totalAssessments) * 100)
                    : 0;
                return (
                  <div key={cfg.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div>
                        <span className="font-medium text-slate-900">{cfg.label}</span>
                        <span className="ml-2 text-xs text-slate-500 font-mono">{cfg.range}</span>
                      </div>
                      <div className="font-mono tabular-nums text-xs font-semibold text-slate-700">
                        {count} ครั้ง ({pct}%)
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${cfg.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {stats.dailyCounts.length > 0 && (
              <div className="mt-8 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  จำนวนการเข้าประเมินรายวัน (ล่าสุด)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {stats.dailyCounts.slice(-4).map((d) => (
                    <div
                      key={d.date}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div className="font-mono text-[11px] text-slate-500">{d.date}</div>
                      <div className="mt-1 font-mono tabular-nums text-sm font-bold text-slate-900">
                        {d.count} ครั้ง
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-teal-700">
                        เฉลี่ย {d.avgScore} คะแนน
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 9 Questions average */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  คะแนนเฉลี่ยรายข้อ (ข้อ 1 – ข้อ 9)
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  คะแนนเต็มข้อละ 3.00 เพื่อวิเคราะห์อาการที่พบบ่อยในกลุ่มผู้ประเมิน
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {stats.questionAverages.map((q) => {
                const pct = Math.min(100, Math.round((q.average / 3) * 100));
                return (
                  <div key={q.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-medium truncate pr-2">
                        <span className="font-mono tabular-nums text-slate-400 mr-1.5">
                          Q{q.number}
                        </span>
                        {q.shortLabel}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                        {q.average.toFixed(2)} / 3.00
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-teal-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
