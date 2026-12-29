@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0"
echo UniDesk - To chuc lop hoc phan va ghi danh (CSDL QLSV_BTL)
echo Tai khoan demo: admin (quan tri), daotao (dao tao), GV01-GV04 (giang vien)
echo Mat khau demo dung chung: Uni!6146ead666a
echo Du lieu gia lap, chi chay tren may ca nhan.
echo.
node -e "process.exit(Number(process.versions.node.split('.')[0]) < 22 ? 1 : 0)" >nul 2>&1 || goto :no_node
node -e "require('express'); require('mssql/msnodesqlv8')" >nul 2>&1
if errorlevel 1 (
  echo Dang cai thu vien Node.js lan dau, can Internet...
  call npm.cmd ci --ignore-scripts --no-audit --no-fund || goto :error
)
node setup.js || goto :error
node server.js --open
if errorlevel 1 goto :error
exit /b 0
:no_node
echo Can Node.js 22 tro len. Cai Node.js LTS tu https://nodejs.org roi chay lai.
pause
exit /b 1
:error
echo Khong the khoi dong. Kiem tra Node.js, SQL Server Express (mac dinh .\SQLEXPRESS) va ODBC Driver 17/18 (xem README.md).
pause
exit /b 1
