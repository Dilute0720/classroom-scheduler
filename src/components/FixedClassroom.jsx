/**
 * 学生固定教室设置组件
 */
import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Stack,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';

/**
 * @param {{ students: string[], fixedClassrooms: Object, classrooms: string[], onSetFixed: (student: string, classroom: string|null) => void }} props
 */
export default function FixedClassroom({ students, fixedClassrooms, classrooms, onSetFixed }) {
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedClassroom, setSelectedClassroom] = useState('');

  // 已设置固定教室的学生列表
  const fixedEntries = Object.entries(fixedClassrooms).filter(
    ([student, room]) => students.includes(student)
  );

  // 未设置固定教室的学生列表
  const unfixedStudents = students.filter((s) => !fixedClassrooms[s]);

  const handleAdd = () => {
    if (!selectedStudent || !selectedClassroom) return;
    onSetFixed(selectedStudent, selectedClassroom);
    setSelectedStudent('');
    setSelectedClassroom('');
  };

  const handleRemove = (student) => {
    onSetFixed(student, null);
  };

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        📌 学生固定教室
      </Typography>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        设定学生固定使用的教室，该学生在任何时段都优先使用该教室
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>学生</InputLabel>
          <Select
            value={selectedStudent}
            label="学生"
            onChange={(e) => setSelectedStudent(e.target.value)}
          >
            {unfixedStudents.map((s) => (
              <MenuItem key={s} value={s}>{s}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 120 }}>
          <InputLabel>教室</InputLabel>
          <Select
            value={selectedClassroom}
            label="教室"
            onChange={(e) => setSelectedClassroom(e.target.value)}
          >
            {classrooms.map((c) => (
              <MenuItem key={c} value={c}>{c}</MenuItem>
            ))}
          </Select>
        </FormControl>

        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          disabled={!selectedStudent || !selectedClassroom}
        >
          添加
        </Button>
      </Box>

      {fixedEntries.length > 0 && (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>学生</TableCell>
                <TableCell>固定教室</TableCell>
                <TableCell width={60}>操作</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fixedEntries.map(([student, room]) => (
                <TableRow key={student}>
                  <TableCell>{student}</TableCell>
                  <TableCell>{room}</TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => handleRemove(student)} color="error">
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}
