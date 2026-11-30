import {
  AssessmentAnswers,
  AssessmentInterpretation,
  AssessmentLogRecord,
  DashboardStats,
  MemberPublic,
} from '../shared/assessment9q';

export interface AuthResponse {
  token: string;
  member: MemberPublic;
  syncedToSheets?: boolean;
}

export interface SubmitAssessmentResponse {
  record: AssessmentLogRecord;
  interpretation: AssessmentInterpretation;
  sheetsConnected?: boolean;
  sheetsError?: string;
}

export interface SheetsStatusResponse {
  connected: boolean;
  source: 'environment' | 'configured' | 'none';
  spreadsheetName: string | null;
  lastSyncedAt: string | null;
  maskedUrl: string | null;
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `เกิดข้อผิดพลาดในการเชื่อมต่อ (${res.status})`);
  }
  return data;
}

export async function registerMember(payload: {
  email: string;
  prefix: string;
  first_name: string;
  last_name: string;
  birth_date: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<AuthResponse>(res);
}

export async function loginMember(payload: {
  email: string;
  birth_date: string;
}): Promise<AuthResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<AuthResponse>(res);
}

export async function fetchCurrentMember(token: string): Promise<{ member: MemberPublic }> {
  const res = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleJson<{ member: MemberPublic }>(res);
}

export async function submitAssessment9Q(
  token: string,
  answers: AssessmentAnswers
): Promise<SubmitAssessmentResponse> {
  const res = await fetch('/api/assessments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(answers),
  });
  return handleJson<SubmitAssessmentResponse>(res);
}

export async function fetchMyAssessmentHistory(
  token: string
): Promise<{ logs: AssessmentLogRecord[] }> {
  const res = await fetch('/api/assessments/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleJson<{ logs: AssessmentLogRecord[] }>(res);
}

export async function lookupAssessmentHistory(payload: {
  email: string;
  birth_date: string;
}): Promise<{ token: string; member: MemberPublic; logs: AssessmentLogRecord[] }> {
  const res = await fetch('/api/assessments/lookup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleJson<{ token: string; member: MemberPublic; logs: AssessmentLogRecord[] }>(res);
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await fetch('/api/stats/dashboard');
  return handleJson<DashboardStats>(res);
}

export async function fetchSheetsStatus(): Promise<SheetsStatusResponse> {
  const res = await fetch('/api/sheets/status');
  return handleJson<SheetsStatusResponse>(res);
}

export async function fetchSheetsScriptTemplate(): Promise<{ code: string }> {
  const res = await fetch('/api/sheets/script');
  return handleJson<{ code: string }>(res);
}

export async function configureSheetsWebhook(
  token: string,
  webhookUrl: string
): Promise<{
  connected: boolean;
  spreadsheetName?: string;
  lastSyncedAt?: string;
  synced?: boolean;
}> {
  const res = await fetch('/api/sheets/config', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ webhookUrl }),
  });
  return handleJson(res);
}

export async function syncAllToSheets(token: string): Promise<{ ok: boolean; lastSyncedAt: string }> {
  const res = await fetch('/api/sheets/sync', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  return handleJson(res);
}

export async function downloadPersonalCsv(token: string): Promise<void> {
  const res = await fetch('/api/sheets/export/my-logs', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'ไม่สามารถส่งออกไฟล์ CSV ได้');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ASSESSMENT_LOG_personal.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
