import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, UserPlus, LogIn, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  MemberPublic,
  PREFIX_OPTIONS,
  validateBirthDate8Digits,
  validateEmailFormat,
} from '../shared/assessment9q';
import { loginMember, registerMember } from '../services/api';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (token: string, member: MemberPublic, message?: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [email, setEmail] = useState('');
  const [prefix, setPrefix] = useState<string>(PREFIX_OPTIONS[2]);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [showBirthDate, setShowBirthDate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError('กรุณากรอกอีเมลของคุณ');
      return;
    }
    if (!validateEmailFormat(trimmedEmail)) {
      setError('รูปแบบอีเมลไม่ถูกต้อง (ตัวอย่าง: fiita@gmail.com)');
      return;
    }

    const birthCheck = validateBirthDate8Digits(birthDate);
    if (!birthCheck.valid) {
      setError(birthCheck.message || 'วันเดือนปีเกิดไม่ถูกต้อง');
      return;
    }

    if (mode === 'register') {
      if (!firstName.trim() || !lastName.trim()) {
        setError('กรุณากรอกชื่อและนามสกุลภาษาไทยให้ครบถ้วน');
        return;
      }
      if (firstName.trim().length < 2 || lastName.trim().length < 2) {
        setError('ชื่อและนามสกุลต้องมีอย่างน้อย 2 ตัวอักษร');
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginMember({
          email: trimmedEmail,
          birth_date: birthDate.trim(),
        });
        onSuccess(res.token, res.member, 'เข้าสู่ระบบสำเร็จ');
      } else {
        const res = await registerMember({
          email: trimmedEmail,
          prefix,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          birth_date: birthDate.trim(),
        });
        onSuccess(
          res.token,
          res.member,
          res.syncedToSheets
            ? 'สมัครสมาชิกสำเร็จ และบันทึกข้อมูลลง Google Sheets เรียบร้อยแล้ว'
            : 'สมัครสมาชิกสำเร็จ พร้อมใช้งานระบบประเมิน 9Q'
        );
      }
      setBirthDate('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="auth-modal-title" className="text-lg font-semibold text-slate-900">
            {mode === 'login' ? 'เข้าสู่ระบบผู้ใช้งาน' : 'สมัครสมาชิกใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-teal-600"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[40px] rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              เข้าสู่ระบบ
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[40px] rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              สมัครสมาชิก
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5" noValidate>
          {error && (
            <div
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
              role="alert"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-slate-700 mb-1.5">
              อีเมล (Email) <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                required
              />
            </div>
          </div>

          {mode === 'register' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="auth-prefix"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    คำนำหน้า <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="auth-prefix"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  >
                    {PREFIX_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="auth-firstname"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    ชื่อ (ภาษาไทย) <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="auth-firstname"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="ไม่ต้องระบุคำนำหน้า"
                    className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-lastname"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  นามสกุล (ภาษาไทย) <span className="text-red-600">*</span>
                </label>
                <input
                  id="auth-lastname"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="ระบุนามสกุล"
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  required
                />
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="auth-birthdate"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              วันเดือนปีเกิด 8 หลัก (ใช้เป็นรหัสผ่าน) <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="auth-birthdate"
                type={showBirthDate ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={8}
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="ววดดปปปป เช่น 29102534"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white pl-10 pr-11 py-2 font-mono tabular-nums text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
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
            <p className="mt-1.5 text-xs text-slate-500 flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
              <span>ระบุวัน-เดือน-ปีเกิด พ.ศ. 8 หลักติดกัน (ตัวอย่าง: 29102534)</span>
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {mode === 'login' ? (
              <>
                <LogIn className="h-4 w-4" />
                <span>{loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                <span>{loading ? 'กำลังบันทึกข้อมูล...' : 'สมัครสมาชิกและบันทึกข้อมูล'}</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
