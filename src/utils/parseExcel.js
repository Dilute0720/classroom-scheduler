/**
 * Excel 解析模块
 * 负责将上传的 .xlsx 排课表解析为结构化数据
 */
import * as XLSX from 'xlsx';

/** 标准时段列表，对应 C-I 列（索引 2-8），统一24小时制 HH:MM-HH:MM 格式 */
export const TIME_SLOTS = ['08:00-10:00', '10:00-12:00', '12:30-13:30', '14:00-16:00', '16:00-18:00', '18:30-20:30', '21:00-23:00'];

/**
 * 将 Excel 中可能出现的各种时段格式标准化为统一格式
 * 支持的输入格式：8-10, 8:00-10:00, 8：00-10：00, 12:30-1:30, 2-4 等
 * @param {string} raw - 原始时段文本
 * @returns {string|null} 标准化后的时段，无法识别返回 null
 */
export function normalizeSlot(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // 精确匹配已知格式 → 直接映射
  const KNOWN_SLOTS = {
    '8-10': '08:00-10:00',
    '8:00-10:00': '08:00-10:00',
    '8：00-10：00': '08:00-10:00',
    '10-12': '10:00-12:00',
    '10:00-12:00': '10:00-12:00',
    '10：00-12：00': '10:00-12:00',
    '12:30-1:30': '12:30-13:30',
    '12:30-13:30': '12:30-13:30',
    '12：30-1：30': '12:30-13:30',
    '12：30-13：30': '12:30-13:30',
    '2-4': '14:00-16:00',
    '2:00-4:00': '14:00-16:00',
    '14:00-16:00': '14:00-16:00',
    '4-6': '16:00-18:00',
    '4:00-6:00': '16:00-18:00',
    '16:00-18:00': '16:00-18:00',
    '6:30-8:30': '18:30-20:30',
    '6：30-8：30': '18:30-20:30',
    '18:30-20:30': '18:30-20:30',
    '9-11': '21:00-23:00',
    '9:00-11:00': '21:00-23:00',
    '9：00-11：00': '21:00-23:00',
    '21:00-23:00': '21:00-23:00',
  };

  if (KNOWN_SLOTS[trimmed]) return KNOWN_SLOTS[trimmed];

  // 通用解析：尝试拆分起止时间
  const parts = trimmed.split(/[-—–]/);
  if (parts.length === 2) {
    const start = parseTime(parts[0].trim());
    const end = parseTime(parts[1].trim());
    if (start && end) {
      // 如果 end < start，说明是下午时间（如 1:30 < 12:30 中的 1:30 = 13:30）
      const adjustedEnd = end <= start ? end + 12 * 60 : end;
      // 如果 start < 6:00 (360min)，很可能是下午时间（如 2:00 = 14:00）
      const adjustedStart = start < 360 ? start + 12 * 60 : start;
      return `${formatMinutes(adjustedStart)}-${formatMinutes(adjustedEnd)}`;
    }
  }

  return null;
}

/**
 * 解析时间字符串为分钟数
 * 支持：8, 8:00, 8：00, 12:30 等
 * @param {string} str - 时间字符串
 * @returns {number|null} 分钟数（从0:00起）
 */
function parseTime(str) {
  if (!str) return null;
  const s = str.replace(/：/g, ':').trim();
  // 纯数字（如 "8"）
  if (/^\d{1,2}$/.test(s)) {
    const h = parseInt(s, 10);
    return h >= 0 && h <= 23 ? h * 60 : null;
  }
  // HH:MM 格式
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m) {
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    return (h >= 0 && h <= 23 && min >= 0 && min <= 59) ? h * 60 + min : null;
  }
  return null;
}

/**
 * 分钟数格式化为 HH:MM
 * @param {number} minutes - 分钟数
 * @returns {string}
 */
function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 科目关键词列表，用于识别带科目前缀的老师名 */
const SUBJECT_KEYWORDS = [
  '政治', '语文', '数学', '英语', '物理', '化学', '生物', '历史', '地理',
];

/** 表头关键词，用于跳过表头行 */
const HEADER_KEYWORDS = ['时间', '老师', '时段'];

/**
 * 判断B列内容是否为表头行
 * @param {string} raw - 原始单元格文本
 * @returns {boolean}
 */
