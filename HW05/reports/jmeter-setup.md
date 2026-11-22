# JMeter Setup on This Machine

## Verified status on 22/11/2026

- Java is available at `C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot`.
- `java -version` reports OpenJDK `17.0.17` 64-bit.
- JMeter 5.6.3 is installed at `C:\Users\X1 Carbon\apache-jmeter-5.6.3`.
- `C:\Users\X1 Carbon\apache-jmeter-5.6.3\bin\jmeter.bat -v` runs successfully with
  JDK 17 and prints version `5.6.3`.
- The student confirmed `JMETER_HOME` and the JMeter `bin` directory are in their user
  environment. The Codex sandbox uses a different Windows account, so its fresh `cmd.exe`
  cannot see that user PATH; graded commands can use the absolute path if needed.

The Java Preferences registry warnings seen in the sandbox are caused by denied registry
write access and do not prevent JMeter CLI startup.

## Reinstallation fallback

Apache currently publishes JMeter `5.6.3` as a binary ZIP and requires Java 8 or newer.
This machine's JDK 17 satisfies that requirement.

1. Download `apache-jmeter-5.6.3.zip` from the official
   [Apache JMeter download page](https://jmeter.apache.org/download_jmeter.cgi). Choose
   **Binaries**, not Source.
2. Download the matching SHA-512 file and compare it with:

   ```powershell
   Get-FileHash "$env:USERPROFILE\Downloads\apache-jmeter-5.6.3.zip" -Algorithm SHA512
   ```

3. Extract to a stable path, for example the verified user-profile location or a short path
   without spaces:

   ```powershell
   New-Item -ItemType Directory -Force -Path 'C:\tools' | Out-Null
   Expand-Archive "$env:USERPROFILE\Downloads\apache-jmeter-5.6.3.zip" -DestinationPath 'C:\tools'
   ```

4. Configure only the current PowerShell session first:

   ```powershell
   $env:JAVA_HOME = 'C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot'
   $env:JMETER_HOME = 'C:\Users\X1 Carbon\apache-jmeter-5.6.3'
   $env:Path = "$env:JMETER_HOME\bin;$env:JAVA_HOME\bin;$env:Path"
   ```

5. Run the pass check:

   ```powershell
   Test-Path "$env:JMETER_HOME\bin\jmeter.bat"
   & "$env:JMETER_HOME\bin\jmeter.bat" --version
   ```

Expected result: `Test-Path` prints `True`, and the second command prints Apache JMeter
`5.6.3` without a Java error. Open a new terminal and repeat the session variables if they
were not made persistent.

## Optional persistent configuration

After the pass check succeeds, use **System Properties → Environment Variables → User
variables**:

- `JAVA_HOME` = `C:\Program Files\Microsoft\jdk-17.0.17.10-hotspot`
- `JMETER_HOME` = `C:\Users\X1 Carbon\apache-jmeter-5.6.3`
- Add `%JMETER_HOME%\bin` to the user `Path`.

Do not use `setx Path ...`; it is easy to truncate or duplicate the existing user PATH.
Open a new terminal after changing environment variables and rerun `jmeter --version`.

## HW05 execution rule

The [official Getting Started guide](https://jmeter.apache.org/usermanual/get-started.html)
allows GUI mode for creating/debugging a plan but explicitly recommends CLI/non-GUI mode
for load testing. Graded runs will therefore use this shape:

```powershell
jmeter -n `
  -t perf/plans/jmeter/<plan>.jmx `
  -p perf/config/jmeter-run.properties `
  -l perf/results/jtl/<run>.jtl `
  -e -o perf/results/html/<run>
```

The machine's PowerShell execution policy blocks direct `.ps1` execution. This does not
block `jmeter.bat`. Project helper scripts can be run without changing the global policy:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File perf/scripts/<script>.ps1
```
