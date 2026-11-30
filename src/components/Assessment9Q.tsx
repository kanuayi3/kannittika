import React, { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileSpreadsheet,
  History,
  Lock,
  LogIn,
  Mail,
  PhoneCall,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  AssessmentAnswers,
  AssessmentInterpretation,
  AssessmentLogRecord,
  MemberPublic,
  PREFIX_OPTIONS,
  QUESTIONS_9Q,
  SCORE_CHOICES,
  SeverityLevel,
  validateBirthDate8Digits,
  validateEmailFormat,
} from '../shared/assessment9q';
import {
  loginMember,
  registerMember,
  submitAssessment9Q,
  syncAllToSheets,
} from '../services/api';

interface Assessment9QProps {
  token: string | null;
  member: MemberPublic | null;
  onAuthSuccess: (token: string, member: MemberPublic, message?: string) => void;
  onCompleted: (record: AssessmentLogRecord) => void;
  onViewHistory: () => void;
  onOpenSheetsSetup: () => void;
}

const LEVEL_STYLES: Record<
  SeverityLevel,
  {
    bg: string;
    border: string;
    text: string;
    accentBar: string;
  }
> = {
  normal: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-900',
    accentBar: 'bg-emerald-600',
  },
  mild: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-900',
    accentBar: 'bg-amber-500',
  },
  moderate: {
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-900',
    accentBar: 'bg-orange-600',
  },
  severe: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-900',
    accentBar: 'bg-red-600',
  },
};

interface ColorTheme {
  cardBg: string;
  cardBorder: string;
  cardAnsweredBorder: string;
  numText: string;
  choiceIdle: string;
  choiceActive: string;
  choiceDescActive: string;
}