function isHeaderRow(raw) {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  return HEADER_KEYWORDS.some((kw) => trimmed.includes(kw));
}

/**
 * 解析老师名（B列单元格内容）
 * 去除科目前缀，提取纯老师标识
 * @param {string} raw - 原始单元格文本
 * @param {string|null} currentSubject - 当前科目上下文
 * @returns {{ teacher: string, subject: string|null }}
 */
function parseTeacherName(raw, currentSubject) {
  if (!raw || typeof raw !== 'string') return { teacher: '', subject: currentSubject };

  const trimmed = raw.trim();
  if (!trimmed) return { teacher: '', subject: currentSubject };

  // 检查是否带科目前缀，如 "政治周映雪"、"语文余882"
  for (const subject of SUBJECT_KEYWORDS) {
    if (trimmed.startsWith(subject)) {
      const teacherPart = trimmed.slice(subject.length);
      return { teacher: trimmed, subject: subject };
    }
  }

  // 不带科目前缀的老师，继承当前科目
  return { teacher: trimmed, subject: currentSubject };
}

/**
 * 解析学生单元格内容
 * 支持格式：
 * - 纯学生名：胡怡雯
 * - 文科标记：文 唐昭研
 * - 年级标记：7 卢佳希
 * - 组合标记：7 文 胡柏然
 * - 1v2格式：1v2 文\n焦子怀 焦子恒
 * - 带时间备注：16：30\n余佳欣
 * - 多学生：7许邦翰 李金颗
 * @param {string} raw - 原始单元格文本
 * @returns {Array<string>} 学生名列表
 */
function parseStudents(raw) {
  if (!raw || typeof raw !== 'string') return [];

  let text = String(raw).trim();
  if (!text) return [];

  // 处理换行：如果换行前是时间备注（如 "16：30"），则忽略备注部分
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const nonTimeLines = [];
  for (const line of lines) {
    // 匹配时间备注格式，如 "16：30"、"13：30"、"16:30"
    if (/^\d{1,2}[：:]\d{2}$/.test(line)) {
      continue; // 跳过时间备注行
    }
    nonTimeLines.push(line);
  }

  if (nonTimeLines.length === 0) return [];

  // 将所有非时间行合并处理
  const combinedText = nonTimeLines.join(' ');

  // 检查1v2格式：1v2 文 焦子怀 焦子恒
  const v2Match = combinedText.match(/^1v2\s+(.*)/);
  if (v2Match) {
    return parseStudentNames(v2Match[1]);
  }

  return parseStudentNames(combinedText);
}

/**
 * 从文本中提取学生名列表
 * 处理前缀标记（文、年级数字）并提取纯名
 * @param {string} text - 输入文本
 * @returns {Array<string>} 学生名列表
 */
function parseStudentNames(text) {
  const tokens = text.split(/\s+/).filter(Boolean);
  const students = [];
  let i = 0;

  while (i < tokens.length) {
    let token = tokens[i];

    // 跳过独立的"文"标记
    if (token === '文') {
      i++;
      continue;
    }

    // 跳过独立的年级数字（1-9）
    if (/^[1-9]$/.test(token)) {
      i++;
      continue;
    }

    // 处理年级+文科组合：如 "7文" 开头的token
    token = token.replace(/^[1-9]文?/, '');

    if (token) {
      students.push(token);
    }
    i++;
  }

  return students;
}

/**
 * 解析 Excel 文件的 ArrayBuffer
 * @param {ArrayBuffer} buffer - 文件内容
 * @returns {Array<{ teacher: string, subject: string|null, slot: string, students: string[] }>} 排课记录列表
 */
