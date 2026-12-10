@echo off
chcp 65001 > nul

echo ==========================================
echo   OneBranch 개발 서버 종료
echo ==========================================

set FOUND=0
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr "LISTENING"') do (
    set FOUND=1
    echo [종료] 포트 5173 프로세스 (PID: %%a) 를 종료합니다...
    taskkill /F /PID %%a > nul 2>&1
)

taskkill /FI "WINDOWTITLE eq OneBranch Dev Server*" /F > nul 2>&1

if "%FOUND%"=="0" (
    echo [안내] 현재 실행 중인 OneBranch 서버(포트 5173)가 없습니다.
) else (
    echo [완료] OneBranch 개발 서버를 정상 종료했습니다.
)

pause
