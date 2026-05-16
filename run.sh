#!/usr/bin/env bash
set -e

echo "🧹 停掉旧容器并重启 Docker 服务..."
if docker compose down -v && docker compose up --build -d; then
    echo "✅ Docker 服务已启动 (Web: http://localhost:3000)"
else
    echo "⚠️ Docker 启动失败 (可能是网络原因)，跳过 Web 版启动，尝试启动 Electron..."
fi

echo "📦 检查并安装前端依赖..."
cd frontend
npm install

echo "🚀 启动 Electron 客户端..."
npm run dev
