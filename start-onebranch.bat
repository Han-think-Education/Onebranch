@echo off
chcp 65001 > nul
cd /d "%~dp0"

echo ==========================================
echo   OneBranch 개발 서버 시작
echo ==========================================

netstat -ano | findstr ":5173 " | findstr "LISTENING" > nul
if %errorlevel%==0 (
    echo [안내] 이미 http://localhost:5173 에서 실행 중입니다.
    start "" "http://localhost:5173"
    timeout /t 2 > nul
    exit /b 0
)

echo [실행] Vite 개발 서버를 새 창에서 시작합니다...
start "OneBranch Dev Server" cmd /k "cd /d "%~dp0" && npm.cmd run dev -- --host"

timeout /t 3 > nul
start "" "http://localhost:5173"
echo [완료] 브라우저에서 http://localhost:5173 을 열었습니다.
echo        종료하려면 stop-onebranch.bat 을 실행하세요.
timeout /t 3 > nul
