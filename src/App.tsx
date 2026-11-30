import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Database,
  FileSpreadsheet,
  HeartHandshake,
  History,
  LogIn,
  LogOut,
  Menu,
  PhoneCall,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import { AssessmentLogRecord, MemberPublic } from './shared/assessment9q';
import { AuthModal } from './components/AuthModal';
import { Assessment9Q } from './components/Assessment9Q';
import { HistoryView } from './components/HistoryView';
import { DashboardStatsView } from './components/DashboardStatsView';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';

type ActiveTab = 'home' | 'assess' | 'history' | 'dashboard';

const HERO_IMAGE_SRC = '/src/assets/images/hero_mental_wellness_1796045818079.jpg';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [token, setToken] = useState<string | null>(null);
  const [member, setMember] = useState<MemberPublic | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 5000);
  };

  const openAuthModal = (mode: 'login' | 'register') => {
    setAuthInitialMode(mode);
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleAuthSuccess = (newToken: string, newMember: MemberPublic, message?: string) => {
    setToken(newToken);
    setMember(newMember);
    if (message) showToast(message);
  };

  const handleLogout = () => {
    setToken(null);
    setMember(null);
    setMobileMenuOpen(false);
    showToast('ออกจากระบบเรียบร้อยแล้ว');
  };

  const handleAssessmentCompleted = (_record: AssessmentLogRecord) => {
    setDashboardRefreshKey((k) => k + 1);
  };

  const navigateTo = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'home', label: 'หน้าแรก' },
    { id: 'assess', label: 'ทำแบบประเมิน' },
    { id: 'history', label: 'ประวัติของฉัน' },
    { id: 'dashboard', label: 'Dashboard สถิติ' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-teal-600 rounded"
          >
            MindCare 9Q
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'border-teal-700 text-teal-800 font-semibold'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action / Account control */}
          <div className="hidden md:flex items-center gap-3 shrink-0">
            {member ? (
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-slate-700 max-w-[180px] truncate">
                  {member.Prefix}
                  {member.first_name} {member.last_name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>เข้าสู่ระบบ</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full min-h-[44px] flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium text-left ${
                    isActive
                      ? 'bg-teal-50 text-teal-900 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}

            <div className="pt-2 border-t border-slate-200 space-y-2">
              {member ? (
                <>
                  <div className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-600">
                    <User className="h-4 w-4 text-teal-700" />
                    <span className="font-medium text-slate-900">
                      {member.Prefix}
                      {member.first_name} {member.last_name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>ออกจากระบบ</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800"
                  >
                    เข้าสู่ระบบ
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="min-h-[44px] rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white"
                  >
                    สมัครสมาชิก
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-4">
          <div
            className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900"
            role="status"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
              <span>{toast}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-teal-700 hover:text-teal-950 p-1"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'home' && (
          <div className="space-y-6">
            {/* Hero section */}
            <section className="mx-auto max-w-3xl">
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>แบบประเมินสุขภาพใจ 9Q</span>
                  <span aria-hidden="true">·</span>
                  <span>มาตรฐานกรมสุขภาพจิต</span>
                  <span aria-hidden="true">·</span>
                  <span>เชื่อมต่อ Google Sheets</span>
                </div>

                <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
                  ดูแลใจของคุณตั้งแต่วันนี้ ด้วยแบบประเมินโรคซึมเศร้า 9Q
                </h1>

                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                  คัดกรองภาวะซึมเศร้าในช่วง 2 สัปดาห์ที่ผ่านมาครบทั้ง 9 คำถาม
                  คำนวณผลคะแนนและแปลผลอัตโนมัติใน 4 ระดับ พร้อมคำแนะนำเบื้องต้น
                </p>
              </div>
            </section>

            <Assessment9Q
              token={token}
              member={member}
              onAuthSuccess={handleAuthSuccess}
              onCompleted={handleAssessmentCompleted}
              onViewHistory={() => navigateTo('history')}
              onOpenSheetsSetup={() => setSheetsModalOpen(true)}
            />
          </div>
        )}

        {activeTab === 'assess' && (
          <Assessment9Q
            token={token}
            member={member}
            onAuthSuccess={handleAuthSuccess}
            onCompleted={handleAssessmentCompleted}
            onViewHistory={() => navigateTo('history')}
            onOpenSheetsSetup={() => setSheetsModalOpen(true)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            token={token}
            member={member}
            onAuthenticated={(newToken, newMember) => {
              setToken(newToken);
              setMember(newMember);
            }}
            onStartAssessment={() => navigateTo('assess')}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardStatsView
            key={dashboardRefreshKey}
            onStartAssessment={() => navigateTo('assess')}
            onOpenSheetsSetup={() => setSheetsModalOpen(true)}
          />
        )}
      </main>

      {/* Footer with Required Student Names & IDs */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-slate-600">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900">
              พัฒนาโดย 68208103047 อาฟีตา ดีซอย และ 68208103001 กนิษฐิกา สิทธิยะ
            </div>
            <div className="text-slate-500">
              ระบบประเมินโรคซึมเศร้า (9Q) · อ้างอิงเกณฑ์ประเมินมาตรฐานจากแบบประเมินสุขภาพใจ 9 คำถาม
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="tel:1323"
              className="inline-flex items-center gap-1.5 font-semibold text-red-700 hover:underline"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>สายด่วนสุขภาพจิต 1323 (24 ชม.)</span>
            </a>
            <button
              type="button"
              onClick={() => setSheetsModalOpen(true)}
              className="inline-flex items-center gap-1.5 font-medium text-teal-700 hover:underline"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>การเชื่อมต่อ Google Sheets</span>
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <GoogleSheetsModal
        isOpen={sheetsModalOpen}
        token={token}
        onClose={() => setSheetsModalOpen(false)}
        onRequireAuth={() => {
          setSheetsModalOpen(false);
          openAuthModal('login');
        }}
        onStatusChanged={() => setDashboardRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