const QUESTION_PALETTES: ColorTheme[] = [
  // สีเหลือง (Yellow) - 3D Pop-up & Glow
  {
    cardBg: 'bg-amber-50/80',
    cardBorder: 'border-amber-200',
    cardAnsweredBorder: 'border-amber-400 shadow-[0_6px_24px_-6px_rgba(245,158,11,0.35)]',
    numText: 'text-amber-700',
    choiceIdle:
      'border-2 border-b-4 border-amber-300 bg-white text-slate-800 shadow-sm hover:border-amber-400 hover:bg-amber-50 hover:shadow-[0_10px_24px_-4px_rgba(245,158,11,0.45)]',
    choiceActive:
      'border-2 border-b-4 border-amber-600 bg-gradient-to-b from-amber-300 to-amber-400 text-amber-950 ring-2 ring-amber-300/80 shadow-[0_14px_30px_-4px_rgba(245,158,11,0.75)]',
    choiceDescActive: 'text-amber-900 font-semibold',
  },
  // สีชมพู (Pink) - 3D Pop-up & Glow
  {
    cardBg: 'bg-pink-50/80',
    cardBorder: 'border-pink-200',
    cardAnsweredBorder: 'border-pink-400 shadow-[0_6px_24px_-6px_rgba(236,72,153,0.35)]',
    numText: 'text-pink-700',
    choiceIdle:
      'border-2 border-b-4 border-pink-300 bg-white text-slate-800 shadow-sm hover:border-pink-400 hover:bg-pink-50 hover:shadow-[0_10px_24px_-4px_rgba(236,72,153,0.45)]',
    choiceActive:
      'border-2 border-b-4 border-pink-700 bg-gradient-to-b from-pink-500 to-pink-600 text-white ring-2 ring-pink-300/80 shadow-[0_14px_30px_-4px_rgba(236,72,153,0.75)]',
    choiceDescActive: 'text-pink-100 font-semibold',
  },
  // สีฟ้า (Blue) - 3D Pop-up & Glow
  {
    cardBg: 'bg-sky-50/80',
    cardBorder: 'border-sky-200',
    cardAnsweredBorder: 'border-sky-400 shadow-[0_6px_24px_-6px_rgba(14,165,233,0.35)]',
    numText: 'text-sky-700',
    choiceIdle:
      'border-2 border-b-4 border-sky-300 bg-white text-slate-800 shadow-sm hover:border-sky-400 hover:bg-sky-50 hover:shadow-[0_10px_24px_-4px_rgba(14,165,233,0.45)]',
    choiceActive:
      'border-2 border-b-4 border-sky-700 bg-gradient-to-b from-sky-500 to-sky-600 text-white ring-2 ring-sky-300/80 shadow-[0_14px_30px_-4px_rgba(14,165,233,0.75)]',
    choiceDescActive: 'text-sky-100 font-semibold',
  },
  // สีเขียว (Green) - 3D Pop-up & Glow
  {
    cardBg: 'bg-emerald-50/80',
    cardBorder: 'border-emerald-200',
    cardAnsweredBorder: 'border-emerald-400 shadow-[0_6px_24px_-6px_rgba(16,185,129,0.35)]',
    numText: 'text-emerald-700',
    choiceIdle:
      'border-2 border-b-4 border-emerald-300 bg-white text-slate-800 shadow-sm hover:border-emerald-400 hover:bg-emerald-50 hover:shadow-[0_10px_24px_-4px_rgba(16,185,129,0.45)]',
    choiceActive:
      'border-2 border-b-4 border-emerald-700 bg-gradient-to-b from-emerald-500 to-emerald-600 text-white ring-2 ring-emerald-300/80 shadow-[0_14px_30px_-4px_rgba(16,185,129,0.75)]',
    choiceDescActive: 'text-emerald-100 font-semibold',
  },
  // สีม่วง (Purple) - 3D Pop-up & Glow
  {
    cardBg: 'bg-purple-50/80',
    cardBorder: 'border-purple-200',
    cardAnsweredBorder: 'border-purple-400 shadow-[0_6px_24px_-6px_rgba(168,85,247,0.35)]',
    numText: 'text-purple-700',
    choiceIdle:
      'border-2 border-b-4 border-purple-300 bg-white text-slate-800 shadow-sm hover:border-purple-400 hover:bg-purple-50 hover:shadow-[0_10px_24px_-4px_rgba(168,85,247,0.45)]',
    choiceActive:
      'border-2 border-b-4 border-purple-800 bg-gradient-to-b from-purple-500 to-purple-600 text-white ring-2 ring-purple-300/80 shadow-[0_14px_30px_-4px_rgba(168,85,247,0.75)]',
    choiceDescActive: 'text-purple-100 font-semibold',
  },
];

const SCORE_CRITERIA = [
  {
    level: 'normal' as SeverityLevel,
    emoji: '😊',
    range: 'น้อยกว่า 7 คะแนน (< 7)',
    label: 'ไม่มีอาการของโรคซึมเศร้า หรือมีอาการน้อยมาก',
    cardClass: 'border-emerald-300 bg-emerald-50 text-emerald-950',
  },
  {
    level: 'mild' as SeverityLevel,
    emoji: '🙂',
    range: '7 – 12 คะแนน',
    label: 'มีอาการของโรคซึมเศร้า ระดับน้อย',
    cardClass: 'border-amber-300 bg-amber-50 text-amber-950',
  },
  {
    level: 'moderate' as SeverityLevel,
    emoji: '😟',
    range: '13 – 18 คะแนน',
    label: 'มีอาการของโรคซึมเศร้า ระดับปานกลาง',
    cardClass: 'border-orange-300 bg-orange-50 text-orange-950',
  },
  {
    level: 'severe' as SeverityLevel,
    emoji: '🆘',
    range: '19 คะแนนขึ้นไป (≥ 19)',
    label: 'มีอาการของโรคซึมเศร้า ระดับรุนแรง',
    cardClass: 'border-red-300 bg-red-50 text-red-950',
  },
];

