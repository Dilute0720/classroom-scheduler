/**
 * 上传 Excel 文件组件
 */
import React, { useCallback } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  Alert,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { parseExcelFile } from '../utils/parseExcel';
import { getSampleData } from '../utils/parseExcel';

/**
 * @param {{ onParsed: (schedules: Array) => void, currentCount: number, onClear: () => void }} props
 */
export default function UploadPanel({ onParsed, currentCount, onClear }) {
  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const buffer = evt.target.result;
        const schedules = parseExcelFile(buffer);
        if (schedules.length === 0) {
          alert('未能从文件中解析出排课记录，请检查文件格式');
          return;
        }
        onParsed(schedules);
      } catch (err) {
        alert('解析文件失败: ' + err.message);
      }
    };
    reader.readAsArrayBuffer(file);
    // 重置 input 以支持重复上传同一文件
    e.target.value = '';
  }, [onParsed]);

  const handleLoadSample = useCallback(() => {
    const data = getSampleData();
    onParsed(data);
  }, [onParsed]);

  return (
    <Paper sx={{ p: 2, mb: 2 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        📋 上传排课表
      </Typography>

      {currentCount > 0 && (
        <Alert severity="info" sx={{ mb: 1 }}>
          当前已加载 {currentCount} 条排课记录
        </Alert>
      )}

      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button
          variant="contained"
          component="label"
          startIcon={<UploadFileIcon />}
          size="small"
        >
          上传 Excel 文件
          <input
            type="file"
            hidden
            accept=".xlsx,.xls"
            onChange={handleFileChange}
          />
        </Button>

        <Button
          variant="outlined"
          size="small"
          onClick={handleLoadSample}
        >
          加载示例数据
        </Button>

        {currentCount > 0 && (
          <Button
            variant="outlined"
            size="small"
            color="error"
            startIcon={<DeleteForeverIcon />}
            onClick={() => {
              if (window.confirm('确认清空所有排课数据？此操作不可撤销。')) {
                onClear();
              }
            }}
          >
            清空数据
          </Button>
        )}
      </Box>
    </Paper>
  );
}
