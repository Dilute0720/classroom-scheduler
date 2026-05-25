/**
 * 冲突提示组件
 */
import React from 'react';
import {
  Paper,
  Typography,
  Alert,
  List,
  ListItem,
  ListItemText,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

/**
 * @param {{ conflicts: Array<{ teacher1: string, teacher2: string, slot: string, classroom: string }> }} props
 */
export default function ConflictAlert({ conflicts }) {
  if (conflicts.length === 0) return null;

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Alert severity="warning" icon={<WarningAmberIcon />}>
        <Typography variant="subtitle2">
          发现 {conflicts.length} 个教室冲突
        </Typography>
      </Alert>
      <List dense>
        {conflicts.map((c, i) => (
          <ListItem key={i} sx={{ py: 0 }}>
            <ListItemText
              primary={
                <span style={{ fontSize: '0.85rem' }}>
                  时段 <strong>{c.slot}</strong> — <strong>{c.classroom}</strong>：
                  {c.teacher1} 与 {c.teacher2} 冲突
                </span>
              }
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
