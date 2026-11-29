@echo off
rem ================================================================
rem pack.bat - build ZIP archives for yt-speed-15x using 7-Zip
rem
rem Creates:
rem   yt15pub.zip   - manifest + all files from public + shared folders
rem   yt15priv.zip  - manifest + all files from private + shared folders
rem ================================================================
setlocal EnableDelayedExpansion

rem Root folder of the script
set "ROOT=%~dp0"

rem Source folders
set "PUB_DIR=%ROOT%public"
set "PRIV_DIR=%ROOT%private"
set "SHARED_DIR=%ROOT%shared"

rem Output archives
set "PUB_ZIP=%ROOT%yt15pub.zip"
set "PRIV_ZIP=%ROOT%yt15priv.zip"

rem Temp folders
set "TMP_PUB=%ROOT%_tmp_pub"
set "TMP_PRIV=%ROOT%_tmp_priv"

echo ---------------------------------------------------------------
echo Building archives for yt-speed-15x using 7-Zip
echo Root: %ROOT%
echo ---------------------------------------------------------------

rem Check manifest files exist
if not exist "%PUB_DIR%\manifest.json" (
    echo [ERROR] Not found %PUB_DIR%\manifest.json
    goto :end
)
if not exist "%PRIV_DIR%\manifest.json" (
    echo [ERROR] Not found %PRIV_DIR%\manifest.json
    goto :end
)

rem Clean old archives and temp folders
if exist "%PUB_ZIP%" del "%PUB_ZIP%"
if exist "%PRIV_ZIP%" del "%PRIV_ZIP%"
if exist "%TMP_PUB%" rd /s /q "%TMP_PUB%"
if exist "%TMP_PRIV%" rd /s /q "%TMP_PRIV%"

rem Create temp folders
mkdir "%TMP_PUB%"
mkdir "%TMP_PRIV%"

rem Copy public + shared into temp pub
xcopy "%PUB_DIR%\*.*" "%TMP_PUB%\" /E /I /Y >nul
xcopy "%SHARED_DIR%\*.*" "%TMP_PUB%\" /E /I /Y >nul

rem Copy private + shared into temp priv
xcopy "%PRIV_DIR%\*.*" "%TMP_PRIV%\" /E /I /Y >nul
xcopy "%SHARED_DIR%\*.*" "%TMP_PRIV%\" /E /I /Y >nul

echo.
echo [1/2] Creating yt15pub.zip (max compression) ...
cd /d "%TMP_PUB%"
7z a -tzip -mx9 -mfb=258 -mmt=on "%PUB_ZIP%" * -r
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create yt15pub.zip
    cd /d "%ROOT%"
    goto :end
)

echo.
echo [2/2] Creating yt15priv.zip (max compression) ...
cd /d "%TMP_PRIV%"
7z a -tzip -mx9 -mfb=258 -mmt=on "%PRIV_ZIP%" * -r
if %errorlevel% neq 0 (
    echo [ERROR] Failed to create yt15priv.zip
    cd /d "%ROOT%"
    goto :end
)

rem Clean temp folders
cd /d "%ROOT%"
rd /s /q "%TMP_PUB%"
rd /s /q "%TMP_PRIV%"

echo.
echo Done! Archives created:
echo   %PUB_ZIP%
echo   %PRIV_ZIP%
goto :eof

:end
cd /d "%ROOT%"
echo.
echo Finished with errors.
pause