/**
 * localStorage 封装模块
 * 提供对排教室系统数据的持久化读写
 */

const STORAGE_KEYS = {
  SCHEDULES: 'classroom_scheduler_schedules',
  CLASSROOMS: 'classroom_scheduler_classrooms',
  FIXED_CLASSROOMS: 'classroom_scheduler_fixed_classrooms',
  ASSIGNMENTS: 'classroom_scheduler_assignments',
  VERSION: 'classroom_scheduler_version',
};

const CURRENT_VERSION = 5;

/**
 * 从 localStorage 读取数据
 * @param {string} key - 存储键
 * @param {*} defaultValue - 默认值
 * @returns {*} 存储的数据或默认值
 */
function loadData(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Failed to load data for key "${key}":`, e);
    return defaultValue;
  }
}

/**
 * 向 localStorage 写入数据
 * @param {string} key - 存储键
 * @param {*} value - 要存储的数据
 */
function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Failed to save data for key "${key}":`, e);
  }
}

/**
 * 读取排课记录列表
 * @returns {Array} 排课记录数组
 */
export function loadSchedules() {
  return loadData(STORAGE_KEYS.SCHEDULES, []);
}

/**
 * 保存排课记录列表
 * @param {Array} schedules - 排课记录数组
 */
export function saveSchedules(schedules) {
  saveData(STORAGE_KEYS.SCHEDULES, schedules);
}

/**
 * 读取教室列表
 * @returns {Array<string>} 教室名称数组
 */
export function loadClassrooms() {
  return loadData(STORAGE_KEYS.CLASSROOMS, [
    'A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10', 'A11', 'A12',
    'B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09', 'B10', 'B11', 'B12',
    'C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10', 'C11',
    'D01', 'D02', 'D03', 'D04', 'D05', 'D06', 'D07', 'D08', 'D09',
    '特殊01', '特殊02', '特殊03', '特殊04', '特殊05',
  ]);
}

/**
 * 保存教室列表
 * @param {Array<string>} classrooms - 教室名称数组
 */
export function saveClassrooms(classrooms) {
  saveData(STORAGE_KEYS.CLASSROOMS, classrooms);
}

/**
 * 读取学生固定教室映射
 * @returns {Object} { 学生名: 教室名 }
 */
export function loadFixedClassrooms() {
  return loadData(STORAGE_KEYS.FIXED_CLASSROOMS, {});
}

/**
 * 保存学生固定教室映射
 * @param {Object} fixedMap - { 学生名: 教室名 }
 */
export function saveFixedClassrooms(fixedMap) {
  saveData(STORAGE_KEYS.FIXED_CLASSROOMS, fixedMap);
}

/**
 * 读取教室分配结果
 * @returns {Object} { "teacher|slot": classroomName }
 */
export function loadAssignments() {
  return loadData(STORAGE_KEYS.ASSIGNMENTS, {});
}

/**
 * 保存教室分配结果
 * @param {Object} assignments - { "teacher|slot": classroomName }
 */
export function saveAssignments(assignments) {
  saveData(STORAGE_KEYS.ASSIGNMENTS, assignments);
}

/**
 * 版本迁移：检测旧版数据并清除
 */
function checkMigration() {
  const version = loadData(STORAGE_KEYS.VERSION, 0);
  if (version < CURRENT_VERSION) {
    // v1→v2: 教室从"教室1-10"变为"A01-特殊05"
    // v2→v3: 排课记录新增subject字段，需要重新上传/加载
    // v3→v4: 时段格式统一为24小时制 HH:MM-HH:MM，旧格式数据不兼容
    // v4→v5: 新增第7时段 21:00-23:00，Excel列扩展为C-I(7列)
    Object.values(STORAGE_KEYS).forEach((key) => {
      if (key !== STORAGE_KEYS.VERSION) {
        localStorage.removeItem(key);
      }
    });
    saveData(STORAGE_KEYS.VERSION, CURRENT_VERSION);
  }
}

// 模块加载时执行迁移检查
checkMigration();
