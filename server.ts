import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  AssessmentAnswers,
  AssessmentLogRecord,
  DashboardStats,
  MemberPublic,
  PREFIX_OPTIONS,
  QUESTIONS_9Q,
  SeverityLevel,
  interpret9QScore,
  validateBirthDate8Digits,
  validateEmailFormat,
} from './src/shared/assessment9q';

interface StoredMember extends MemberPublic {
  birth_date_hash: string;
  birth_date_masked: string;
}

interface DatabaseSchema {
  members: StoredMember[];
  assessments: AssessmentLogRecord[];
  sheetsWebhookUrl?: string;
  sheetsLastSyncedAt?: string;
  sheetsName?: string;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readDb(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = { members: [], assessments: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    return {
      members: Array.isArray(parsed.members) ? parsed.members : [],
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      sheetsWebhookUrl: typeof parsed.sheetsWebhookUrl === 'string' ? parsed.sheetsWebhookUrl : undefined,
      sheetsLastSyncedAt: typeof parsed.sheetsLastSyncedAt === 'string' ? parsed.sheetsLastSyncedAt : undefined,
      sheetsName: typeof parsed.sheetsName === 'string' ? parsed.sheetsName : undefined,
    };
  } catch {
    return { members: [], assessments: [] };
  }
}

function writeDb(data: DatabaseSchema): void {
  ensureDataDir();
  const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function hashBirthDate(birthDate: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(birthDate, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyBirthDate(birthDate: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(birthDate, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function maskBirthDate(birthDate: string): string {
  if (birthDate.length !== 8) return '********';
  return `****${birthDate.slice(4)}`;
}

function toPublicMember(m: StoredMember): MemberPublic {
  return {
    member_id: m.member_id,
    Email: m.Email,
    Prefix: m.Prefix,
    first_name: m.first_name,
    last_name: m.last_name,
    created_at: m.created_at,
  };
}

function signToken(member: MemberPublic): string {
  const payload = {
    email: member.Email,
    member_id: member.member_id,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyToken(token: string): { email: string; member_id: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest();
  const providedSig = Buffer.from(sigB64, 'base64url');
  if (expectedSig.length !== providedSig.length) return null;
  if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      email?: string;
      member_id?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.member_id || !parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return { email: parsed.email, member_id: parsed.member_id };
  } catch {
    return null;
  }
}

function formatBangkokDateTime(date: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

function isAllowedAppsScriptUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'script.google.com' ||
      parsed.hostname === 'script.googleusercontent.com'
    );
  } catch {
    return false;
  }
}

function getActiveSheetsUrl(db: DatabaseSchema): string | null {
  const candidate = process.env.GOOGLE_SHEETS_WEBHOOK_URL || db.sheetsWebhookUrl || '';
  if (!candidate || !isAllowedAppsScriptUrl(candidate)) {
    return null;
  }
  return candidate.trim();
}

async function postToGoogleSheets(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; spreadsheetName?: string; error?: string }> {
  if (!isAllowedAppsScriptUrl(webhookUrl)) {
    return { ok: false, error: 'URL ไม่ใช่โดเมน Google Apps Script ที่อนุญาต' };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.url && res.url.includes('accounts.google.com')) {
      return {
        ok: false,
        error:
          'Google Apps Script ต้องการการล็อกอิน: กรุณาตั้งค่าการ Deploy เป็น "ทุกคน (Anyone)" หรือใช้บัญชี @gmail.com',
      };
    }

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const text = await res.text();
    try {
      const json = JSON.parse(text) as { ok?: boolean; spreadsheetName?: string; error?: string };
      return {
        ok: json.ok !== false,
        spreadsheetName: json.spreadsheetName,
        error: json.error,
      };
    } catch {
      return {
        ok: false,
        error:
          'ไม่ได้รับข้อมูล JSON จาก Google Apps Script (กรุณาตรวจสอบว่า Deploy เป็น Web app และตั้งสิทธิ์เข้าถึงเป็น "ทุกคน / Anyone" แล้ว)',
      };
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed' };
  }
}

async function pingGoogleSheets(
  webhookUrl: string
): Promise<{ ok: boolean; spreadsheetName?: string; error?: string }> {
  if (!isAllowedAppsScriptUrl(webhookUrl)) {
    return {
      ok: false,
      error:
        'กรุณาวางลิงก์ Web app ของ Apps Script ที่ขึ้นต้นด้วย https://script.google.com/macros/s/.../exec (ไม่ใช่ลิงก์ docs.google.com)',
    };
  }
  try {
    const url = new URL(webhookUrl);
    url.searchParams.set('action', 'ping');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.url && res.url.includes('accounts.google.com')) {
      return {
        ok: false,
        error:
          'ลิงก์นี้จำกัดสิทธิ์เข้าถึง: กรุณาตั้งค่า Deploy > Who has access เป็น "Anyone (ทุกคน)" (หากบัญชีสถาบันล็อกสิทธิ์ ให้สร้าง Sheet บนบัญชี @gmail.com)',
      };
    }

    if (!res.ok) {
      return { ok: false, error: `เชื่อมต่อไม่สำเร็จ (HTTP ${res.status})` };
    }
    const text = await res.text();
    try {
      const json = JSON.parse(text) as { ok?: boolean; spreadsheetName?: string; error?: string };
      if (json.ok === false) {
        return { ok: false, error: json.error || 'Apps Script ตอบกลับผิดพลาด' };
      }
      return { ok: true, spreadsheetName: json.spreadsheetName };
    } catch {
      return {
        ok: false,
        error:
          'ลิงก์ตอบกลับเป็นหน้า HTML ไม่ใช่ JSON กรุณาตรวจสอบว่าวางโค้ด Code.gs และ Deploy เป็น Web app สิทธิ์ "Anyone (ทุกคน)"',
      };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'ไม่สามารถติดต่อ Google Apps Script ได้',
    };
  }
}

interface AuthedRequest extends Request {
  authMember?: StoredMember;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const decoded = verifyToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    return;
  }
  const db = readDb();
  const member = db.members.find(
    (m) => m.Email.toLowerCase() === decoded.email.toLowerCase()
  );
  if (!member) {
    res.status(401).json({ error: 'ไม่พบข้อมูลผู้ใช้งานในระบบ' });
    return;
  }
  req.authMember = member;
  next();
}

function csvEscape(value: string | number): string {
  const s = String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', time: formatBangkokDateTime() });
  });

  // Register new member
  app.post('/api/auth/register', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const prefix = typeof body.prefix === 'string' ? body.prefix.trim() : '';
    const firstName = typeof body.first_name === 'string' ? body.first_name.trim() : '';
    const lastName = typeof body.last_name === 'string' ? body.last_name.trim() : '';
    const birthDate = typeof body.birth_date === 'string' ? body.birth_date.trim() : '';

    if (!rawEmail || !prefix || !firstName || !lastName || !birthDate) {
      res.status(400).json({ error: 'กรุณากรอกข้อมูลสมาชิกให้ครบทุกช่อง' });
      return;
    }

    if (!validateEmailFormat(rawEmail)) {
      res.status(400).json({ error: 'รูปแบบอีเมลไม่ถูกต้อง (เช่น somchai@gmail.com)' });
      return;
    }

    if (!PREFIX_OPTIONS.includes(prefix as (typeof PREFIX_OPTIONS)[number])) {
      res.status(400).json({ error: 'คำนำหน้าชื่อไม่ถูกต้อง' });
      return;
    }

    if (firstName.length < 2 || lastName.length < 2) {
      res.status(400).json({ error: 'กรุณากรอกชื่อและนามสกุลให้ถูกต้อง' });
      return;
    }

    const birthCheck = validateBirthDate8Digits(birthDate);
    if (!birthCheck.valid) {
      res.status(400).json({ error: birthCheck.message });
      return;
    }

    const db = readDb();
    const exists = db.members.some((m) => m.Email.toLowerCase() === rawEmail);
    if (exists) {
      res.status(409).json({
        error: 'อีเมลนี้ถูกลงทะเบียนไว้แล้ว กรุณาเข้าสู่ระบบหรือใช้อีเมลอื่น',
      });
      return;
    }

    const nextNumber = db.members.length + 1;
    const memberId = `MEM-${String(nextNumber).padStart(4, '0')}`;
    const createdAt = formatBangkokDateTime();

    const newMember: StoredMember = {
      member_id: memberId,
      Email: rawEmail,
      Prefix: prefix,
      first_name: firstName,
      last_name: lastName,
      birth_date_hash: hashBirthDate(birthDate),
      birth_date_masked: maskBirthDate(birthDate),
      created_at: createdAt,
    };

    db.members.push(newMember);
    writeDb(db);

    const publicMember = toPublicMember(newMember);
    const token = signToken(publicMember);

    // Sync to Google Sheets if configured
    let syncedToSheets = false;
    const sheetsUrl = getActiveSheetsUrl(db);
    if (sheetsUrl) {
      const syncRes = await postToGoogleSheets(sheetsUrl, {
        action: 'appendMember',
        member: {
          member_id: newMember.member_id,
          Email: newMember.Email,
          Prefix: newMember.Prefix,
          first_name: newMember.first_name,
          last_name: newMember.last_name,
          birth_date_masked: newMember.birth_date_masked,
          created_at: newMember.created_at,
        },
      });
      syncedToSheets = syncRes.ok;
      if (syncRes.ok) {
        const latestDb = readDb();
        latestDb.sheetsLastSyncedAt = formatBangkokDateTime();
        writeDb(latestDb);
      }
    }

    res.status(201).json({
      token,
      member: publicMember,
      syncedToSheets,
    });
  });

