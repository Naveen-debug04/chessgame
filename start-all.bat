@echo off
echo ========================================================
echo   Launching CHESSVERSE (Backend + Web + Expo Go Mobile)
echo ========================================================
start "CHESSVERSE Server [5000]" cmd /k "cd server && npm run dev"
start "CHESSVERSE Web [5173]" cmd /k "cd client && npm run dev"
start "CHESSVERSE Expo Go [8081]" cmd /k "cd mobile && npx expo start"
echo All 3 environments active in separate command windows.
