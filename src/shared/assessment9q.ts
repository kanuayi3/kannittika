export interface Question9Q {
  id: 'q1' | 'q2' | 'q3' | 'q4' | 'q5' | 'q6' | 'q7' | 'q8' | 'q9';
  number: number;
  text: string;
  shortLabel: string;
}

export interface ScoreChoice {
  value: 0 | 1 | 2 | 3;
  label: string;
  description: string;
}

export type SeverityLevel = 'normal' | 'mild' | 'moderate' | 'severe';

export interface AssessmentInterpretation {
  level: SeverityLevel;
  emoji: string;
  title: string;
  result_text: string;
  rangeLabel: string;
  summary: string;
  recommendations: string[];
  urgentHotline: boolean;
}

export interface MemberPublic {
  member_id: string;
  Email: string;
  Prefix: string;
  first_name: string;
  last_name: string;
  created_at: string;
}

export interface AssessmentAnswers {
  q1: number;
  q2: number;
  q3: number;
  q4: number;
  q5: number;
  q6: number;
  q7: number;
  q8: number;
  q9: number;
}

export interface AssessmentLogRecord extends AssessmentAnswers {
  log_id: string;
  Email: string;
  date_time: string;
  total_score: number;
  result_text: string;
  level: SeverityLevel;
  risk_alert: boolean;
  synced_to_sheets?: boolean;
}

export interface DashboardStats {
  totalMembers: number;
  totalAssessments: number;
  averageScore: number;
  riskAlertCount: number;
  levelCounts: Record<SeverityLevel, number>;
  questionAverages: Array<{
    id: string;
    number: number;
    shortLabel: string;
    average: number;
  }>;
  dailyCounts: Array<{
    date: string;
    count: number;
    avgScore: number;
  }>;
  sheetsConnected: boolean;
}

export const PREFIX_OPTIONS = ['นาย', 'นาง', 'นางสาว', 'ไม่ระบุ'] as const;

export const QUESTIONS_9Q: Question9Q[] = [
  {
    id: 'q1',
    number: 1,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณรู้สึกเบื่อ ไม่สนใจอยากทำอะไร',
    shortLabel: 'เบื่อ/ไม่สนใจทำอะไร',
  },
  {
    id: 'q2',
    number: 2,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณไม่สบายใจ ซึมเศร้า ท้อแท้',
    shortLabel: 'ไม่สบายใจ/ท้อแท้',
  },
  {
    id: 'q3',
    number: 3,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณหลับยาก หรือหลับๆ ตื่นๆ หรือหลับมากไป',
    shortLabel: 'ปัญหาการนอนหลับ',
  },
  {
    id: 'q4',
    number: 4,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณเหนื่อยง่ายหรือไม่ค่อยมีแรง',
    shortLabel: 'เหนื่อยง่าย/ไม่มีแรง',
  },
  {
    id: 'q5',
    number: 5,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณเบื่ออาหารหรือกินมากเกินไป',
    shortLabel: 'เบื่ออาหาร/กินมากไป',
  },
  {
    id: 'q6',
    number: 6,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณรู้สึกไม่ดีกับตนเอง คิดว่าตัวเองล้มเหลว หรือครอบครัวผิดหวัง จริงๆ',
    shortLabel: 'รู้สึกไม่ดีกับตนเอง',
  },
  {
    id: 'q7',
    number: 7,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณสมาธิไม่ดีเวลาทำอะไร เช่น ดูโทรทัศน์ ฟังวิทยุ หรือทำงานที่ต้องใช้ความตั้งใจ',
    shortLabel: 'สมาธิไม่ดี',
  },
  {
    id: 'q8',
    number: 8,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณพูดช้า ทำอะไรช้าจนคนอื่นสังเกตเห็นได้ หรือกระสับกระส่าย ไม่สามารถอยู่นิ่งได้เหมือนที่เคยเป็น',
    shortLabel: 'พูดช้า/กระสับกระส่าย',
  },
  {
    id: 'q9',
    number: 9,
    text: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณคิดทำร้ายตนเอง หรือคิดว่าถ้าตายไปคงจะดี',
    shortLabel: 'ความคิดทำร้ายตนเอง',
  },
];