  // Login member
  app.post('/api/auth/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const birthDate = typeof body.birth_date === 'string' ? body.birth_date.trim() : '';

    if (!rawEmail || !birthDate) {
      res.status(400).json({ error: 'กรุณากรอกอีเมลและวันเดือนปีเกิด (รหัสผ่าน) ให้ครบถ้วน' });
      return;
    }

    if (!validateEmailFormat(rawEmail)) {
      res.status(400).json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' });
      return;
    }

    const db = readDb();
    const member = db.members.find((m) => m.Email.toLowerCase() === rawEmail);
    if (!member || !verifyBirthDate(birthDate, member.birth_date_hash)) {
      res.status(401).json({
        error: 'ไม่พบอีเมลนี้ในระบบ หรือวันเดือนปีเกิด (รหัสผ่าน 8 หลัก) ไม่ถูกต้อง',
      });
      return;
    }

    const publicMember = toPublicMember(member);
    const token = signToken(publicMember);
    res.json({ token, member: publicMember });
  });

  // Current authenticated user profile
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ member: toPublicMember(req.authMember!) });
  });

  // Submit 9Q Assessment (protected)
  app.post('/api/assessments', requireAuth, async (req: AuthedRequest, res) => {
    const member = req.authMember!;
    const body = req.body as Record<string, unknown>;

    const answers: Partial<AssessmentAnswers> = {};
    for (const q of QUESTIONS_9Q) {
      const val = body[q.id];
      if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 3) {
        res.status(400).json({
          error: `กรุณาเลือกคำตอบข้อที่ ${q.number} ให้ครบถ้วน (คะแนนต้องอยู่ระหว่าง 0–3)`,
        });
        return;
      }
      answers[q.id] = val;
    }

    const fullAnswers = answers as AssessmentAnswers;
    const totalScore =
      fullAnswers.q1 +
      fullAnswers.q2 +
      fullAnswers.q3 +
      fullAnswers.q4 +
      fullAnswers.q5 +
      fullAnswers.q6 +
      fullAnswers.q7 +
      fullAnswers.q8 +
      fullAnswers.q9;

    const interpretation = interpret9QScore(totalScore, fullAnswers.q9);
    const db = readDb();

    const logId = `9Q-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    const dateTime = formatBangkokDateTime();

    const record: AssessmentLogRecord = {
      log_id: logId,
      Email: member.Email,
      date_time: dateTime,
      ...fullAnswers,
      total_score: totalScore,
      result_text: interpretation.result_text,
      level: interpretation.level,
      risk_alert: interpretation.urgentHotline,
      synced_to_sheets: false,
    };

    const sheetsUrl = getActiveSheetsUrl(db);
    let sheetsError: string | undefined;
    if (sheetsUrl) {
      const syncRes = await postToGoogleSheets(sheetsUrl, {
        action: 'appendAssessment',
        member: {
          member_id: member.member_id,
          Email: member.Email,
          Prefix: member.Prefix,
          first_name: member.first_name,
          last_name: member.last_name,
          birth_date_masked: member.birth_date_masked,
          created_at: member.created_at,
        },
        assessment: record,
      });
      record.synced_to_sheets = syncRes.ok;
      if (syncRes.ok) {
        db.sheetsLastSyncedAt = formatBangkokDateTime();
        if (syncRes.spreadsheetName) {
          db.sheetsName = syncRes.spreadsheetName;
        }
      } else {
        sheetsError = syncRes.error;
      }
    }

    db.assessments.unshift(record);
    writeDb(db);

    res.status(201).json({
      record,
      interpretation,
      sheetsConnected: Boolean(sheetsUrl),
      sheetsError,
    });
  });

  // Get personal assessment history for authenticated user
  app.get('/api/assessments/me', requireAuth, (req: AuthedRequest, res) => {
    const member = req.authMember!;
    const db = readDb();
    const myLogs = db.assessments.filter(
      (a) => a.Email.toLowerCase() === member.Email.toLowerCase()
    );
    res.json({ logs: myLogs });
  });

  // Lookup personal assessment history by Email + birth_date verification
  app.post('/api/assessments/lookup', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const birthDate = typeof body.birth_date === 'string' ? body.birth_date.trim() : '';

    if (!rawEmail || !birthDate) {
      res.status(400).json({
        error: 'กรุณากรอกอีเมลและวันเดือนปีเกิด 8 หลักเพื่อยืนยันตัวตนก่อนดูประวัติ',
      });
      return;
    }

    const db = readDb();
    const member = db.members.find((m) => m.Email.toLowerCase() === rawEmail);
    if (!member || !verifyBirthDate(birthDate, member.birth_date_hash)) {
      res.status(401).json({
        error: 'อีเมลหรือวันเดือนปีเกิดไม่ถูกต้อง ไม่สามารถเข้าถึงประวัติส่วนบุคคลได้',
      });
      return;
    }

    const logs = db.assessments.filter(
      (a) => a.Email.toLowerCase() === member.Email.toLowerCase()
    );
    const publicMember = toPublicMember(member);
    const token = signToken(publicMember);

    res.json({
      token,
      member: publicMember,
      logs,
    });
  });

  // Public anonymized dashboard statistics (NO PII exposed)
  app.get('/api/stats/dashboard', (_req, res) => {
    const db = readDb();
    const assessments = db.assessments;
    const totalAssessments = assessments.length;
    const totalMembers = db.members.length;

    const levelCounts: Record<SeverityLevel, number> = {
      normal: 0,
      mild: 0,
      moderate: 0,
      severe: 0,
    };

    let sumScore = 0;
    let riskAlertCount = 0;

    const qSums: Record<string, number> = {};
    for (const q of QUESTIONS_9Q) qSums[q.id] = 0;

    const dailyMap = new Map<string, { count: number; total: number }>();

    for (const log of assessments) {
      sumScore += log.total_score;
      if (log.risk_alert) riskAlertCount += 1;
      levelCounts[log.level] = (levelCounts[log.level] || 0) + 1;

      for (const q of QUESTIONS_9Q) {
        qSums[q.id] += Number(log[q.id] || 0);
      }

      const dayKey = log.date_time.slice(0, 10);
      const prev = dailyMap.get(dayKey) || { count: 0, total: 0 };
      dailyMap.set(dayKey, {
        count: prev.count + 1,
        total: prev.total + log.total_score,
      });
    }

    const questionAverages = QUESTIONS_9Q.map((q) => ({
      id: q.id,
      number: q.number,
      shortLabel: q.shortLabel,
      average: totalAssessments > 0 ? Number((qSums[q.id] / totalAssessments).toFixed(2)) : 0,
    }));

    const dailyCounts = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, v]) => ({
        date,
        count: v.count,
        avgScore: Number((v.total / v.count).toFixed(1)),
      }));

    const stats: DashboardStats = {
      totalMembers,
      totalAssessments,
      averageScore: totalAssessments > 0 ? Number((sumScore / totalAssessments).toFixed(1)) : 0,
      riskAlertCount,
      levelCounts,
      questionAverages,
      dailyCounts,
      sheetsConnected: Boolean(getActiveSheetsUrl(db)),
    };

    res.json(stats);
  });

  // Google Sheets integration status & Apps Script template
  app.get('/api/sheets/status', (_req, res) => {
    const db = readDb();
    const activeUrl = getActiveSheetsUrl(db);
    const fromEnv = Boolean(process.env.GOOGLE_SHEETS_WEBHOOK_URL);
    res.json({
      connected: Boolean(activeUrl),
      source: fromEnv ? 'environment' : db.sheetsWebhookUrl ? 'configured' : 'none',
      spreadsheetName: db.sheetsName || null,
      lastSyncedAt: db.sheetsLastSyncedAt || null,
      maskedUrl: activeUrl ? `${activeUrl.slice(0, 38)}...${activeUrl.slice(-8)}` : null,
    });
  });

  app.get('/api/sheets/script', (_req, res) => {
    const scriptPath = path.resolve(process.cwd(), 'google-apps-script', 'Code.gs');
    if (!fs.existsSync(scriptPath)) {
      res.status(404).json({ error: 'ไม่พบไฟล์ Code.gs' });
      return;
    }
    const content = fs.readFileSync(scriptPath, 'utf8');
    res.json({ code: content });
  });

  app.post('/api/sheets/config', requireAuth, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const webhookUrl = typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : '';

    if (!webhookUrl) {
      const db = readDb();
      db.sheetsWebhookUrl = undefined;
      db.sheetsName = undefined;
      writeDb(db);
      res.json({ connected: false, message: 'ยกเลิกการเชื่อมต่อ Google Sheets แล้ว' });
      return;
    }

    if (!isAllowedAppsScriptUrl(webhookUrl)) {
      res.status(400).json({
        error: 'URL ไม่ถูกต้อง ต้องเป็นลิงก์ Google Apps Script ที่ขึ้นต้นด้วย https://script.google.com/',
      });
      return;
    }

    const ping = await pingGoogleSheets(webhookUrl);
    if (!ping.ok) {
      res.status(400).json({
        error: ping.error || 'ไม่สามารถเชื่อมต่อ Google Sheets Web App ได้ กรุณาตรวจสอบสิทธิ์ Deploy เป็น Anyone',
      });
      return;
    }

    const db = readDb();
    db.sheetsWebhookUrl = webhookUrl;
    db.sheetsName = ping.spreadsheetName || 'Google Sheets';
    writeDb(db);

    // Trigger initial sync of existing records
    const syncRes = await postToGoogleSheets(webhookUrl, {
      action: 'syncAll',
      members: db.members.map((m) => ({
        member_id: m.member_id,
        Email: m.Email,
        Prefix: m.Prefix,
        first_name: m.first_name,
        last_name: m.last_name,
        birth_date_masked: m.birth_date_masked,
        created_at: m.created_at,
      })),
      assessments: db.assessments,
    });

    if (syncRes.ok) {
      db.sheetsLastSyncedAt = formatBangkokDateTime();
      db.assessments = db.assessments.map((a) => ({ ...a, synced_to_sheets: true }));
      writeDb(db);
    }

    res.json({
      connected: true,
      spreadsheetName: db.sheetsName,
      lastSyncedAt: db.sheetsLastSyncedAt,
      synced: syncRes.ok,
    });
  });

  app.post('/api/sheets/sync', requireAuth, async (_req, res) => {
    const db = readDb();
    const webhookUrl = getActiveSheetsUrl(db);
    if (!webhookUrl) {
      res.status(400).json({ error: 'ยังไม่ได้เชื่อมต่อ Google Sheets Web App URL' });
      return;
    }
    const syncRes = await postToGoogleSheets(webhookUrl, {
      action: 'syncAll',
      members: db.members.map((m) => ({
        member_id: m.member_id,
        Email: m.Email,
        Prefix: m.Prefix,
        first_name: m.first_name,
        last_name: m.last_name,
        birth_date_masked: m.birth_date_masked,
        created_at: m.created_at,
      })),
      assessments: db.assessments,
    });

    if (!syncRes.ok) {
      res.status(502).json({ error: syncRes.error || 'ซิงค์ข้อมูลไปยัง Google Sheets ไม่สำเร็จ' });
      return;
    }

    db.sheetsLastSyncedAt = formatBangkokDateTime();
    db.assessments = db.assessments.map((a) => ({ ...a, synced_to_sheets: true }));
    writeDb(db);

    res.json({ ok: true, lastSyncedAt: db.sheetsLastSyncedAt });
  });

  // Export authenticated user's own assessment logs as UTF-8 BOM CSV for Google Sheets
  app.get('/api/sheets/export/my-logs', requireAuth, (req: AuthedRequest, res) => {
    const member = req.authMember!;
    const db = readDb();
    const myLogs = db.assessments.filter(
      (a) => a.Email.toLowerCase() === member.Email.toLowerCase()
    );

    const headers = [
      'log_id',
      'Email',
      'date_time',
      'q1',
      'q2',
      'q3',
      'q4',
      'q5',
      'q6',
      'q7',
      'q8',
      'q9',
      'total_score',
      'result_text',
    ];

    const rows = myLogs.map((l) =>
      [
        l.log_id,
        l.Email,
        l.date_time,
        l.q1,
        l.q2,
        l.q3,
        l.q4,
        l.q5,
        l.q6,
        l.q7,
        l.q8,
        l.q9,
        l.total_score,
        l.result_text,
      ]
        .map(csvEscape)
        .join(',')
    );

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="ASSESSMENT_LOG_personal.csv"');
    res.send(csvContent);
  });

  // Vite middleware in dev or static serving in prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MindCare 9Q server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