export const Assessment9Q: React.FC<Assessment9QProps> = ({
  token,
  member,
  onAuthSuccess,
  onCompleted,
  onViewHistory,
  onOpenSheetsSetup,
}) => {
  // 3 Pages total:
  // Page 1: ลงทะเบียน / สมัครสมาชิก (และเข้าสู่ระบบ) -> ปุ่ม "เริ่มทำแบบประเมิน"
  // Page 2: ทำแบบประเมินข้อ 1–9 -> ปุ่ม "ย้อนกลับหน้าแรก" & "ส่งแบบประเมิน"
  // Page 3: ผลการประเมิน เกณฑ์คะแนน คะแนนรวม อิโมจิ คำแนะนำเร่งด่วน คำแนะนำดูแลใจ -> ปุ่ม "ทำแบบประเมินใหม่อีกครั้ง"
  const [page, setPage] = useState<1 | 2 | 3>(1);

  // Page 1 Auth Form state
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [email, setEmail] = useState('');
  const [prefix, setPrefix] = useState<string>(PREFIX_OPTIONS[2]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [showBirthDate, setShowBirthDate] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [justRegisteredMsg, setJustRegisteredMsg] = useState<string | null>(null);

  // Page 2 Assessment state
  const [answers, setAnswers] = useState<Partial<AssessmentAnswers>>({});
  const [missingIds, setMissingIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Page 3 Result state
  const [retryingSync, setRetryingSync] = useState(false);
  const [result, setResult] = useState<{
    record: AssessmentLogRecord;
    interpretation: AssessmentInterpretation;
    sheetsConnected?: boolean;
    sheetsError?: string;
  } | null>(null);

  const answeredCount = Object.keys(answers).length;
  const progressPercent = Math.round((answeredCount / QUESTIONS_9Q.length) * 100);
  const liveScore = QUESTIONS_9Q.reduce(
    (sum, q) => sum + (typeof answers[q.id] === 'number' ? Number(answers[q.id]) : 0),
    0
  );

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setAuthError('กรุณากรอกอีเมลของคุณ');
      return;
    }
    if (!validateEmailFormat(trimmedEmail)) {
      setAuthError('รูปแบบอีเมลไม่ถูกต้อง (ตัวอย่าง: fiita@gmail.com)');
      return;
    }

    const birthCheck = validateBirthDate8Digits(birthDate);
    if (!birthCheck.valid) {
      setAuthError(birthCheck.message || 'วันเดือนปีเกิดไม่ถูกต้อง');
      return;
    }

    if (authMode === 'register') {
      if (!firstName.trim() || !lastName.trim()) {
        setAuthError('กรุณากรอกชื่อและนามสกุลภาษาไทยให้ครบถ้วน');
        return;
      }
      if (firstName.trim().length < 2 || lastName.trim().length < 2) {
        setAuthError('ชื่อและนามสกุลต้องมีอย่างน้อย 2 ตัวอักษร');
        return;
      }
    }

    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        const res = await registerMember({
          email: trimmedEmail,
          prefix,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          birth_date: birthDate.trim(),
        });
        onAuthSuccess(res.token, res.member);
        setJustRegisteredMsg(
          res.syncedToSheets
            ? 'สมัครสมาชิกสำเร็จ และบันทึกข้อมูลลง Google Sheets เรียบร้อยแล้ว'
            : 'สมัครสมาชิกสำเร็จ พร้อมเริ่มทำแบบประเมินโรคซึมเศร้า 9Q'
        );
      } else {
        const res = await loginMember({
          email: trimmedEmail,
          birth_date: birthDate.trim(),
        });
        onAuthSuccess(res.token, res.member);
        setJustRegisteredMsg('เข้าสู่ระบบสำเร็จ พร้อมเริ่มทำแบบประเมินโรคซึมเศร้า 9Q');
      }
      setBirthDate('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSelect = (qId: keyof AssessmentAnswers, value: 0 | 1 | 2 | 3) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
    setMissingIds((prev) => prev.filter((id) => id !== qId));
    setError(null);
  };

  const handleRetakeAssessment = () => {
    setAnswers({});
    setMissingIds([]);
    setError(null);
    setResult(null);
    setPage(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearAnswers = () => {
    setAnswers({});
    setMissingIds([]);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token || !member) {
      setError('กรุณาลงทะเบียนหรือเข้าสู่ระบบในหน้าแรกก่อนส่งแบบประเมิน');
      setPage(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const unanswered = QUESTIONS_9Q.filter((q) => typeof answers[q.id] !== 'number').map(
      (q) => q.id
    );
    if (unanswered.length > 0) {
      setMissingIds(unanswered);
      const firstNum = QUESTIONS_9Q.find((q) => q.id === unanswered[0])?.number;
      setError(
        `คุณยังตอบแบบประเมินไม่ครบ (เหลือ ${unanswered.length} ข้อ — กรุณาตอบข้อที่ ${firstNum})`
      );
      const el = document.getElementById(`question-card-${unanswered[0]}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitAssessment9Q(token, answers as AssessmentAnswers);
      setResult(response);
      onCompleted(response.record);
      setPage(3);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกผลการประเมินได้');
    } finally {
      setSubmitting(false);
    }
  };

  const stepTabs = [
    {
      num: 1 as const,
      title: 'หน้า 1: ลงทะเบียน / สมัครสมาชิก',
      activeClass: 'border-pink-400 bg-pink-50 text-pink-950',
      dotClass: 'bg-amber-400',
    },
    {
      num: 2 as const,
      title: 'หน้า 2: ทำแบบประเมิน (ข้อ 1–9)',
      activeClass: 'border-sky-400 bg-sky-50 text-sky-950',
      dotClass: 'bg-emerald-500',
    },
    {
      num: 3 as const,
      title: 'หน้า 3: ผลการประเมินและคำแนะนำ',
      activeClass: 'border-purple-400 bg-purple-50 text-purple-950',
      dotClass: 'bg-purple-500',
    },
  ];

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      {/* 3-Page Stepper Header with 5-color Ribbon */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-amber-400 via-pink-400 via-sky-400 via-emerald-400 to-purple-500" />
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-purple-700">
                แบบประเมินโรคซึมเศร้า (9Q) · หน้า {page} จาก 3
              </div>
              <h1 className="mt-0.5 text-xl sm:text-2xl font-bold text-slate-900">
                {page === 1 && 'หน้า 1: ลงทะเบียนและระบุตัวตนผู้ทำแบบประเมิน'}
                {page === 2 && 'หน้า 2: ทำแบบประเมินโรคซึมเศร้า 9 คำถาม (ข้อ 1–9)'}
                {page === 3 && 'หน้า 3: ผลการประเมินโรคซึมเศร้าและคำแนะนำ'}
              </h1>
            </div>
            {page === 2 && (
              <div className="shrink-0 text-left sm:text-right">
                <div className="text-xs text-slate-500">ความคืบหน้า</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-purple-700">
                  {answeredCount} / {QUESTIONS_9Q.length} ข้อ
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {stepTabs.map((s) => {
              const isActive = page === s.num;
              const isDone =
                (s.num === 1 && Boolean(member)) ||
                (s.num === 2 && answeredCount === 9 && page === 3) ||
                (s.num === 3 && Boolean(result));
              const canClick =
                s.num === 1 || (s.num === 2 && Boolean(member)) || (s.num === 3 && Boolean(result));

              return (
                <button
                  key={s.num}
                  type="button"
                  disabled={!canClick}
                  onClick={() => {
                    if (canClick) {
                      setPage(s.num);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`min-h-[48px] flex items-center justify-between rounded-lg border px-3.5 py-2 text-left text-xs transition-all ${
                    isActive
                      ? `${s.activeClass} font-bold shadow-xs`
                      : isDone
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 font-medium hover:bg-emerald-50'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  } ${!canClick ? 'opacity-65 cursor-not-allowed' : ''}`}
                >
                  <span className="truncate pr-2">{s.title}</span>
                  {isDone ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        isActive ? s.dotClass : 'bg-slate-300'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ================= PAGE 1: REGISTER / LOGIN -> "เริ่มทำแบบประเมิน" ================= */}
      {page === 1 && (
        <motion.div
          key="page-1"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-5"
        >
          {member ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white border border-emerald-200 text-emerald-700">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-emerald-950">
                    {justRegisteredMsg || 'ลงทะเบียนและยืนยันตัวตนเรียบร้อยแล้ว'}
                  </h2>
                  <p className="mt-1 text-sm text-emerald-900">
                    ผู้ใช้งาน:{' '}
                    <strong>
                      {member.Prefix}
                      {member.first_name} {member.last_name}
                    </strong>{' '}
                    (<span className="font-mono">{member.Email}</span>)
                  </p>
                  <p className="mt-1 text-xs text-emerald-800">
                    ข้อมูลสมาชิกของคุณถูกบันทึกในระบบแล้ว สามารถกดปุ่มด้านล่างเพื่อเริ่มทำแบบประเมินข้อ 1–9 ได้ทันที
                  </p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setPage(2);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 via-sky-600 to-purple-600 px-7 py-3 text-base font-semibold text-white hover:opacity-95 transition-opacity"
                >
                  <span>เริ่มทำแบบประเมิน</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-pink-200 bg-white p-6 sm:p-8">
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                  }}
                  className={`min-h-[42px] rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                    authMode === 'register'
                      ? 'bg-pink-100 text-pink-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  สมัครสมาชิก (Register)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`min-h-[42px] rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
                    authMode === 'login'
                      ? 'bg-sky-100 text-sky-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  เข้าสู่ระบบ (Login)
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4" noValidate>
                {authError && (
                  <div
                    className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
                    role="alert"
                  >
                    <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="p1-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                    อีเมล (Email) <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="p1-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="example@gmail.com"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                      required
                    />
                  </div>
                </div>

                {authMode === 'register' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="p1-prefix"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        คำนำหน้า <span className="text-red-600">*</span>
                      </label>
                      <select
                        id="p1-prefix"
                        value={prefix}
                        onChange={(e) => setPrefix(e.target.value)}
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                      >
                        {PREFIX_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="p1-firstname"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        ชื่อ (ภาษาไทย) <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="p1-firstname"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="ไม่ต้องระบุคำนำหน้า"
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                        required
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="p1-lastname"
                        className="block text-sm font-medium text-slate-700 mb-1.5"
                      >
                        นามสกุล (ภาษาไทย) <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="p1-lastname"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="ระบุนามสกุล"
                        className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                        required
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="p1-birthdate"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    วันเดือนปีเกิด 8 หลัก (ใช้เป็นรหัสผ่าน) <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="p1-birthdate"
                      type={showBirthDate ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={8}
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value.replace(/\D/g, '').slice(0, 8))}
                      placeholder="ววดดปปปป เช่น 29102534"
                      className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-11 py-2 font-mono tabular-nums text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-600/20"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowBirthDate((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-500 hover:text-slate-800"
                      aria-label={showBirthDate ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                    >
                      {showBirthDate ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    ระบุวัน-เดือน-ปีเกิด พ.ศ. 8 หลักติดกัน (ตัวอย่าง: 29102534)
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-pink-600 via-purple-600 to-sky-600 px-5 py-3 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  {authMode === 'register' ? (
                    <>
                      <UserPlus className="h-4 w-4" />
                      <span>
                        {authLoading ? 'กำลังบันทึกข้อมูล...' : 'ลงทะเบียนและสมัครสมาชิก'}
                      </span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      <span>{authLoading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </motion.div>
      )}

      {/* ================= PAGE 2: QUESTIONS 1–9 + "ย้อนกลับหน้าแรก" ================= */}
      {page === 2 && (
        <motion.div
          key="page-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-5 py-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <span>
                ผู้ทำแบบประเมิน:{' '}
                <strong>
                  {member?.Prefix}
                  {member?.first_name} {member?.last_name}
                </strong>{' '}
                (<span className="font-mono">{member?.Email}</span>)
              </span>
              <span className="font-mono tabular-nums font-semibold text-sky-900">
                ตอบแล้ว {answeredCount} / 9 ข้อ ({progressPercent}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white border border-sky-200">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-pink-400 via-sky-400 via-emerald-400 to-purple-500 transition-all duration-200"
                style={{ width: `${Math.max(3, progressPercent)}%` }}
              />
            </div>
          </div>

          {error && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
              role="alert"
            >
              <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmitAssessment} className="space-y-4">
            {QUESTIONS_9Q.map((q) => {
              const selected = answers[q.id];
              const isMissing = missingIds.includes(q.id);
              const palette = QUESTION_PALETTES[(q.number - 1) % QUESTION_PALETTES.length];

              return (
                <div
                  key={q.id}
                  id={`question-card-${q.id}`}
                  className={`rounded-xl border p-5 sm:p-6 transition-colors ${
                    isMissing
                      ? 'border-red-400 bg-red-50/40'
                      : typeof selected === 'number'
                      ? `${palette.cardBg} ${palette.cardAnsweredBorder}`
                      : `${palette.cardBg} ${palette.cardBorder}`
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-semibold text-slate-900 leading-relaxed">
                      <span className={`font-mono tabular-nums font-bold mr-2 ${palette.numText}`}>
                        {String(q.number).padStart(2, '0')}.
                      </span>
                      {q.text}
                    </h2>
                    {isMissing && (
                      <span className="shrink-0 text-xs font-medium text-red-600 whitespace-nowrap">
                        ยังไม่ได้ตอบ
                      </span>
                    )}
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {SCORE_CHOICES.map((choice) => {
                      const isActive = selected === choice.value;
                      return (
                        <motion.button
                          key={choice.value}
                          type="button"
                          onClick={() => handleSelect(q.id, choice.value)}
                          initial={false}
                          animate={
                            isActive
                              ? { y: -5, scale: 1.03 }
                              : { y: 0, scale: 1 }
                          }
                          whileHover={{ y: -4, scale: 1.02 }}
                          whileTap={{ y: 2, scale: 0.97 }}
                          transition={{ type: 'spring', stiffness: 460, damping: 22 }}
                          className={`relative min-h-[58px] flex flex-col items-start justify-center rounded-xl px-4 py-3 text-left transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-purple-600 ${
                            isActive ? palette.choiceActive : palette.choiceIdle
                          }`}
                          aria-pressed={isActive}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <span className="text-sm font-bold">{choice.label}</span>
                            {isActive && (
                              <CheckCircle2 className="h-4 w-4 shrink-0 opacity-90" />
                            )}
                          </div>
                          <span
                            className={`text-xs font-mono tabular-nums mt-0.5 ${
                              isActive ? palette.choiceDescActive : 'text-slate-500'
                            }`}
                          >
                            {choice.description}
                          </span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                <span>คะแนนสะสม: </span>
                <span className="font-mono tabular-nums font-bold text-slate-900 text-base">
                  {liveScore} / 27 คะแนน
                </span>
                <span className="mx-2 text-slate-300">|</span>
                <span>ตอบแล้ว {answeredCount}/9 ข้อ</span>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>ย้อนกลับหน้าแรก</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearAnswers}
                  className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  ล้างคำตอบ
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 via-sky-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60 transition-opacity"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>{submitting ? 'กำลังคำนวณและบันทึก...' : 'ส่งแบบประเมินและดูผล'}</span>
                </button>
              </div>
            </div>
          </form>
        </motion.div>
      )}

      {/* ================= PAGE 3: RESULT, CRITERIA, EMOJI, ADVICE & RETAKE ================= */}
      {page === 3 && result && (
        <motion.div
          key="page-3"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
        >
          {(() => {
            const { record, interpretation } = result;
            const style = LEVEL_STYLES[interpretation.level];
            const scorePct = Math.min(100, Math.round((record.total_score / 27) * 100));

            return (
              <>
                {/* Main Emoji + Total Score + Level Card */}
                <div className={`rounded-xl border ${style.border} ${style.bg} p-6 sm:p-8`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div
                        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-white border border-slate-200 text-5xl shadow-xs"
                        aria-hidden="true"
                      >
                        {interpretation.emoji}
                      </div>
                      <div>
                        <div className="text-xs font-medium text-slate-600 flex flex-wrap items-center gap-2">
                          <span>ผลการประเมินโรคซึมเศร้า (9Q)</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{record.date_time}</span>
                        </div>
                        <h2 className={`mt-1 text-xl sm:text-2xl font-bold ${style.text}`}>
                          {interpretation.title}
                        </h2>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-left sm:text-right shrink-0">
                      <div className="text-xs text-slate-500">คะแนนรวมที่ได้</div>
                      <div className="mt-0.5 font-mono tabular-nums text-3xl font-bold text-slate-900">
                        {record.total_score}
                        <span className="text-base font-medium text-slate-400"> / 27</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                      <span>ระดับของคุณ: {interpretation.rangeLabel}</span>
                      <span className="font-mono tabular-nums">{scorePct}% ของคะแนนเต็ม</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-white border border-slate-200">
                      <div
                        className={`h-full transition-all duration-300 ${style.accentBar}`}
                        style={{ width: `${Math.max(4, scorePct)}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                    {interpretation.summary}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>
                      รหัสอ้างอิง: <span className="font-mono">{record.log_id}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      ผู้ประเมิน: {member?.Prefix}
                      {member?.first_name} {member?.last_name}
                    </span>
                  </div>
                </div>

                {/* เกณฑ์คะแนนทั้ง 4 ระดับ */}
                <div className="rounded-xl border border-sky-200 bg-white p-6">
                  <h3 className="text-base font-semibold text-slate-900">
                    เกณฑ์คะแนนและการแปลผลระดับอาการ (คะแนนเต็ม 27 คะแนน)
                  </h3>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SCORE_CRITERIA.map((c) => {
                      const isCurrent = c.level === interpretation.level;
                      return (
                        <div
                          key={c.level}
                          className={`rounded-lg border p-3.5 flex items-center gap-3 transition-all ${
                            isCurrent
                              ? `${c.cardClass} ring-2 ring-offset-1 ring-purple-500 font-semibold`
                              : 'border-slate-200 bg-slate-50/70 text-slate-600'
                          }`}
                        >
                          <span className="text-2xl shrink-0" aria-hidden="true">
                            {c.emoji}
                          </span>
                          <div className="min-w-0">
                            <div className="font-mono text-xs">{c.range}</div>
                            <div className="text-xs sm:text-sm leading-snug mt-0.5">{c.label}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* คำแนะนำเร่งด่วน */}
                {interpretation.urgentHotline ? (
                  <div
                    className="rounded-xl border border-red-300 bg-red-50 p-6 text-red-950"
                    role="alert"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <ShieldAlert className="h-6 w-6 shrink-0 text-red-600 mt-0.5" />
                        <div>
                          <h3 className="text-base font-bold text-red-900">
                            คำแนะนำเร่งด่วน: โปรดติดต่อผู้เชี่ยวชาญหรือสายด่วนสุขภาพจิต 1323
                          </h3>
                          <p className="mt-1 text-sm text-red-800 leading-relaxed">
                            {record.q9 > 0
                              ? 'คุณได้ระบุว่ามีความคิดทำร้ายตนเองหรือรู้สึกไม่อยากมีชีวิตอยู่ โปรดอย่าอยู่คนเดียวและพูดคุยกับผู้เชี่ยวชาญทันที'
                              : 'คะแนนรวมของคุณอยู่ในระดับปานกลางถึงรุนแรง (ตั้งแต่ 13 คะแนนขึ้นไป) แนะนำให้ปรึกษาผู้เชี่ยวชาญด้านสุขภาพจิต'}
                          </p>
                        </div>
                      </div>
                      <a
                        href="tel:1323"
                        className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 transition-colors whitespace-nowrap"
                      >
                        <PhoneCall className="h-4 w-4" />
                        <span>โทรสายด่วน 1323</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <PhoneCall className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                      <div className="text-sm text-amber-950">
                        <div className="font-semibold">ช่องทางขอคำปรึกษาเร่งด่วนเมื่อรู้สึกไม่สบายใจ</div>
                        <p className="text-xs text-amber-900 mt-0.5">
                          หากรู้สึกเครียดมาก นอนไม่หลับ หรือต้องการมีคนรับฟัง สามารถโทรปรึกษาสายด่วนสุขภาพจิต 1323 ได้ฟรีตลอด 24 ชั่วโมง
                        </p>
                      </div>
                    </div>
                    <a
                      href="tel:1323"
                      className="min-h-[40px] shrink-0 inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      <span>สายด่วน 1323</span>
                    </a>
                  </div>
                )}

                {/* คำแนะนำการดูแลสุขภาพใจเบื้องต้น */}
                <div className="rounded-xl border border-purple-200 bg-white p-6">
                  <h3 className="text-base font-semibold text-slate-900">
                    คำแนะนำการดูแลสุขภาพใจเบื้องต้นตามผลการประเมิน
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {interpretation.recommendations.map((rec, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed"
                      >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-1" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* สถานะการบันทึกลง Google Sheets */}
                {record.synced_to_sheets ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-5 py-4 flex items-center gap-3 text-sm text-emerald-950">
                    <FileSpreadsheet className="h-5 w-5 shrink-0 text-emerald-700" />
                    <div>
                      <div className="font-semibold">บันทึกลง Google Sheets อัตโนมัติเรียบร้อยแล้ว</div>
                      <div className="text-xs text-emerald-800">
                        ส่งข้อมูลเข้าสู่แท็บ <span className="font-mono">ASSESSMENT_LOG</span> และ{' '}
                        <span className="font-mono">member</span> แล้ว
                      </div>
                    </div>
                  </div>
                ) : result.sheetsConnected ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 text-sm text-amber-950">
                      <FileSpreadsheet className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          บันทึกในระบบแล้ว แต่ส่งเข้า Google Sheets ไม่สำเร็จ
                        </div>
                        <div className="text-xs text-amber-800">
                          {result.sheetsError || 'เกิดข้อผิดพลาดชั่วคราวระหว่างซิงค์ Google Sheets'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={retryingSync}
                      onClick={async () => {
                        if (!token) return;
                        setRetryingSync(true);
                        try {
                          await syncAllToSheets(token);
                          setResult((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  record: { ...prev.record, synced_to_sheets: true },
                                  sheetsError: undefined,
                                }
                              : prev
                          );
                        } catch (err) {
                          setResult((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  sheetsError:
                                    err instanceof Error ? err.message : 'ซิงค์ข้อมูลไม่สำเร็จ',
                                }
                              : prev
                          );
                        } finally {
                          setRetryingSync(false);
                        }
                      }}
                      className="min-h-[40px] shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${retryingSync ? 'animate-spin' : ''}`} />
                      <span>{retryingSync ? 'กำลังซิงค์...' : 'ซิงค์ลง Google Sheets อีกครั้ง'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 text-sm text-sky-950">
                      <FileSpreadsheet className="h-5 w-5 shrink-0 text-sky-700 mt-0.5" />
                      <div>
                        <div className="font-semibold">
                          ยังไม่ได้เชื่อม Google Sheets — เชื่อมต่อครั้งเดียวเพื่อบันทึกอัตโนมัติ
                        </div>
                        <div className="text-xs text-sky-800">
                          วาง Web App URL ของ Apps Script ในเมนูตั้งค่า เพื่อส่งผลประเมินนี้เข้า Google Sheet ทันที
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenSheetsSetup}
                      className="min-h-[40px] shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 whitespace-nowrap"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>เชื่อมต่อ Google Sheets</span>
                    </button>
                  </div>
                )}

                {/* ปุ่มล่างสุดของหน้าที่ 3 */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleRetakeAssessment}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg border border-purple-300 bg-purple-50 px-6 py-2.5 text-sm font-semibold text-purple-900 hover:bg-purple-100 transition-colors"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>ทำแบบประเมินใหม่อีกครั้ง</span>
                  </button>

                  <button
                    type="button"
                    onClick={onViewHistory}
                    className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-emerald-600 via-sky-600 to-purple-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-95 transition-opacity"
                  >
                    <History className="h-4 w-4" />
                    <span>ดูประวัติการประเมินของฉัน</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            );
          })()}
        </motion.div>
      )}
    </section>
  );
};