export const SCORE_CHOICES: ScoreChoice[] = [
  { value: 0, label: 'ไม่มีเลย', description: '0 คะแนน' },
  { value: 1, label: 'เป็นบางวัน', description: '1 คะแนน (1–7 วัน)' },
  { value: 2, label: 'เป็นบ่อย', description: '2 คะแนน (มากกว่า 7 วัน)' },
  { value: 3, label: 'เป็นทุกวัน', description: '3 คะแนน (แทบทุกวัน)' },
];

export function interpret9QScore(totalScore: number, q9Score: number): AssessmentInterpretation {
  const urgentHotline = totalScore >= 13 || q9Score > 0;

  if (totalScore < 7) {
    return {
      level: 'normal',
      emoji: '😊',
      title: 'ปกติ / ไม่มีอาการหรือมีอาการน้อยมาก',
      result_text: 'ไม่มีอาการของโรคซึมเศร้า หรือมีอาการน้อยมาก',
      rangeLabel: 'น้อยกว่า 7 คะแนน',
      summary:
        'สภาวะอารมณ์โดยรวมของคุณอยู่ในเกณฑ์ปกติ ยังไม่พบสัญญาณของภาวะซึมเศร้าที่น่ากังวล',
      recommendations: [
        'รักษาสมดุลการพักผ่อน นอนหลับให้เพียงพอวันละ 7–8 ชั่วโมง และรับประทานอาหารที่มีประโยชน์',
        'ออกกำลังกายสม่ำเสมอหรือทำกิจกรรมที่ชอบเพื่อช่วยผ่อนคลายความเครียดสะสม',
        'พูดคุยแลกเปลี่ยนความรู้สึกกับคนใกล้ชิดหรือเพื่อนสนิทอย่างสม่ำเสมอ',
        'หากช่วงไหนรู้สึกกดดันมาก สามารถกลับมาประเมินซ้ำได้ทุก 2 สัปดาห์',
      ],
      urgentHotline,
    };
  }

  if (totalScore <= 12) {
    return {
      level: 'mild',
      emoji: '🙂',
      title: 'มีอาการของโรคซึมเศร้า ระดับน้อย',
      result_text: 'มีอาการของโรคซึมเศร้า ระดับน้อย',
      rangeLabel: '7 – 12 คะแนน',
      summary:
        'คุณอาจเริ่มมีความเครียดหรือความเหนื่อยล้าทางอารมณ์เล็กน้อยในช่วง 2 สัปดาห์ที่ผ่านมา ควรหมั่นสังเกตตนเองและดูแลใจอย่างใกล้ชิด',
      recommendations: [
        'จัดตารางเวลาพักผ่อน ลดภาระงานหรือสิ่งที่กระตุ้นความเครียดลงชั่วคราว',
        'ฝึกการหายใจลึกๆ ทำสมาธิ หรือออกไปเดินรับแสงแดดยามเช้าเพื่อกระตุ้นสารความสุข',
        'เล่าความรู้สึกให้ครอบครัว เพื่อนที่ไว้ใจ หรืออาจารย์ที่ปรึกษาฟังเพื่อลดความอึดอัดใจ',
        'ติดตามอาการและทำแบบประเมิน 9Q ซ้ำอีกครั้งในอีก 1–2 สัปดาห์',
      ],
      urgentHotline,
    };
  }

  if (totalScore <= 18) {
    return {
      level: 'moderate',
      emoji: '😟',
      title: 'มีอาการของโรคซึมเศร้า ระดับปานกลาง',
      result_text: 'มีอาการของโรคซึมเศร้า ระดับปานกลาง',
      rangeLabel: '13 – 18 คะแนน',
      summary:
        'ระดับคะแนนบ่งชี้ว่าคุณกำลังเผชิญกับภาวะซึมเศร้าระดับปานกลาง ซึ่งอาจเริ่มส่งผลต่อการเรียน การทำงาน หรือการใช้ชีวิตประจำวัน',
      recommendations: [
        'แนะนำให้พูดคุยปรึกษากับนักจิตวิทยา แพทย์ หรือผู้เชี่ยวชาญด้านสุขภาพจิตที่โรงพยาบาลใกล้บ้าน',
        'ติดต่อสายด่วนสุขภาพจิต 1323 (ฟรี ตลอด 24 ชั่วโมง) เพื่อรับคำปรึกษาจากนักจิตวิทยา',
        'อย่าเก็บความรู้สึกไว้คนเดียว แจ้งคนในครอบครัวหรือผู้ที่ไว้ใจให้รับทราบเพื่อช่วยดูแล',
        'หลีกเลี่ยงการใช้แอลกอฮอล์หรือสารกระตุ้นเพื่อระบายความเครียด',
      ],
      urgentHotline: true,
    };
  }

  return {
    level: 'severe',
    emoji: '🆘',
    title: 'มีอาการของโรคซึมเศร้า ระดับรุนแรง',
    result_text: 'มีอาการของโรคซึมเศร้า ระดับรุนแรง',
    rangeLabel: '19 คะแนนขึ้นไป',
    summary:
      'คุณมีระดับคะแนนสูงซึ่งสะท้อนว่ากำลังเผชิญกับความทุกข์ใจอย่างมาก การได้รับการดูแลจากแพทย์หรือผู้เชี่ยวชาญโดยเร็วจะช่วยให้คุณปลอดภัยและดีขึ้นได้',
    recommendations: [
      'ควรเข้ารับการตรวจประเมินและดูแลรักษาจากจิตแพทย์หรือสถานพยาบาลโดยเร็วที่สุด',
      'โทรสายด่วนสุขภาพจิต 1323 หรือสายด่วนฉุกเฉิน 1669 ได้ทันทีตลอด 24 ชั่วโมง',
      'อยู่ใกล้ชิดกับคนในครอบครัว เพื่อน หรือผู้ที่ไว้ใจได้ และหลีกเลี่ยงการอยู่ตามลำพังเมื่อรู้สึกไม่ปลอดภัย',
      'คุณไม่จำเป็นต้องเผชิญสิ่งนี้เพียงลำพัง มีผู้เชี่ยวชาญพร้อมรับฟังและช่วยเหลือคุณเสมอ',
    ],
    urgentHotline: true,
  };
}