export function parseExcelFile(buffer) {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    throw new Error('Excel 文件中没有找到工作表');
  }

  // 获取工作表范围
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1');
  const schedules = [];
  let currentSubject = null;

  // 从第2行开始遍历（第1行是表头）
  for (let row = range.s.r + 1; row <= range.e.r; row++) {
    // 读取B列（老师信息），列索引1
    const cellB = sheet[XLSX.utils.encode_cell({ r: row, c: 1 })];
    const teacherRaw = cellB ? String(cellB.v) : '';

    // 跳过空行
    if (!teacherRaw.trim()) continue;

    // 跳过表头行（包含"时间"、"老师"等关键词）
    if (isHeaderRow(teacherRaw)) continue;

    // 解析老师名并更新科目上下文
    const parsed = parseTeacherName(teacherRaw, currentSubject);
    if (parsed.subject) {
      currentSubject = parsed.subject;
    }
    const teacher = parsed.teacher;

    // 遍历 C-I 列（时段），列索引 2-8
    for (let col = 2; col <= 8; col++) {
      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
      const cellValue = cell ? String(cell.v) : '';

      if (!cellValue.trim()) continue;

      // 跳过纯时间段标识（可能是表头行中的时段标签）
      if (/^\d{1,2}[-:—]\d{1,2}$/.test(cellValue.trim())) continue;

      const students = parseStudents(cellValue);
      if (students.length === 0) continue;

      // 标准化时段：C-I列对应7个时段，同时支持从单元格内容解析
      const standardSlot = TIME_SLOTS[col - 2] || normalizeSlot(cellValue.trim());
      if (!standardSlot) continue;

      schedules.push({
        teacher: teacher,
        subject: currentSubject,
        slot: standardSlot,
        students: students,
      });
    }
  }

  return schedules;
}

/**
 * 内置示例数据（从参考数据中提取）
 * @returns {Array<{ teacher: string, subject: string|null, slot: string, students: string[] }>}
 */
