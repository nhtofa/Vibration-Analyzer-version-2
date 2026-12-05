# Vibration Analyzer

Vibration signal analysis for CSV and Excel measurements. The repository contains the original Streamlit application and portable Android/Windows builds that run the same offline JavaScript analysis core.

## Analysis features

- Time-domain waveform and statistical metrics
- Frequency-domain FFT spectrum with configurable window
- Hilbert-transform envelope analysis with band-pass filtering
- Single-channel phase analysis
- Reference-channel phase comparison and time correlation
- Time-frequency spectrogram with dominant-frequency tracking

## Streamlit version

```bash
python3 -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
streamlit run vibration_analizer-2.py
```

Upload a CSV or Excel file containing a numeric time column and one or more vibration-signal columns. The Streamlit version supports the full original workflow and can compare a measurable signal with a reference signal from the same file or a separate file.

## Portable app

The `web/` application is offline-first and processes CSV/XLSX files locally. No measurement data is uploaded. It is wrapped for Android with Capacitor and for Windows with a small Go launcher that opens the embedded app in an Edge app window.

### Build the Android app

Install Node.js 18 or newer, Android SDK 35 with Build Tools 34.0.0, and JDK 17. The Android wrapper uses Capacitor 6.2.4 and supports API 22 and newer.

```bash
cd native
npm ci --ignore-scripts
printf 'sdk.dir=/usr/lib/android-sdk\n' > android/local.properties
cd android
./gradlew assembleDebug
```

Gradle copies the offline web app before every build. To refresh the assets independently, run `npm run sync` from `native/`. Use `npm run open` to open the Android project. Set `CAPACITOR_ANDROID_STUDIO_PATH` to the Android Studio executable if it is outside your command path.

The debug APK is written to `native/android/app/build/outputs/apk/debug/app-debug.apk`.

For a signed release build, keep the existing app signing keystore outside the repository. Provide `releaseStoreFile`, `releaseStorePassword`, `releaseKeyAlias`, and `releaseKeyPassword` as Gradle properties in a private credentials file or through the CI secret store. For example, Gradle reads `ORG_GRADLE_PROJECT_releaseStorePassword` from the build environment. Use the same signing identity as earlier releases so Android accepts the update.

```bash
cd native/android
./gradlew assembleRelease
```

Verify the signed artifact:

```bash
$ANDROID_HOME/build-tools/34.0.0/apksigner verify --verbose --print-certs \
  app/build/outputs/apk/release/app-release.apk
```

### Build the Windows app

Requirements: Go 1.23+ (cross-compilation from Linux is supported).

```bash
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 \
  go build -trimpath -ldflags='-s -w -H windowsgui' \
  -o dist/Vibration-Analyzer-v2-windows-amd64.exe .
```

The launcher embeds `web/`, starts a loopback HTTP server, opens Microsoft Edge in app mode, and shuts its server down when the app window closes. It falls back to the default browser if Edge cannot be found.

## Tests

```bash
node tests/web_app.test.js
node tests/workbook.test.js
node --check web/app.js
go test ./...
```

The JavaScript test suite covers CSV parsing, sample-rate detection, statistics, FFT peak detection, envelope processing, reference phase, correlation, and spectrogram output. Go tests verify that all web assets are embedded in the Windows binary.

## Release artifacts

The offline bundle in `web/vendor/xlsx.full.min.js` is SheetJS CE 0.20.3. The regression test checks its SHA-256 and reads both XLS and XLSX formats. The native lockfile pins the official tarball and its integrity checksum. When updating, compare the bundle with `dist/xlsx.full.min.js` in that tarball and refresh the test digest. [Official SheetJS releases](https://cdn.sheetjs.com/)

On Windows, run the signing helper on the completed release executable before publishing. It uses the Windows SDK SignTool, your existing trusted code-signing certificate in the current user's certificate store, and the HTTPS RFC 3161 timestamp service provided by your certificate authority. It verifies the publisher and timestamp, then prints the SHA-256 digest to publish with the release.

```powershell
.\tools\sign-windows.ps1 -Path .\dist\Vibration-Analyzer-v2-windows-amd64.exe -Thumbprint $env:SIGNING_CERT_THUMBPRINT -TimestampServer $env:RFC3161_TIMESTAMP_URL
```
