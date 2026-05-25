#!/bin/bash
# 排教室系统 - 一键启动脚本

# 获取脚本所在目录
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo "========================================="
echo "       排教室系统 - 启动中..."
echo "========================================="
echo ""

# 检查 Node.js
if command -v node &> /dev/null; then
    NODE_CMD="node"
    NPM_CMD="npm"
elif [ -f "/usr/local/bin/node" ]; then
    NODE_CMD="/usr/local/bin/node"
    NPM_CMD="/usr/local/bin/npm"
else
    echo "${YELLOW}未检测到 Node.js，正在打开下载页面...${NC}"
    echo "请下载 LTS 版本安装后，重新双击此脚本"
    open "https://nodejs.org"
    echo ""
    echo "按回车键关闭此窗口..."
    read
    exit 1
fi

echo "✅ Node.js 版本：$($NODE_CMD --version)"
echo ""

# 检查依赖是否已安装
if [ ! -d "node_modules" ]; then
    echo "${YELLOW}首次运行，正在安装依赖（约30秒）...${NC}"
    $NPM_CMD install
    if [ $? -ne 0 ]; then
        echo ""
        echo "❌ 依赖安装失败，请检查网络连接后重试"
        echo "按回车键关闭此窗口..."
        read
        exit 1
    fi
    echo "✅ 依赖安装完成"
    echo ""
fi

# 启动开发服务器
echo "${GREEN}🚀 正在启动...${NC}"
echo ""
echo "启动后浏览器会自动打开"
echo "如果没自动打开，请手动访问：http://localhost:5173"
echo ""
echo "⚠️  关闭此窗口 = 关闭排教室系统"
echo ""

# 延迟打开浏览器
(sleep 3 && open "http://localhost:5173") &

# 启动 Vite
$NPM_CMD run dev
