/**
 * 核心状态管理 Hook
 * 管理排课数据、教室列表、固定教室映射、教室分配等状态
 */
import { useState, useCallback, useEffect } from 'react';
import {
  loadSchedules,
  saveSchedules,
  loadClassrooms,
  saveClassrooms,
  loadFixedClassrooms,
  saveFixedClassrooms,
  loadAssignments,
  saveAssignments,
} from '../utils/storage';

/** 时段列表（按时间顺序，统一24小时制 HH:MM-HH:MM 格式） */
export const TIME_SLOTS = ['08:00-10:00', '10:00-12:00', '12:30-13:30', '14:00-16:00', '16:00-18:00', '18:30-20:30', '21:00-23:00'];

/**
 * 生成排课记录的唯一键
 * @param {string} teacher - 老师名
 * @param {string} slot - 时段
 * @returns {string} 唯一键
 */
export function scheduleKey(teacher, slot) {
  return `${teacher}|${slot}`;
}

/**
 * 核心状态管理 Hook
 */
export function useSchedule() {
  // 排课记录列表
  const [schedules, setSchedules] = useState(() => loadSchedules());
  // 教室列表
  const [classrooms, setClassrooms] = useState(() => loadClassrooms());
  // 学生固定教室映射 { 学生名: 教室名 }
  const [fixedClassrooms, setFixedClassrooms] = useState(() => loadFixedClassrooms());
  // 教室分配结果 { "teacher|slot": classroomName }
  const [assignments, setAssignments] = useState(() => loadAssignments());

  // 持久化：每次状态变化时保存到 localStorage
  useEffect(() => { saveSchedules(schedules); }, [schedules]);
  useEffect(() => { saveClassrooms(classrooms); }, [classrooms]);
  useEffect(() => { saveFixedClassrooms(fixedClassrooms); }, [fixedClassrooms]);
  useEffect(() => { saveAssignments(assignments); }, [assignments]);

  /**
   * 设置排课数据（上传Excel后调用）
   * @param {Array} newSchedules - 新的排课记录列表
   */
  const setScheduleData = useCallback((newSchedules) => {
    setSchedules(newSchedules);
    // 清空旧的分配结果（因为排课变了）
    setAssignments({});
  }, []);

  /**
   * 添加教室
   * @param {string} name - 教室名称
   */
  const addClassroom = useCallback((name) => {
    setClassrooms((prev) => {
      if (prev.includes(name)) return prev;
      return [...prev, name];
    });
  }, []);

  /**
   * 删除教室
   * @param {string} name - 教室名称
   */
  const removeClassroom = useCallback((name) => {
    setClassrooms((prev) => prev.filter((c) => c !== name));
    // 同时清除该教室的分配记录
    setAssignments((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (next[key] === name) {
          delete next[key];
        }
      }
      return next;
    });
    // 同时清除该教室的固定绑定
    setFixedClassrooms((prev) => {
      const next = { ...prev };
      for (const [student, room] of Object.entries(next)) {
        if (room === name) {
          delete next[student];
        }
      }
      return next;
    });
  }, []);

  /**
   * 设置学生固定教室
   * @param {string} student - 学生名
   * @param {string|null} classroom - 教室名，null 表示取消固定
   */
  const setFixedClassroom = useCallback((student, classroom) => {
    setFixedClassrooms((prev) => {
      const next = { ...prev };
      if (classroom === null || classroom === '') {
        delete next[student];
      } else {
        next[student] = classroom;
      }
      return next;
    });
  }, []);

  /**
   * 分配教室给某条排课记录
   * @param {string} teacher - 老师名
   * @param {string} slot - 时段
   * @param {string|null} classroom - 教室名，null 表示取消分配
   */
  const assignClassroom = useCallback((teacher, slot, classroom) => {
    const key = scheduleKey(teacher, slot);
    setAssignments((prev) => {
      const next = { ...prev };
      if (classroom === null || classroom === '') {
        delete next[key];
      } else {
        next[key] = classroom;
      }
      return next;
    });
  }, []);

  /**
   * 检测某个时段某个教室是否已被占用
   * @param {string} slot - 时段
   * @param {string} classroom - 教室名
   * @param {string} [excludeTeacher] - 排除的老师（用于编辑时排除自身）
   * @returns {{ conflict: boolean, teacher: string|null }}
   */
  const checkConflict = useCallback((slot, classroom, excludeTeacher) => {
    if (!classroom) return { conflict: false, teacher: null };
    for (const [key, room] of Object.entries(assignments)) {
      if (room === classroom) {
        const [teacher, keySlot] = key.split('|');
        if (keySlot === slot && teacher !== excludeTeacher) {
          return { conflict: true, teacher };
        }
      }
    }
    return { conflict: false, teacher: null };
  }, [assignments]);

  /**
   * 获取冲突列表
   * @returns {Array<{ teacher1: string, teacher2: string, slot: string, classroom: string }>}
   */
  const getConflicts = useCallback(() => {
    const conflicts = [];
    const slotClassroomMap = {};

    for (const [key, classroom] of Object.entries(assignments)) {
      if (!classroom) continue;
      const [teacher, slot] = key.split('|');
      const mapKey = `${slot}|${classroom}`;
      if (!slotClassroomMap[mapKey]) {
        slotClassroomMap[mapKey] = [];
      }
      slotClassroomMap[mapKey].push(teacher);
    }

    for (const [mapKey, teachers] of Object.entries(slotClassroomMap)) {
      if (teachers.length > 1) {
        const [slot, classroom] = mapKey.split('|');
        for (let i = 0; i < teachers.length; i++) {
          for (let j = i + 1; j < teachers.length; j++) {
            conflicts.push({
              teacher1: teachers[i],
              teacher2: teachers[j],
              slot,
              classroom,
            });
          }
        }
      }
    }

    return conflicts;
  }, [assignments]);

  /**
   * 判断教室是否为特殊教室
   */
  const isSpecialClassroom = (name) => name.startsWith('特殊');

  /**
   * 获取按优先级排序的教室列表（A-D优先，特殊兜底）
   */
  const getClassroomsSorted = useCallback(() => {
    const normal = classrooms.filter((c) => !isSpecialClassroom(c));
    const special = classrooms.filter((c) => isSpecialClassroom(c));
    return [...normal, ...special];
  }, [classrooms]);

  /**
   * 自动分配教室（贪心算法 + 连续性优化）
   * 按时段顺序依次分配，优先满足固定教室需求
   * A-D教室优先分配，特殊教室仅在A-D全满时使用
   * 连续上课的学生尽量保持同一教室
   */
  const autoAssign = useCallback(() => {
    const newAssignments = {};
    const occupied = {}; // { "slot|classroom": true }
    const sortedClassrooms = getClassroomsSorted();

    // 构建「学生→前一时段所在教室」映射，用于连续性优化
    // 在按时段遍历时动态维护
    const studentPrevRoom = {}; // { studentCleanName: classroom }

    for (const slot of TIME_SLOTS) {
      const slotSchedules = schedules.filter((s) => s.slot === slot);

      // 第一轮：处理有固定教室的学生
      for (const schedule of slotSchedules) {
        const key = scheduleKey(schedule.teacher, schedule.slot);
        for (const student of schedule.students) {
          const cleanName = student.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
          if (fixedClassrooms[cleanName]) {
            const preferredRoom = fixedClassrooms[cleanName];
            const occupyKey = `${slot}|${preferredRoom}`;
            if (!occupied[occupyKey]) {
              newAssignments[key] = preferredRoom;
              occupied[occupyKey] = true;
              // 更新学生当前所在教室
              for (const s of schedule.students) {
                const cn = s.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
                studentPrevRoom[cn] = preferredRoom;
              }
              break;
            }
          }
        }
      }

      // 第二轮：连续性优先分配
      // 先处理有「上一时段教室偏好」的记录
      for (const schedule of slotSchedules) {
        const key = scheduleKey(schedule.teacher, schedule.slot);
        if (newAssignments[key]) continue; // 已在第一轮分配

        // 收集学生上一时段所在教室（取交集偏好）
        const prevRooms = [];
        for (const student of schedule.students) {
          const cleanName = student.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
          if (studentPrevRoom[cleanName]) {
            prevRooms.push(studentPrevRoom[cleanName]);
          }
        }

        // 如果有上一时段偏好，优先尝试同一教室
        if (prevRooms.length > 0) {
          // 统计每个偏好教室的出现次数，选最多学生待过的
          const roomCounts = {};
          for (const room of prevRooms) {
            roomCounts[room] = (roomCounts[room] || 0) + 1;
          }
          // 按出现次数降序排列
          const preferredRooms = Object.entries(roomCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([room]) => room);

          for (const preferredRoom of preferredRooms) {
            const occupyKey = `${slot}|${preferredRoom}`;
            if (!occupied[occupyKey]) {
              newAssignments[key] = preferredRoom;
              occupied[occupyKey] = true;
              // 更新学生当前所在教室
              for (const s of schedule.students) {
                const cn = s.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
                studentPrevRoom[cn] = preferredRoom;
              }
              break;
            }
          }
          if (newAssignments[key]) continue; // 成功分配，跳过第三轮
        }

        // 第三轮：无偏好的贪心分配（A-D优先，特殊兜底）
        for (const classroom of sortedClassrooms) {
          const occupyKey = `${slot}|${classroom}`;
          if (!occupied[occupyKey]) {
            newAssignments[key] = classroom;
            occupied[occupyKey] = true;
            // 更新学生当前所在教室
            for (const s of schedule.students) {
              const cn = s.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
              studentPrevRoom[cn] = classroom;
            }
            break;
          }
        }
      }
    }

    setAssignments(newAssignments);
  }, [schedules, classrooms, fixedClassrooms, getClassroomsSorted]);

  /**
   * 清除所有分配
   */
  const clearAssignments = useCallback(() => {
    setAssignments({});
  }, []);

  /**
   * 清空所有排课数据（排课记录 + 教室分配 + 固定教室）
   */
  const clearSchedules = useCallback(() => {
    setSchedules([]);
    setAssignments({});
    setFixedClassrooms({});
  }, []);

  /**
   * 获取所有学生名列表（去重）
   * @returns {Array<string>}
   */
  const getAllStudents = useCallback(() => {
    const studentSet = new Set();
    for (const schedule of schedules) {
      for (const student of schedule.students) {
        // 提取纯学生名
        const cleanName = student.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
        if (cleanName) {
          studentSet.add(cleanName);
        }
      }
    }
    return Array.from(studentSet).sort();
  }, [schedules]);

  /**
   * 导出分配结果为二维课表格式（每行一个老师，每列一个时段）
   * 单元格内容为「学生姓名\n教室」
   * @returns {{ headers: string[], rows: Array<{ teacher: string, subject: string, cells: string[] }> }}
   */
  const exportData = useCallback(() => {
    // 按老师分组，保留出现顺序
    const teacherOrder = [];
    const teacherMap = {}; // teacher -> { subject, slots: { slot: { students, classroom } } }
    for (const schedule of schedules) {
      const t = schedule.teacher;
      if (!teacherMap[t]) {
        teacherOrder.push(t);
        teacherMap[t] = { subject: schedule.subject || '', slots: {} };
      }
      const key = scheduleKey(t, schedule.slot);
      const classroom = assignments[key] || '未分配';
      teacherMap[t].slots[schedule.slot] = {
        students: schedule.students.join('、'),
        classroom,
      };
    }

    const headers = ['老师', '科目', ...TIME_SLOTS];
    const rows = teacherOrder.map((t) => {
      const info = teacherMap[t];
      const cells = TIME_SLOTS.map((slot) => {
        const cell = info.slots[slot];
        if (!cell) return '';
        return `${cell.students}\n${cell.classroom}`;
      });
      return { teacher: t, subject: info.subject, cells };
    });

    return { headers, rows };
  }, [schedules, assignments]);

  return {
    schedules,
    classrooms,
    fixedClassrooms,
    assignments,
    setScheduleData,
    addClassroom,
    removeClassroom,
    setFixedClassroom,
    assignClassroom,
    checkConflict,
    getConflicts,
    autoAssign,
    clearAssignments,
    clearSchedules,
    getAllStudents,
    exportData,
  };
}
