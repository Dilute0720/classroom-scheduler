/**
 * 排课 + 教室分配表组件
 * 支持三种视图：按时段分组、按科目分组、完整表格视图
 */
import React, { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import {
  Box,
  Button,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Select,
  MenuItem,
  FormControl,
  Chip,
  ToggleButtonGroup,
  ToggleButton,
  Alert,
  Tooltip,
} from '@mui/material';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import DownloadIcon from '@mui/icons-material/Download';
import TableViewIcon from '@mui/icons-material/TableView';
import ViewTimelineIcon from '@mui/icons-material/ViewTimeline';
import SchoolIcon from '@mui/icons-material/School';
import { TIME_SLOTS, scheduleKey } from '../hooks/useSchedule';

/** 科目颜色映射 */
const SUBJECT_COLORS = {
  '政治': '#e53935',
  '语文': '#8e24aa',
  '数学': '#1e88e5',
  '英语': '#43a047',
  '物理': '#f4511e',
  '化学': '#d81b60',
  '生物': '#00897b',
  '历史': '#fb8c00',
  '地理': '#6d4c41',
};

function getSubjectColor(subject) {
  return SUBJECT_COLORS[subject] || '#757575';
}

/**
 * @param {{ schedules: Array, classrooms: string[], assignments: Object, fixedClassrooms: Object,
 *   onAssign: (teacher: string, slot: string, classroom: string|null) => void,
 *   onAutoAssign: () => void, onClearAssignments: () => void,
 *   onExport: () => string, checkConflict: (slot: string, classroom: string, excludeTeacher?: string) => Object }} props
 */
export default function ScheduleTable({
  schedules,
  classrooms,
  assignments,
  fixedClassrooms,
  onAssign,
  onAutoAssign,
  onClearAssignments,
  onExport,
  checkConflict,
}) {
  const [viewMode, setViewMode] = useState('slot'); // 'slot' | 'subject' | 'table'

  // 按时段分组
  const groupedBySlot = useMemo(() => {
    const groups = {};
    for (const slot of TIME_SLOTS) {
      groups[slot] = schedules.filter((s) => s.slot === slot);
    }
    return groups;
  }, [schedules]);

  // 按科目分组
  const groupedBySubject = useMemo(() => {
    const groups = {};
    for (const s of schedules) {
      const subject = s.subject || '未分类';
      if (!groups[subject]) groups[subject] = [];
      groups[subject].push(s);
    }
    // 按科目内的时段排序
    for (const subject of Object.keys(groups)) {
      groups[subject].sort((a, b) => TIME_SLOTS.indexOf(a.slot) - TIME_SLOTS.indexOf(b.slot));
    }
    return groups;
  }, [schedules]);

  // 统计分配情况
  const assignedCount = useMemo(() => {
    let count = 0;
    for (const s of schedules) {
      if (assignments[scheduleKey(s.teacher, s.slot)]) count++;
    }
    return count;
  }, [schedules, assignments]);

  const handleExport = () => {
    const { headers, rows } = onExport();

    // 构建 xlsx 数据
    const wsData = [headers];
    for (const row of rows) {
      wsData.push([row.teacher, row.subject, ...row.cells]);
    }

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // 设置列宽：老师列宽12，科目列宽8，时段列宽16
    ws['!cols'] = headers.map((_, i) => ({
      wch: i <= 1 ? (i === 0 ? 14 : 8) : 18,
    }));

    // 设置单元格自动换行
    const range = XLSX.utils.decode_range(ws['!ref']);
    for (let r = range.s.r; r <= range.e.r; r++) {
      for (let c = range.s.c; c <= range.e.c; c++) {
        const addr = XLSX.utils.encode_cell({ r, c });
        if (ws[addr]) {
          ws[addr].s = { alignment: { wrapText: true, vertical: 'top' } };
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '排课表');
    XLSX.writeFile(wb, `排教室结果_${new Date().toLocaleDateString().replace(/\//g, '-')}.xlsx`);
  };

  if (schedules.length === 0) {
    return (
      <Paper sx={{ p: 3, mb: 2, textAlign: 'center' }}>
        <Typography color="text.secondary">
          请先上传排课表或加载示例数据
        </Typography>
      </Paper>
    );
  }

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      {/* 工具栏 */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h6">
          📝 排教室 ({assignedCount}/{schedules.length} 已分配)
        </Typography>

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
          <ToggleButtonGroup
            size="small"
            value={viewMode}
            exclusive
            onChange={(_, v) => v && setViewMode(v)}
          >
            <ToggleButton value="slot">
              <ViewTimelineIcon sx={{ mr: 0.5 }} fontSize="small" />
              时段
            </ToggleButton>
            <ToggleButton value="subject">
              <SchoolIcon sx={{ mr: 0.5 }} fontSize="small" />
              科目
            </ToggleButton>
            <ToggleButton value="table">
              <TableViewIcon sx={{ mr: 0.5 }} fontSize="small" />
              表格
            </ToggleButton>
          </ToggleButtonGroup>

          <Button
            variant="contained"
            size="small"
            startIcon={<AutoFixHighIcon />}
            onClick={onAutoAssign}
            color="success"
          >
            自动分配
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<DeleteSweepIcon />}
            onClick={onClearAssignments}
            color="warning"
          >
            清除分配
          </Button>

          <Button
            variant="outlined"
            size="small"
            startIcon={<DownloadIcon />}
            onClick={handleExport}
          >
            导出xlsx
          </Button>
        </Box>
      </Box>

      {viewMode === 'slot' ? (
        <SlotView
          groupedBySlot={groupedBySlot}
          classrooms={classrooms}
          assignments={assignments}
          fixedClassrooms={fixedClassrooms}
          onAssign={onAssign}
          checkConflict={checkConflict}
        />
      ) : viewMode === 'subject' ? (
        <SubjectView
          groupedBySubject={groupedBySubject}
          classrooms={classrooms}
          assignments={assignments}
          fixedClassrooms={fixedClassrooms}
          onAssign={onAssign}
          checkConflict={checkConflict}
        />
      ) : (
        <FullTableView
          schedules={schedules}
          classrooms={classrooms}
          assignments={assignments}
          fixedClassrooms={fixedClassrooms}
          onAssign={onAssign}
          checkConflict={checkConflict}
        />
      )}
    </Paper>
  );
}

/**
 * 时段分组视图
 */
function SlotView({ groupedBySlot, classrooms, assignments, fixedClassrooms, onAssign, checkConflict }) {
  return (
    <Box>
      {TIME_SLOTS.map((slot) => {
        const items = groupedBySlot[slot] || [];
        if (items.length === 0) return null;

        return (
          <Box key={slot} sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 0.5, bgcolor: '#e3f2fd', px: 1, py: 0.5, borderRadius: 1 }}>
              ⏰ {slot}
              <Chip label={`${items.length} 条`} size="small" sx={{ ml: 1 }} />
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell width={40}>#</TableCell>
                    <TableCell width={70}>科目</TableCell>
                    <TableCell width={130}>老师</TableCell>
                    <TableCell>学生</TableCell>
                    <TableCell width={160}>教室</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((schedule, idx) => {
                    const key = scheduleKey(schedule.teacher, schedule.slot);
                    const currentClassroom = assignments[key] || '';
                    const conflict = currentClassroom
                      ? checkConflict(schedule.slot, currentClassroom, schedule.teacher)
                      : { conflict: false };

                    // 检查学生是否有固定教室
                    const fixedRoom = schedule.students.find((s) => {
                      const cleanName = s.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
                      return fixedClassrooms[cleanName];
                    });
                    const fixedRoomName = fixedRoom
                      ? fixedClassrooms[fixedRoom.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim()]
                      : null;

                    const subjectColor = getSubjectColor(schedule.subject);

                    return (
                      <TableRow key={key} sx={{
                        bgcolor: conflict.conflict ? '#fff3e0' : (currentClassroom ? '#e8f5e9' : 'inherit'),
                        borderLeft: schedule.subject ? `3px solid ${subjectColor}` : 'none',
                      }}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell>
                          {schedule.subject && (
                            <Chip label={schedule.subject} size="small" sx={{
                              height: 20,
                              fontSize: '0.7rem',
                              bgcolor: subjectColor,
                              color: '#fff',
                            }} />
                          )}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{schedule.teacher}</TableCell>
                        <TableCell>
                          {schedule.students.map((s, i) => (
                            <span key={i}>
                              {i > 0 && ', '}
                              <span style={{
                                color: s.includes('文') ? '#7b1fa2' : (s.match(/^[1-9]/) ? '#1565c0' : 'inherit'),
                                fontWeight: s.includes('文') || s.match(/^[1-9]/) ? 600 : 400,
                              }}>
                                {s}
                              </span>
                            </span>
                          ))}
                          {fixedRoomName && (
                            <Chip label={`固定:${fixedRoomName}`} size="small" color="secondary" variant="outlined" sx={{ ml: 0.5, height: 20, fontSize: '0.7rem' }} />
                          )}
                        </TableCell>
                        <TableCell>
                          <FormControl size="small" fullWidth>
                            <Select
                              value={currentClassroom}
                              onChange={(e) => onAssign(schedule.teacher, schedule.slot, e.target.value || null)}
                              displayEmpty
                              sx={{
                                fontSize: '0.85rem',
                                '& .MuiSelect-select': { py: 0.5 },
                                ...(conflict.conflict ? { bgcolor: '#ffe0b2' } : {}),
                              }}
                            >
                              <MenuItem value="">未分配</MenuItem>
                              {classrooms.map((c) => {
                                const cResult = checkConflict(schedule.slot, c, schedule.teacher);
                                return (
                                  <MenuItem key={c} value={c} sx={{ color: cResult.conflict ? 'error.main' : 'inherit' }}>
                                    {c} {cResult.conflict ? `(⚠ ${cResult.teacher})` : ''}
                                  </MenuItem>
                                );
                              })}
                            </Select>
                          </FormControl>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * 科目分组视图
 */
function SubjectView({ groupedBySubject, classrooms, assignments, fixedClassrooms, onAssign, checkConflict }) {
  const subjectOrder = ['政治', '语文', '英语', '物理', '数学', '生物', '历史', '化学', '地理', '未分类'];

  return (
    <Box>
      {subjectOrder.map((subject) => {
        const items = groupedBySubject[subject];
        if (!items || items.length === 0) return null;

        const subjectColor = getSubjectColor(subject);

        return (
          <Box key={subject} sx={{ mb: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 0.5, px: 1, py: 0.5, borderRadius: 1, bgcolor: subjectColor + '22', borderLeft: `4px solid ${subjectColor}` }}>
              📚 {subject}
              <Chip label={`${items.length} 条`} size="small" sx={{ ml: 1 }} />
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell width={40}>#</TableCell>
                    <TableCell width={130}>老师</TableCell>
                    <TableCell width={100}>时段</TableCell>
                    <TableCell>学生</TableCell>
                    <TableCell width={160}>教室</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {items.map((schedule, idx) => {
                    const key = scheduleKey(schedule.teacher, schedule.slot);
                    const currentClassroom = assignments[key] || '';
                    const conflict = currentClassroom
                      ? checkConflict(schedule.slot, currentClassroom, schedule.teacher)
                      : { conflict: false };

                    const fixedRoom = schedule.students.find((s) => {
                      const cleanName = s.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim();
                      return fixedClassrooms[cleanName];
                    });
                    const fixedRoomName = fixedRoom
                      ? fixedClassrooms[fixedRoom.replace(/^[1-9]文?\s*/, '').replace(/^文\s*/, '').trim()]
                      : null;

                    return (
                      <TableRow key={key} sx={{
                        bgcolor: conflict.conflict ? '#fff3e0' : (currentClassroom ? '#e8f5e9' : 'inherit'),
                      }}>
                        <TableCell>{idx + 1}</TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>{schedule.teacher}</TableCell>
                        <TableCell>
                          <Chip label={schedule.slot} size="small" variant="outlined" />
                        </TableCell>
                        <TableCell>
                          {schedule.students.map((s, i) => (
                            <span key={i}>
                              {i > 0 && ', '}
                              <span style={{
                                color: s.includes('文') ? '#7b1fa2' : (s.match(/^[1-9]/) ? '#1565c0' : 'inherit'),
                                fontWeight: s.includes('文') || s.match(/^[1-9]/) ? 600 : 400,
                              }}>
                                {s}
                              </span>
                            </span>
                          ))}
                          {fixedRoomName && (
                            <Chip label={`固定:${fixedRoomName}`} size="small" color="secondary" variant="outlined" sx={{ ml: 0.5, height: 20, fontSize: '0.7rem' }} />
                          )}
                        </TableCell>
                        <TableCell>
                          <FormControl size="small" fullWidth>
                            <Select
                              value={currentClassroom}
                              onChange={(e) => onAssign(schedule.teacher, schedule.slot, e.target.value || null)}
                              displayEmpty
                              sx={{
                                fontSize: '0.85rem',
                                '& .MuiSelect-select': { py: 0.5 },
                                ...(conflict.conflict ? { bgcolor: '#ffe0b2' } : {}),
                              }}
                            >
                              <MenuItem value="">未分配</MenuItem>
                              {classrooms.map((c) => {
                                const cResult = checkConflict(schedule.slot, c, schedule.teacher);
                                return (
                                  <MenuItem key={c} value={c} sx={{ color: cResult.conflict ? 'error.main' : 'inherit' }}>
                                    {c} {cResult.conflict ? `(⚠ ${cResult.teacher})` : ''}
                                  </MenuItem>
                                );
                              })}
                            </Select>
                          </FormControl>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        );
      })}
    </Box>
  );
}

/**
 * 完整表格视图
 */
function FullTableView({ schedules, classrooms, assignments, fixedClassrooms, onAssign, checkConflict }) {
  return (
    <TableContainer sx={{ maxHeight: 600 }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell width={40}>#</TableCell>
            <TableCell width={70}>科目</TableCell>
            <TableCell width={130}>老师</TableCell>
            <TableCell width={100}>时段</TableCell>
            <TableCell>学生</TableCell>
            <TableCell width={160}>教室</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {schedules.map((schedule, idx) => {
            const key = scheduleKey(schedule.teacher, schedule.slot);
            const currentClassroom = assignments[key] || '';
            const conflict = currentClassroom
              ? checkConflict(schedule.slot, currentClassroom, schedule.teacher)
              : { conflict: false };

            const subjectColor = getSubjectColor(schedule.subject);

            return (
              <TableRow key={key} sx={{
                bgcolor: conflict.conflict ? '#fff3e0' : (currentClassroom ? '#e8f5e9' : 'inherit'),
                borderLeft: schedule.subject ? `3px solid ${subjectColor}` : 'none',
              }}>
                <TableCell>{idx + 1}</TableCell>
                <TableCell>
                  {schedule.subject && (
                    <Chip label={schedule.subject} size="small" sx={{
                      height: 20,
                      fontSize: '0.7rem',
                      bgcolor: subjectColor,
                      color: '#fff',
                    }} />
                  )}
                </TableCell>
                <TableCell sx={{ fontWeight: 500 }}>{schedule.teacher}</TableCell>
                <TableCell>
                  <Chip label={schedule.slot} size="small" variant="outlined" />
                </TableCell>
                <TableCell>
                  {schedule.students.map((s, i) => (
                    <span key={i}>
                      {i > 0 && ', '}
                      <span style={{
                        color: s.includes('文') ? '#7b1fa2' : (s.match(/^[1-9]/) ? '#1565c0' : 'inherit'),
                        fontWeight: s.includes('文') || s.match(/^[1-9]/) ? 600 : 400,
                      }}>
                        {s}
                      </span>
                    </span>
                  ))}
                </TableCell>
                <TableCell>
                  <FormControl size="small" fullWidth>
                    <Select
                      value={currentClassroom}
                      onChange={(e) => onAssign(schedule.teacher, schedule.slot, e.target.value || null)}
                      displayEmpty
                      sx={{
                        fontSize: '0.85rem',
                        '& .MuiSelect-select': { py: 0.5 },
                        ...(conflict.conflict ? { bgcolor: '#ffe0b2' } : {}),
                      }}
                    >
                      <MenuItem value="">未分配</MenuItem>
                      {classrooms.map((c) => {
                        const cResult = checkConflict(schedule.slot, c, schedule.teacher);
                        return (
                          <MenuItem key={c} value={c} sx={{ color: cResult.conflict ? 'error.main' : 'inherit' }}>
                            {c} {cResult.conflict ? `(⚠ ${cResult.teacher})` : ''}
                          </MenuItem>
                        );
                      })}
                    </Select>
                  </FormControl>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