export function getSampleData() {
  return [
    // 政治
    { teacher: '政治周映雪', subject: '政治', slot: '14:00-16:00', students: ['胡怡雯'] },
    { teacher: '政治周映雪', subject: '政治', slot: '16:00-18:00', students: ['黎恩佑'] },
    { teacher: '政治周映雪', subject: '政治', slot: '18:30-20:30', students: ['7 卢佳希'] },
    { teacher: '周016', subject: '政治', slot: '18:30-20:30', students: ['7 唐菲灿'] },
    // 政治/语文过渡区 - 何锐在政治和语文之间，按位置归入政治
    { teacher: '尹746', subject: '政治', slot: '08:00-10:00', students: ['黄艺贝'] },
    { teacher: '尹746', subject: '政治', slot: '10:00-12:00', students: ['陈昶玮'] },
    { teacher: '李876', subject: '政治', slot: '08:00-10:00', students: ['左昌奇'] },
    { teacher: '李876', subject: '政治', slot: '10:00-12:00', students: ['江禹臣'] },
    { teacher: '何锐', subject: '政治', slot: '14:00-16:00', students: ['文 唐昭研'] },
    { teacher: '何锐', subject: '政治', slot: '16:00-18:00', students: ['文 汤博雅'] },
    // 语文
    { teacher: '语文余882', subject: '语文', slot: '16:00-18:00', students: ['余佳欣'] },
    { teacher: '肖293', subject: '语文', slot: '16:00-18:00', students: ['文 余奕衡'] },
    { teacher: '肖293', subject: '语文', slot: '18:30-20:30', students: ['7 文 胡柏然'] },
    { teacher: '王359', subject: '语文', slot: '08:00-10:00', students: ['魏琢轩'] },
    { teacher: '王359', subject: '语文', slot: '10:00-12:00', students: ['吴玥昕'] },
    { teacher: '王099', subject: '语文', slot: '14:00-16:00', students: ['蒋睿'] },
    { teacher: '石130', subject: '语文', slot: '10:00-12:00', students: ['王梓萱'] },
    { teacher: '石130', subject: '语文', slot: '14:00-16:00', students: ['李泽儒'] },
    { teacher: '石130', subject: '语文', slot: '16:00-18:00', students: ['黄艺贝'] },
    { teacher: '麻609', subject: '语文', slot: '14:00-16:00', students: ['刘家华'] },
    { teacher: '麻609', subject: '语文', slot: '16:00-18:00', students: ['文 龚厚铭'] },
    { teacher: '麻609', subject: '语文', slot: '18:30-20:30', students: ['文 李铮'] },
    { teacher: '黎078', subject: '语文', slot: '14:00-16:00', students: ['陈昶玮'] },
    // 英语
    { teacher: '英语邹529', subject: '英语', slot: '08:00-10:00', students: ['陈子豪'] },
    { teacher: '郑712', subject: '英语', slot: '14:00-16:00', students: ['文 胡柏然'] },
    { teacher: '郑712', subject: '英语', slot: '16:00-18:00', students: ['文 唐昭研'] },
    { teacher: '汪晶', subject: '英语', slot: '16:00-18:00', students: ['肖林辰熹'] },
    { teacher: '彭757', subject: '英语', slot: '16:00-18:00', students: ['钟雨时'] },
    { teacher: '林612', subject: '英语', slot: '10:00-12:00', students: ['余佳欣'] },
    { teacher: '廖823', subject: '英语', slot: '18:30-20:30', students: ['7 何静瑜'] },
    { teacher: '李雪儿', subject: '英语', slot: '14:00-16:00', students: ['文 汤博雅'] },
    { teacher: '李雪儿', subject: '英语', slot: '18:30-20:30', students: ['7 文 罗易'] },
    { teacher: '何弋', subject: '英语', slot: '16:00-18:00', students: ['廖苏影'] },
    { teacher: '何194', subject: '英语', slot: '08:00-10:00', students: ['付栎棽'] },
    { teacher: '何194', subject: '英语', slot: '14:00-16:00', students: ['刘畅'] },
    { teacher: '何194', subject: '英语', slot: '16:00-18:00', students: ['谢玉婷'] },
    // 物理
    { teacher: '物理张763', subject: '物理', slot: '18:30-20:30', students: ['罗浩文'] },
    { teacher: '叶694', subject: '物理', slot: '14:00-16:00', students: ['文 陈曦'] },
    { teacher: '姚492', subject: '物理', slot: '14:00-16:00', students: ['文 焦子恒'] },
    { teacher: '姚492', subject: '物理', slot: '16:00-18:00', students: ['文 焦子怀'] },
    { teacher: '雷706', subject: '物理', slot: '16:00-18:00', students: ['魏琢轩'] },
    { teacher: '雷706', subject: '物理', slot: '18:30-20:30', students: ['7 蔡欣怡'] },
    { teacher: '贾153', subject: '物理', slot: '10:00-12:00', students: ['陈奥文'] },
    { teacher: '黄小涌', subject: '物理', slot: '16:00-18:00', students: ['杨丰硕'] },
    // 数学
    { teacher: '数学王迎澳', subject: '数学', slot: '10:00-12:00', students: ['王楚仪'] },
    { teacher: '数学王迎澳', subject: '数学', slot: '14:00-16:00', students: ['陈奥文'] },
    { teacher: '数学王迎澳', subject: '数学', slot: '16:00-18:00', students: ['黄楚迪'] },
    { teacher: '王914', subject: '数学', slot: '18:30-20:30', students: ['7 黄钲博'] },
    { teacher: '毛杰', subject: '数学', slot: '08:00-10:00', students: ['姜森续'] },
    { teacher: '毛杰', subject: '数学', slot: '10:00-12:00', students: ['付栎棽'] },
    { teacher: '李梦云', subject: '数学', slot: '10:00-12:00', students: ['谢玉婷'] },
    { teacher: '李梦云', subject: '数学', slot: '14:00-16:00', students: ['黎恩佑'] },
    { teacher: '李梦云', subject: '数学', slot: '16:00-18:00', students: ['江禹辰'] },
    { teacher: '李625', subject: '数学', slot: '14:00-16:00', students: ['钟雨时'] },
    { teacher: '李625', subject: '数学', slot: '16:00-18:00', students: ['蒋睿'] },
    { teacher: '赖039', subject: '数学', slot: '08:00-10:00', students: ['马祥翼'] },
    { teacher: '赖039', subject: '数学', slot: '10:00-12:00', students: ['杨丰硕'] },
    { teacher: '黄051', subject: '数学', slot: '18:30-20:30', students: ['黄婧', '王润姿'] },
    { teacher: '何546', subject: '数学', slot: '10:00-12:00', students: ['文 陈曦'] },
    { teacher: '甘鑫', subject: '数学', slot: '10:00-12:00', students: ['李泽儒'] },
    // 生物
    { teacher: '生物赵696', subject: '生物', slot: '08:00-10:00', students: ['周以俊'] },
    { teacher: '生物赵696', subject: '生物', slot: '10:00-12:00', students: ['肖林辰熹'] },
    { teacher: '任老师', subject: '生物', slot: '08:00-10:00', students: ['李泽儒'] },
    { teacher: '任老师', subject: '生物', slot: '10:00-12:00', students: ['黄玺诚'] },
    { teacher: '任老师', subject: '生物', slot: '14:00-16:00', students: ['谷首豪'] },
    { teacher: '任老师', subject: '生物', slot: '16:00-18:00', students: ['刘家华'] },
    { teacher: '任老师', subject: '生物', slot: '18:30-20:30', students: ['7许邦翰', '李金颗'] },
    { teacher: '丁423', subject: '生物', slot: '14:00-16:00', students: ['姜森续'] },
    { teacher: '丁423', subject: '生物', slot: '16:00-18:00', students: ['吴玥昕'] },
    { teacher: '丁423', subject: '生物', slot: '18:30-20:30', students: ['7龙奕燊'] },
    // 历史
    { teacher: '历史颜337', subject: '历史', slot: '08:00-10:00', students: ['姜森续'] },
    { teacher: '历史颜337', subject: '历史', slot: '10:00-12:00', students: ['陈柳瑾'] },
    { teacher: '历史颜337', subject: '历史', slot: '18:30-20:30', students: ['7 卢佳希'] },
    { teacher: '许248', subject: '历史', slot: '18:30-20:30', students: ['文 姜圯馨'] },
    { teacher: '王790', subject: '历史', slot: '16:00-18:00', students: ['左昌奇'] },
    { teacher: '王790', subject: '历史', slot: '18:30-20:30', students: ['谷慧湘'] },
    { teacher: '李254', subject: '历史', slot: '18:30-20:30', students: ['7 刘畅'] },
    { teacher: '郭613', subject: '历史', slot: '18:30-20:30', students: ['文 焦子怀', '文 焦子恒'] },
    // 化学
    { teacher: '化学朱940', subject: '化学', slot: '10:00-12:00', students: ['文 汤博雅'] },
    { teacher: '化学朱940', subject: '化学', slot: '16:00-18:00', students: ['文 陈曦'] },
    { teacher: '周倩如', subject: '化学', slot: '14:00-16:00', students: ['文 焦子怀'] },
    { teacher: '周倩如', subject: '化学', slot: '16:00-18:00', students: ['文 焦子恒'] },
    { teacher: '谢585', subject: '化学', slot: '14:00-16:00', students: ['马祥翼'] },
    { teacher: '谭705', subject: '化学', slot: '10:00-12:00', students: ['文 姜圯馨'] },
    { teacher: '彭莹', subject: '化学', slot: '10:00-12:00', students: ['魏琢轩'] },
    { teacher: '刘029', subject: '化学', slot: '10:00-12:00', students: ['文 龚厚铭'] },
    { teacher: '江390', subject: '化学', slot: '14:00-16:00', students: ['余佳欣'] },
    { teacher: '江390', subject: '化学', slot: '16:00-18:00', students: ['熊一麟'] },
    { teacher: '郭老师', subject: '化学', slot: '08:00-10:00', students: ['陈昶玮'] },
    { teacher: '郭老师', subject: '化学', slot: '10:00-12:00', students: ['廖苏影'] },
    { teacher: '郭老师', subject: '化学', slot: '14:00-16:00', students: ['周以俊'] },
    { teacher: '郭老师', subject: '化学', slot: '16:00-18:00', students: ['陈奥文'] },
    // 地理
    { teacher: '地理赵277', subject: '地理', slot: '14:00-16:00', students: ['王楚仪'] },
    { teacher: '黎140', subject: '地理', slot: '10:00-12:00', students: ['蒋睿'] },
    { teacher: '黎140', subject: '地理', slot: '14:00-16:00', students: ['黄艺贝'] },
    { teacher: '蒋883', subject: '地理', slot: '08:00-10:00', students: ['陈仕龙'] },
    { teacher: '贺849', subject: '地理', slot: '14:00-16:00', students: ['杨丰硕'] },
    { teacher: '贺849', subject: '地理', slot: '16:00-18:00', students: ['刘畅'] },
    { teacher: '曹741', subject: '地理', slot: '14:00-16:00', students: ['左昌奇'] },
    { teacher: '曹741', subject: '地理', slot: '16:00-18:00', students: ['邝天佑'] },
  ];
}
