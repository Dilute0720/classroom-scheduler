/**
 * 主应用组件
 * 排教室系统 - 单页面应用
 */
import React from 'react';
import {
  Container,
  Typography,
  AppBar,
  Toolbar,
  CssBaseline,
  ThemeProvider,
  createTheme,
} from '@mui/material';
import { useSchedule } from './hooks/useSchedule';
import UploadPanel from './components/UploadPanel';
import ClassroomManager from './components/ClassroomManager';
import FixedClassroom from './components/FixedClassroom';
import ScheduleTable from './components/ScheduleTable';
import ConflictAlert from './components/ConflictAlert';

const theme = createTheme({
  palette: {
    primary: { main: '#1976d2' },
    secondary: { main: '#7b1fa2' },
  },
  typography: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
});

export default function App() {
  const {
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
  } = useSchedule();

  const conflicts = getConflicts();
  const allStudents = getAllStudents();

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppBar position="static" color="primary">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            🏫 排教室系统
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 2 }}>
        <UploadPanel
          onParsed={setScheduleData}
          currentCount={schedules.length}
          onClear={clearSchedules}
        />

        <ClassroomManager
          classrooms={classrooms}
          onAdd={addClassroom}
          onRemove={removeClassroom}
        />

        <FixedClassroom
          students={allStudents}
          fixedClassrooms={fixedClassrooms}
          classrooms={classrooms}
          onSetFixed={setFixedClassroom}
        />

        <ConflictAlert conflicts={conflicts} />

        <ScheduleTable
          schedules={schedules}
          classrooms={classrooms}
          assignments={assignments}
          fixedClassrooms={fixedClassrooms}
          onAssign={assignClassroom}
          onAutoAssign={autoAssign}
          onClearAssignments={clearAssignments}
          onExport={exportData}
          checkConflict={checkConflict}
        />
      </Container>
    </ThemeProvider>
  );
}
