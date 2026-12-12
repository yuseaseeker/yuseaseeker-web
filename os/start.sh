#!/bin/sh
# 一键启动官网首页 + Web OS（家庭 IP 直连通道）
# 用法：在 dsh-go 终端里运行  sh start.sh
# 端口默认 8080，换端口：PORT=3000 sh start.sh
cd "$(dirname "$0")" || exit 1
echo "启动中… 按 Ctrl+C 停止服务"
exec node server.js
