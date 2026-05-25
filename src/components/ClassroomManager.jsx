/**
 * 教室管理组件
 */
import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  Chip,
  TextField,
  IconButton,
  Stack,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';

/**
 * @param {{ classrooms: string[], onAdd: (name: string) => void, onRemove: (name: string) => void }} props
 */
export default function ClassroomManager({ classrooms, onAdd, onRemove }) {
  const [newName, setNewName] = useState('');

  const handleAdd = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setNewName('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleAdd();
    }
  };

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        🏫 教室管理 ({classrooms.length} 间)
      </Typography>

      <Box sx={{ display: 'flex', gap: 1, mb: 2, alignItems: 'center' }}>
        <TextField
          size="small"
          label="新教室名称"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="如：教室11"
          sx={{ flex: 1, maxWidth: 200 }}
        />
        <Button
          variant="contained"
          size="small"
          startIcon={<AddIcon />}
          onClick={handleAdd}
          disabled={!newName.trim()}
        >
          添加
        </Button>
      </Box>

      {/* A区 */}
      {classrooms.some(c => c.startsWith('A')) && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>A区</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {classrooms.filter(c => c.startsWith('A')).map((name) => (
              <Chip key={name} label={name} onDelete={() => onRemove(name)} deleteIcon={<DeleteIcon />} color="primary" variant="outlined" size="small" sx={{ mb: 0.5 }} />
            ))}
          </Stack>
        </Box>
      )}
      {/* B区 */}
      {classrooms.some(c => c.startsWith('B')) && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>B区</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {classrooms.filter(c => c.startsWith('B')).map((name) => (
              <Chip key={name} label={name} onDelete={() => onRemove(name)} deleteIcon={<DeleteIcon />} color="primary" variant="outlined" size="small" sx={{ mb: 0.5 }} />
            ))}
          </Stack>
        </Box>
      )}
      {/* C区 */}
      {classrooms.some(c => c.startsWith('C')) && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>C区</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {classrooms.filter(c => c.startsWith('C')).map((name) => (
              <Chip key={name} label={name} onDelete={() => onRemove(name)} deleteIcon={<DeleteIcon />} color="primary" variant="outlined" size="small" sx={{ mb: 0.5 }} />
            ))}
          </Stack>
        </Box>
      )}
      {/* D区 */}
      {classrooms.some(c => c.startsWith('D')) && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>D区</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {classrooms.filter(c => c.startsWith('D')).map((name) => (
              <Chip key={name} label={name} onDelete={() => onRemove(name)} deleteIcon={<DeleteIcon />} color="primary" variant="outlined" size="small" sx={{ mb: 0.5 }} />
            ))}
          </Stack>
        </Box>
      )}
      {/* 特殊教室 */}
      {classrooms.some(c => c.startsWith('特殊')) && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="warning.main" sx={{ mr: 1 }}>特殊（兜底）</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {classrooms.filter(c => c.startsWith('特殊')).map((name) => (
              <Chip key={name} label={name} onDelete={() => onRemove(name)} deleteIcon={<DeleteIcon />} color="warning" variant="outlined" size="small" sx={{ mb: 0.5 }} />
            ))}
          </Stack>
        </Box>
      )}
      {/* 其他教室 */}
      {classrooms.filter(c => !c.startsWith('A') && !c.startsWith('B') && !c.startsWith('C') && !c.startsWith('D') && !c.startsWith('特殊')).length > 0 && (
        <Box sx={{ mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 1 }}>其他</Typography>
          <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
            {classrooms.filter(c => !c.startsWith('A') && !c.startsWith('B') && !c.startsWith('C') && !c.startsWith('D') && !c.startsWith('特殊')).map((name) => (
              <Chip key={name} label={name} onDelete={() => onRemove(name)} deleteIcon={<DeleteIcon />} color="default" variant="outlined" size="small" sx={{ mb: 0.5 }} />
            ))}
          </Stack>
        </Box>
      )}
    </Paper>
  );
}