export function validateEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function validateBirthDate8Digits(birthDate: string): { valid: boolean; message?: string } {
  const cleaned = birthDate.trim();
  if (!/^\d{8}$/.test(cleaned)) {
    return {
      valid: false,
      message: 'กรุณากรอกวันเดือนปีเกิดเป็นตัวเลข 8 หลัก รูปแบบ ววดดปปปป (เช่น 29102534)',
    };
  }
  const day = Number(cleaned.slice(0, 2));
  const month = Number(cleaned.slice(2, 4));
  const year = Number(cleaned.slice(4, 8));

  if (month < 1 || month > 12) {
    return { valid: false, message: 'เดือนเกิดไม่ถูกต้อง (ต้องอยู่ระหว่าง 01–12)' };
  }
  const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day < 1 || day > daysInMonth[month - 1]) {
    return { valid: false, message: 'วันเกิดไม่ถูกต้องสำหรับเดือนที่ระบุ' };
  }
  const isValidThaiYear = year >= 2450 && year <= 2570;
  const isValidChristianYear = year >= 1900 && year <= 2027;
  if (!isValidThaiYear && !isValidChristianYear) {
    return { valid: false, message: 'ปีเกิดไม่ถูกต้อง (ระบุเป็น พ.ศ. เช่น 2534 หรือ ค.ศ. 4 หลัก)' };
  }
  return { valid: true };
}
