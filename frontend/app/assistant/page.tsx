'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Bot, 
  Send, 
  Sparkles, 
  ArrowLeft, 
  Terminal, 
  ShieldAlert, 
  Key, 
  FileCode, 
  Globe, 
  Cpu, 
  Copy, 
  Check, 
  ExternalLink,
  MessageSquare,
  HelpCircle,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  ShieldX,
  Play,
  FileText,
  CheckCircle2,
  ChevronRight,
  X,
  Menu,
  Shield
} from 'lucide-react'
import { Header } from '@/components/layout/header'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  codeBlock?: {
    language: string
    code: string
  }
  references?: {
    siteName: string
    url: string
  }[]
}

// Specialized security responses
const securityKnowledgeBase: {
  keywords: string[]
  response: string
  codeBlock?: { language: string; code: string }
  references?: { siteName: string; url: string }[]
}[] = [
  {
    keywords: ['allowbackup', 'backup', 'android:allowbackup'],
    response: `### 🛡️ Android Backup Vulnerability (CWE-200 / OWASP Mobile M2)

When \`android:allowBackup="true"\` is configured in the \`AndroidManifest.xml\`, anyone with physical access to the device and ADB debugging enabled can back up the application's private sandbox data (databases, shared preferences, secure tokens) using a simple command:
\`adb backup -f app_backup.ab -noapk [package_name]\`

This data can then be unpacked on a PC, exposing sensitive user information.

#### 🔧 Secure Mitigation:
Always set \`android:allowBackup="false"\` in release builds unless backup features are strictly required and you are manually encrypting all local files.`,
    codeBlock: {
      language: 'xml',
      code: `<!-- AndroidManifest.xml -->
<application
    android:allowBackup="false"
    android:icon="@mipmap/ic_launcher"
    android:label="@string/app_name"
    android:theme="@style/AppTheme">
    <!-- ... -->
</application>`
    },
    references: [
      { siteName: 'OWASP Mobile Top 10 (M2)', url: 'https://owasp.org/www-project-mobile-top-10/' },
      { siteName: 'Android Developers: allowBackup', url: 'https://developer.android.com/guide/topics/manifest/application-element#allowbackup' }
    ]
  },
  {
    keywords: ['debuggable', 'debug', 'android:debuggable'],
    response: `### 🐞 Debuggable Application Flaw (CWE-215 / OWASP Mobile M8)

Setting \`android:debuggable="true"\` in release builds leaves JDWP (Java Debug Wire Protocol) debugging threads active. Attackers can connect a debugger (like \`jdb\` or Android Studio) directly to the running process on a retail phone, bypass lockouts, extract decrypted variables, inject malicious bytecodes, or control user sessions.

#### 🔧 Secure Mitigation:
Ensure debuggable is disabled in release configurations. In modern Gradle setups, this is handled automatically via \`minifyEnabled\` and release build types.`,
    codeBlock: {
      language: 'groovy',
      code: `// build.gradle (Module: app)
android {
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            debuggable false
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}`
    },
    references: [
      { siteName: 'CWE-215: Debuggable Info', url: 'https://cwe.mitre.org/data/definitions/215.html' },
      { siteName: 'Android Security Best Practices', url: 'https://developer.android.com/topic/security/best-practices' }
    ]
  },
  {
    keywords: ['cleartext', 'http', 'network', 'usescleartexttraffic', 'network_security_config'],
    response: `### 🌐 Cleartext HTTP Communication (CWE-319 / OWASP Mobile M3)

By default, Android 9 (API 28) and higher blocks cleartext HTTP connections. However, developers often bypass this by setting \`android:usesCleartextTraffic="true"\` in the manifest to ease local development, but fail to disable it in production. This allows attackers on public Wi-Fi to intercept or alter application traffic using Man-in-the-Middle (MitM) attacks.

#### 🔧 Secure Mitigation:
Disable cleartext traffic entirely and define a granular \`network_security_config.xml\` to enforce strict HTTPS and register certificate pinning rules.`,
    codeBlock: {
      language: 'xml',
      code: `<!-- 1. res/xml/network_security_config.xml -->
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <!-- Enforce HTTPS across all domains -->
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
            <certificates src="user" />
        </trust-anchors>
    </base-config>
</network-security-config>

<!-- 2. Link in AndroidManifest.xml -->
<application
    android:networkSecurityConfig="@xml/network_security_config"
    android:usesCleartextTraffic="false">
    <!-- ... -->
</application>`
    },
    references: [
      { siteName: 'Android Network Security Configuration', url: 'https://developer.android.com/privacy-and-security/security-config' },
      { siteName: 'CWE-319: Cleartext Transmission', url: 'https://cwe.mitre.org/data/definitions/319.html' }
    ]
  },
  {
    keywords: ['exported', 'intent', 'component', 'receiver', 'activity', 'service', 'provider'],
    response: `### 🚪 Exported Components Exposure (CWE-926 / OWASP Mobile M6)

In Android, components (Activities, Services, Broadcast Receivers, Content Providers) that have \`android:exported="true"\` can be launched by **any third-party application** installed on the same device.
If a component handles sensitive intents, databases, or UI segments without defining custom permissions, a malicious app on the phone can intercept broadcasts, inject commands, or bypass login screens.

#### 🔧 Secure Mitigation:
Explicitly set \`android:exported="false"\` on all components unless they are explicitly meant to interact with the operating system or other authenticated applications. If it must be exported, safeguard it with a custom \`android:permission\`.`,
    codeBlock: {
      language: 'xml',
      code: `<!-- Securing Components in Manifest -->
<activity
    android:name=".SecureActivity"
    android:exported="false" /> <!-- Safe from external apps -->

<receiver
    android:name=".SensitiveReceiver"
    android:exported="true"
    android:permission="com.apkshield.CUSTOM_SIGNATURE_PERMISSION">
    <intent-filter>
        <action android:name="com.apkshield.ACTION_SECURE_EVENT" />
    </intent-filter>
</receiver>`
    },
    references: [
      { siteName: 'CWE-926: Exposed Component', url: 'https://cwe.mitre.org/data/definitions/926.html' },
      { siteName: 'OWASP Mobile Top 10 (M6)', url: 'https://owasp.org/www-project-mobile-top-10/' }
    ]
  },
  {
    keywords: ['obfuscation', 'reverse', 'proguard', 'r8', 'tamper', 'anti-tamper'],
    response: `### 🛡️ Reverse Engineering & Tampering (OWASP Mobile M8 & M9)

Standard compiled APKs can be decompiled back to Java/Kotlin source code inside seconds using tools like \`jadx\` or \`apktool\`. Hardcoded security checks, encryption keys, and algorithms become plain to anyone. Furthermore, attackers can recompile your APK with injected adware or keyloggers if the app has no anti-tamper mechanisms.

#### 🔧 Secure Mitigation:
1. **Enable ProGuard/R8 Obfuscation**: Scrambles class and variable names to meaningless letters (e.g., \`a\`, \`b\`).
2. **Incorporate Runtime Self-Protection (RASP)**: Code checks to verify signature mismatch, root detection, and debugger attachment.`,
    codeBlock: {
      language: 'proguard',
      code: `# proguard-rules.pro
# Keep critical components but obfuscate business logic
-keep public class * extends android.app.Activity
-keep public class * extends android.app.Application

# Obfuscate entire networking & encryption layers
-repackageclasses 'com.apkshield.internal'
-allowaccessmodification

# Remove log calls for privacy
-assumenosideeffects class android.util.Log {
    public static boolean isLoggable(java.lang.String, int);
    public static int v(...);
    public static int d(...);
}`
    },
    references: [
      { siteName: 'R8 Obfuscation Guide', url: 'https://developer.android.com/build/shrink-code' },
      { siteName: 'OWASP Mobile Top 10 (M8/M9)', url: 'https://owasp.org/www-project-mobile-top-10/' }
    ]
  },
  {
    keywords: ['sign', 'signature', 'apksigner', 'keytool', 'keystore', 'android 14'],
    response: `### 🔑 Android Signature Schemes & APK Signing

To install an APK on Android, it must be digitally signed with a cryptographic key. Beginning in Android 14, signature compatibility requires **V2, V3, and V4 signing schemes** for strict security checks. Old V1-only signed APKs are actively rejected by modern devices.

#### 🔧 How to generate keys and sign APKs manually using CLI build tools:
Use \`keytool\` to generate a secure keystore file, and then sign using Android SDK's \`apksigner\`.`,
    codeBlock: {
      language: 'bash',
      code: `# 1. Generate a secure 2048-bit RSA Keystore Key
keytool -genkey -v -keystore release.keystore -alias releaseKey -keyalg RSA -keysize 2048 -validity 10000

# 2. Align the compiled APK prior to signing (Ensures optimal RAM layout)
zipalign -p -f 4 unsign_app.apk aligned_app.apk

# 3. Sign using modern apksigner (V2 & V3 enabled automatically)
apksigner sign --ks release.keystore --ks-pass pass:myKeyPassword --out secured_app.apk aligned_app.apk

# 4. Verify the signatures on modern devices
apksigner verify --verbose secured_app.apk`
    },
    references: [
      { siteName: 'Android Developers: Signing APKs', url: 'https://developer.android.com/tools/apksigner' },
      { siteName: 'Android Keystore System', url: 'https://developer.android.com/privacy-and-security/keystore' }
    ]
  },
  {
    keywords: ['pinning', 'ssl pinning', 'certificate pinning'],
    response: `### 🔏 SSL/TLS Certificate Pinning

Certificate pinning is a high-end security mechanism that hardcodes the server's cryptographic public key or certificate inside the app. This ensures the app **only** trusts a specific server certificate, completely blocking Man-in-the-Middle (MitM) attacks even if a user is coerced into installing a fake root CA on their device.

#### 🔧 Secure Mitigation:
Implement pinning natively using the Android Network Security Configuration.`,
    codeBlock: {
      language: 'xml',
      code: `<!-- res/xml/network_security_config.xml -->
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <domain-config>
        <domain includeSubdomains="true">api.apkshield.com</domain>
        <pin-set expiration="2027-01-01">
            <!-- Pin SHA-256 hash of the server's public key -->
            <pin digest="SHA-256">9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08</pin>
            <!-- Backup Pin (Mandatory in Android) -->
            <pin digest="SHA-256">da39a3ee5e6b4b0d3255bfef95601890afd80709a8a703d12cd67a7b8e19abcd</pin>
        </pin-set>
    </domain-config>
</network-security-config>`
    },
    references: [
      { siteName: 'OWASP Certificate Pinning', url: 'https://owasp.org/www-community/controls/Certificate_and_Public_Key_Pinning' }
    ]
  },
  {
    keywords: ['virustotal', 'hash', 'virus', 'malware', 'threat score'],
    response: `### 📊 Threat Intelligence & VirusTotal Analysis

VirusTotal is the gold standard for global threat intelligence. It aggregates over 70 cybersecurity antivirus engines, dynamic sandbox networks, and community scorecards. 

By calculating the cryptographic hash (SHA-256, SHA-1, MD5) of an APK, developers and analysts can cross-reference it against the VirusTotal global database instantly to discover if an APK contains known malware or suspicious network callbacks without re-scanning the entire payload.

#### 🔧 How to calculate an APK hash on CLI:
Use native OS utilities to find your APK hash before cross-referencing on VirusTotal:`,
    codeBlock: {
      language: 'bash',
      code: `# Windows PowerShell
Get-FileHash -Algorithm SHA256 .\\app-release.apk

# Linux / MacOS Terminal
sha256sum app-release.apk

# Query the VirusTotal API using Curl (requires API Key)
curl --request GET \\
  --url https://www.virustotal.com/api/v3/files/[sha256_hash] \\
  --header 'x-apikey: YOUR_VIRUSTOTAL_API_KEY'`
    },
    references: [
      { siteName: 'VirusTotal Threat Intelligence', url: 'https://www.virustotal.com' },
      { siteName: 'VirusTotal API v3 Docs', url: 'https://docs.virustotal.com/reference' }
    ]
  },
  {
    keywords: ['frida', 'hooking', 'hook', 'dynamic analysis', 'bypass ssl'],
    response: `### 🔏 Frida Dynamic Instrumentation (Runtime Hooking)

Frida is a high-power dynamic instrumentation toolkit. It injects custom Javascript code into an application's running process at runtime, allowing security researchers to trace native APIs, hook Java classes, intercept network requests, and bypass encryption checks dynamically without modifying the APK binary.

Attackers frequently use Frida to disable SSL Pinning or bypass biometric login checks by forcing target functions to always return \`true\`.

#### 🔧 Sample Frida Script to Hook & Trace Class Methods:
This script intercepts custom authentication procedures and forces a success return value:`,
    codeBlock: {
      language: 'javascript',
      code: `// bypass_auth.js
Java.perform(function () {
    console.log("[*] Injected successfully. Targeting auth class...");
    
    var AuthClass = Java.use("com.apkshield.utils.AuthManager");
    
    // Override the isUserSessionValid method
    AuthClass.isUserSessionValid.implementation = function (sessionToken) {
        console.log("[+] Intercepted isUserSessionValid with token: " + sessionToken);
        console.log("[*] Injecting bypass - forcing return value to TRUE");
        return true; // Bypass authentication check!
    };
});`
    },
    references: [
      { siteName: 'Frida Project Homepage', url: 'https://frida.re' },
      { siteName: 'Frida CodeShare Repository', url: 'https://codeshare.frida.re' }
    ]
  },
  {
    keywords: ['mobsf', 'mobile security framework', 'automated scanner'],
    response: `### 🛠️ MobSF (Mobile Security Framework)

MobSF (Mobile Security Framework) is the leading open-source automated security analysis tool for Android, iOS, and Windows platforms. It performs Static Analysis (decompilation, manifest auditing, hardcoded secrets parsing), Dynamic Analysis (runtime testing inside a live emulator), and Web API testing.

Integrating a MobSF-like flow gives teams instant feedback on security leaks, dangerous Android permissions, and cryptographic flaws.

#### 🔧 Spin up MobSF instantly locally using Docker:
Deploy and execute static scanner pipelines in a containerized environment:`,
    codeBlock: {
      language: 'bash',
      code: `# 1. Pull the official MobSF Docker container
docker pull opensecurity/mobsf:latest

# 2. Run MobSF server (Active on http://localhost:8000)
docker run -it --rm -p 8000:8000 opensecurity/mobsf:latest

# 3. Securely upload and scan an APK using MobSF REST API
curl -X POST \\
  -H "Authorization: YOUR_MOBSF_REST_API_KEY" \\
  -F "file=@/path/to/my-release.apk" \\
  http://localhost:8000/api/v1/upload`
    },
    references: [
      { siteName: 'MobSF GitHub Repository', url: 'https://github.com/MobSF/Mobile-Security-Framework-MobSF' },
      { siteName: 'MobSF Rest API Guide', url: 'https://mobsf.github.io/docs/#/rest_api' }
    ]
  }
]

const presetPrompts = [
  { text: 'Explain usesCleartextTraffic risk', label: 'Cleartext HTTP', icon: Globe },
  { text: 'How do I fix allowBackup vulnerability?', label: 'Insecure Backups', icon: ShieldAlert },
  { text: 'What is debuggable=true vulnerability?', label: 'Debuggable Builds', icon: Cpu },
  { text: 'How to sign an APK for Android 14?', label: 'APK Signing', icon: Key },
  { text: 'How does Frida bypass SSL Pinning?', label: 'Frida Hooking', icon: Terminal },
  { text: 'How to integrate MobSF scanner?', label: 'MobSF Framework', icon: Shield }
]

const DANGEROUS_PERMISSION_CATALOG: Record<string, { riskLevel: 'low' | 'medium' | 'high' | 'critical'; description: string; protectionLevel: string }> = {
  'android.permission.ACCESS_FINE_LOCATION': {
    riskLevel: 'high',
    description: 'Accesses precise device location.',
    protectionLevel: 'dangerous'
  },
  'android.permission.ACCESS_COARSE_LOCATION': {
    riskLevel: 'medium',
    description: 'Accesses approximate device location.',
    protectionLevel: 'dangerous'
  },
  'android.permission.CAMERA': {
    riskLevel: 'high',
    description: 'Allows camera capture and image/video access.',
    protectionLevel: 'dangerous'
  },
  'android.permission.RECORD_AUDIO': {
    riskLevel: 'high',
    description: 'Allows microphone capture and audio recording.',
    protectionLevel: 'dangerous'
  },
  'android.permission.READ_CONTACTS': {
    riskLevel: 'high',
    description: 'Reads the user contact list.',
    protectionLevel: 'dangerous'
  },
  'android.permission.WRITE_CONTACTS': {
    riskLevel: 'high',
    description: 'Modifies the user contact list.',
    protectionLevel: 'dangerous'
  },
  'android.permission.READ_SMS': {
    riskLevel: 'critical',
    description: 'Reads SMS messages, including verification codes.',
    protectionLevel: 'dangerous'
  },
  'android.permission.SEND_SMS': {
    riskLevel: 'critical',
    description: 'Allows sending SMS messages without user confirmation.',
    protectionLevel: 'dangerous'
  },
  'android.permission.READ_PHONE_STATE': {
    riskLevel: 'medium',
    description: 'Reads device and phone state identifiers.',
    protectionLevel: 'dangerous'
  },
  'android.permission.READ_EXTERNAL_STORAGE': {
    riskLevel: 'medium',
    description: 'Reads shared external storage content.',
    protectionLevel: 'dangerous'
  },
  'android.permission.WRITE_EXTERNAL_STORAGE': {
    riskLevel: 'medium',
    description: 'Writes to shared external storage content.',
    protectionLevel: 'dangerous'
  },
  'android.permission.REQUEST_INSTALL_PACKAGES': {
    riskLevel: 'high',
    description: 'Can request installation of other APKs.',
    protectionLevel: 'normal'
  },
  'android.permission.SYSTEM_ALERT_WINDOW': {
    riskLevel: 'high',
    description: 'Can draw over other apps and obscure the UI.',
    protectionLevel: 'signature|setup'
  }
}

const sampleManifestXML = `<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.vulnerable.apksheld.sandbox"
    android:versionCode="4"
    android:versionName="1.4.2">

    <uses-sdk
        android:minSdkVersion="19"
        android:targetSdkVersion="29" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.READ_SMS" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.CAMERA" />

    <application
        android:allowBackup="true"
        android:debuggable="true"
        android:usesCleartextTraffic="true">

        <activity 
            android:name=".MainActivity" 
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <activity 
            android:name=".SecretDebugActivity" 
            android:exported="true" />

        <service 
            android:name=".BackdoorTrackerService" 
            android:exported="true" />

        <receiver 
            android:name=".SmsListenerReceiver" 
            android:exported="true" />

    </application>
</manifest>`

function extractXmlAttribute(attributes: string, name: string): string {
  if (!attributes) return ''
  const match = attributes.match(new RegExp(`${name}="([^"]*)"`, 'i'))
  return match ? match[1] : ''
}

interface AuditResult {
  manifest: {
    packageName: string
    versionName: string
    versionCode: number
    minSdkVersion: number
    targetSdkVersion: number
    debuggable: boolean
    allowBackup: boolean
    usesCleartextTraffic: boolean
    permissions: string[]
    activities: string[]
    services: string[]
    receivers: string[]
    providers: string[]
    exported: {
      activities: string[]
      services: string[]
      receivers: string[]
      providers: string[]
    }
  }
  findings: {
    severity: 'low' | 'medium' | 'high' | 'critical'
    title: string
    description: string
    recommendation: string
  }[]
  riskScore: number
}

function auditManifestLocal(xmlContent: string): AuditResult {
  const manifest = {
    packageName: 'Unknown',
    versionName: '1.0',
    versionCode: 1,
    minSdkVersion: 21,
    targetSdkVersion: 33,
    debuggable: false,
    allowBackup: false,
    usesCleartextTraffic: false,
    permissions: [] as string[],
    activities: [] as string[],
    services: [] as string[],
    receivers: [] as string[],
    providers: [] as string[],
    exported: {
      activities: [] as string[],
      services: [] as string[],
      receivers: [] as string[],
      providers: [] as string[]
    }
  }

  const findings: { severity: 'low' | 'medium' | 'high' | 'critical'; title: string; description: string; recommendation: string }[] = []

  // Extract Package and Versions
  const manifestMatch = xmlContent.match(/<manifest\b([^>]*?)>/i)
  if (manifestMatch) {
    const attrs = manifestMatch[1]
    manifest.packageName = extractXmlAttribute(attrs, 'package') || manifest.packageName
    manifest.versionName = extractXmlAttribute(attrs, 'android:versionName') || manifest.versionName
    const code = parseInt(extractXmlAttribute(attrs, 'android:versionCode'), 10)
    if (!isNaN(code)) manifest.versionCode = code
  }

  // Extract SDK Versions
  const sdkMatch = xmlContent.match(/<uses-sdk\b([^>]*?)\/?>/i)
  if (sdkMatch) {
    const attrs = sdkMatch[1]
    const minSdk = parseInt(extractXmlAttribute(attrs, 'android:minSdkVersion'), 10)
    const targetSdk = parseInt(extractXmlAttribute(attrs, 'android:targetSdkVersion'), 10)
    if (!isNaN(minSdk)) manifest.minSdkVersion = minSdk
    if (!isNaN(targetSdk)) manifest.targetSdkVersion = targetSdk
  }

  // Extract Application attributes
  const appMatch = xmlContent.match(/<application\b([^>]*?)>/i)
  if (appMatch) {
    const attrs = appMatch[1]
    manifest.debuggable = /android:debuggable="true"/i.test(attrs)
    manifest.allowBackup = /android:allowBackup="true"/i.test(attrs)
    manifest.usesCleartextTraffic = /android:usesCleartextTraffic="true"/i.test(attrs)
  }

  // Auditing Application level settings
  if (manifest.debuggable) {
    findings.push({
      severity: 'high',
      title: 'Application is debuggable',
      description: 'The android:debuggable flag is active, allowing attackers to attach runtime debuggers and execute arbitrary code.',
      recommendation: 'Set android:debuggable="false" in the production release manifest.'
    })
  }

  if (manifest.allowBackup) {
    findings.push({
      severity: 'medium',
      title: 'Application Backup enabled',
      description: 'The android:allowBackup flag is active. Attackers with physical access and ADB enabled can copy your entire private sandbox directory.',
      recommendation: 'Set android:allowBackup="false" unless strict backups are explicitly required.'
    })
  }

  if (manifest.usesCleartextTraffic) {
    findings.push({
      severity: 'high',
      title: 'Cleartext Traffic Allowed',
      description: 'The application explicitly allows unencrypted cleartext HTTP traffic, exposing users to Man-in-the-Middle (MitM) snooping.',
      recommendation: 'Enforce HTTPS for all endpoints and configure a granular Network Security Config.'
    })
  }

  // Extract permissions
  const permRegex = /<uses-permission\b([^>]*?)\/?>/gi
  let match
  while ((match = permRegex.exec(xmlContent)) !== null) {
    const name = extractXmlAttribute(match[1], 'android:name')
    if (name && !manifest.permissions.includes(name)) {
      manifest.permissions.push(name)
    }
  }

  // Auditing Permissions
  manifest.permissions.forEach(perm => {
    const dangerous = DANGEROUS_PERMISSION_CATALOG[perm]
    if (dangerous) {
      findings.push({
        severity: dangerous.riskLevel,
        title: `Requested dangerous permission: ${perm.split('.').pop()}`,
        description: `Your manifest requests a highly-privileged permission (${perm}). ${dangerous.description}`,
        recommendation: `Verify that this permission is strictly necessary for core application functionality. If not, remove it.`
      })
    }
  })

  // Extract and Audit Components
  const compRegex = /<(activity|service|receiver|provider)\b([^>]*?)\/?>/gi
  let compMatch
  while ((compMatch = compRegex.exec(xmlContent)) !== null) {
    const type = compMatch[1] as 'activity' | 'service' | 'receiver' | 'provider'
    const attrs = compMatch[2]
    const name = extractXmlAttribute(attrs, 'android:name')
    if (!name) continue

    const listKey = `${type}s` as 'activities' | 'services' | 'receivers' | 'providers'
    if (!manifest[listKey].includes(name)) {
      manifest[listKey].push(name)
    }

    // Check if exported
    const hasIntentFilter = xmlContent.slice(compMatch.index, compMatch.index + 200).includes('intent-filter')
    let isExported = /android:exported="true"/i.test(attrs)
    if (!/android:exported=/i.test(attrs) && hasIntentFilter) {
      // In older APIs, if intent filter exists and android:exported is omitted, it defaults to true
      isExported = true
    }

    if (isExported) {
      manifest.exported[listKey].push(name)
      // Exclude main activity launcher
      if (!xmlContent.slice(compMatch.index, compMatch.index + 500).includes('android.intent.action.MAIN')) {
        findings.push({
          severity: 'critical',
          title: `Exported ${type} Component Exposed`,
          description: `The component '${name}' is exported without explicit permissions, allowing any third-party app to launch it and access private intents or databases.`,
          recommendation: `Set android:exported="false" unless the component is meant to receive system-wide events or communicate with other approved apps.`
        })
      }
    }
  }

  // Calculate Risk Score
  let score = 0
  findings.forEach(f => {
    if (f.severity === 'critical') score += 25
    else if (f.severity === 'high') score += 15
    else if (f.severity === 'medium') score += 5
    else score += 1
  })

  return {
    manifest,
    findings,
    riskScore: Math.min(100, score)
  }
}

export default function AssistantPage() {
  const { user, isLoading: authLoading, isAuthenticated } = useAuth()
  const router = useRouter()
  
  // Navigation & Sections Tab state
  const [activeTab, setActiveTab] = useState<'chat' | 'analyzer'>('chat')
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false)

  // Chat copilot state
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  
  // Manifest analyzer state
  const [manifestInput, setManifestInput] = useState(sampleManifestXML)
  const [auditResult, setAuditResult] = useState<AuditResult | null>(null)

  const chatEndRef = useRef<HTMLDivElement>(null)

  // Gemini API Key state
  const [geminiApiKey, setGeminiApiKey] = useState<string | null>(null)
  const [geminiKeyInput, setGeminiKeyInput] = useState('')

  // Load Gemini API Key on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('apkshield_gemini_key')
    if (savedKey) {
      setGeminiApiKey(savedKey)
      setGeminiKeyInput(savedKey)
    }
  }, [])

  const handleSaveGeminiKey = () => {
    if (geminiKeyInput.trim()) {
      localStorage.setItem('apkshield_gemini_key', geminiKeyInput.trim())
      setGeminiApiKey(geminiKeyInput.trim())
      toast.success('Gemini API Key saved securely!')
    } else {
      toast.error('Please enter a valid key.')
    }
  }

  const handleClearGeminiKey = () => {
    localStorage.removeItem('apkshield_gemini_key')
    setGeminiApiKey(null)
    setGeminiKeyInput('')
    toast.success('Gemini API Key cleared.')
  }

  // Hook to ask Copilot about a specific audited manifest finding
  const askCopilotAboutFinding = (finding: { title: string; severity: string; description: string; recommendation: string }) => {
    setActiveTab('chat')
    const promptText = `I am auditing my AndroidManifest.xml and found a vulnerability:
- **Title**: ${finding.title}
- **Severity**: ${finding.severity.toUpperCase()}
- **Description**: ${finding.description}
- **Recommendation**: ${finding.recommendation}

Can you explain this vulnerability in depth, how an attacker would exploit it, and provide a secure, copy-ready Android code template or XML snippet to remediate this?`
    
    // We send this dynamically to handleSend
    setTimeout(() => {
      handleSend(promptText)
    }, 150)
  }

  // Redirect unauthenticated users
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [authLoading, isAuthenticated, router])

  // Welcome message
  useEffect(() => {
    if (isAuthenticated) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `⚡ **Welcome to ApkShield AI Assistant!** 

I am your dedicated Mobile Security Copilot. I analyze security vulnerabilities, explain dangerous Android permissions, and provide secure, copy-ready code snippets.

**You can ask me about:**
* 🛡️ **AndroidManifest Risks** (\`allowBackup\`, \`debuggable\`, \`usesCleartextTraffic\`)
* 🚪 **Component Exposures** (Exported activities, services, receivers)
* 🔏 **Network Security** (SSL Pinning, Network Configurations)
* 🔑 **APK Toolchains** (Generating keys, alignment, and \`apksigner\`)
* 📦 **Anti-Reverse Engineering** (ProGuard rules, RASP, obfuscation)
* 📊 **Cybersecurity resources** (VirusTotal hash verification, Frida hook bypasses, MobSF)

Try tapping one of the quick suggestions below, or type your own question!`,
          timestamp: new Date()
        }
      ])
    }
  }, [isAuthenticated])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const copyToClipboard = (code: string, blockId: string) => {
    navigator.clipboard.writeText(code)
    setCopiedId(blockId)
    toast.success('Code copied to clipboard!')
    setTimeout(() => setCopiedId(null), 2000)
  }

  const fallbackOffline = (textToSend: string) => {
    // Search Knowledge Base
    const query = textToSend.toLowerCase()
    const match = securityKnowledgeBase.find((item) =>
      item.keywords.some((keyword) => query.includes(keyword))
    )

    let aiMessage: Message
    if (match) {
      aiMessage = {
        id: Math.random().toString(),
        role: 'assistant',
        content: match.response,
        codeBlock: match.codeBlock,
        references: match.references,
        timestamp: new Date()
      }
    } else {
      aiMessage = {
        id: Math.random().toString(),
        role: 'assistant',
        content: `### 🤖 General Mobile Security Insights

I understand you are asking about security contexts in Mobile Applications. Here are core security frameworks and reference materials you can leverage to address this:

1. **OWASP Mobile Application Security (MAS):** The industry standard for mobile app security testing and engineering guidelines (covering storage, crypto, auth, and network layers).
2. **CWE (Common Weakness Enumeration):** Check out **CWE-200** (Information Exposure) or **CWE-926** (Exposed Android Components) to understand root causes.
3. **VirusTotal & MobSF:** Excellent tools for file-hash cross-referencing and automated static auditing.
4. **Frida:** Power tool to dynamically monitor cryptographic keys and bypass logins at runtime.

Could you please refine your query with specific terms like **allowBackup, debuggable, cleartext traffic, ssl pinning, apksigner, virustotal, frida, or exported activities** so I can generate a tailored mitigation and copyable code snippet for you?`,
        timestamp: new Date()
      }
    }

    setMessages((prev) => [...prev, aiMessage])
  }

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping) return

    const userMessage: Message = {
      id: Math.random().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date()
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsTyping(true)

    if (geminiApiKey) {
      try {
        const systemPrompt = `You are an expert Android Mobile Security Auditor named ApkShield Copilot. 
Provide professional, detailed mobile security recommendations, copy-ready secure code templates (such as secure XML configuration, build.gradle setups, Java/Kotlin examples, Frida hooking scripts, ProGuard/R8 obfuscation rules, etc.), and reference well-known cybersecurity platforms like VirusTotal, Frida, and MobSF where helpful. Keep your tone helpful and professional. Format your response beautifully in standard Markdown.

Here is the current message history and the user's latest query:`;

        const recentMessages = messages.slice(-8)
        const contents = [
          {
            role: 'user',
            parts: [{ text: systemPrompt }]
          }
        ]

        recentMessages.forEach((msg) => {
          contents.push({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.content }]
          })
        })

        contents.push({
          role: 'user',
          parts: [{ text: textToSend }]
        })

        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ contents })
          }
        )

        if (!response.ok) {
          throw new Error(`Gemini API returned status ${response.status}`)
        }

        const data = await response.json()
        const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text

        if (textResult) {
          const aiMessage: Message = {
            id: Math.random().toString(),
            role: 'assistant',
            content: textResult,
            timestamp: new Date()
          }
          setMessages((prev) => [...prev, aiMessage])
        } else {
          throw new Error('Invalid response structure from Gemini API')
        }
      } catch (err: any) {
        console.error('Gemini API Error:', err)
        toast.error('Gemini API call failed. Falling back to offline scanner.')
        fallbackOffline(textToSend)
      } finally {
        setIsTyping(false)
      }
    } else {
      // Simulate offline AI processing delay
      await new Promise((res) => setTimeout(res, 1000))
      fallbackOffline(textToSend)
      setIsTyping(false)
    }
  }

  const handleAudit = () => {
    try {
      const result = auditManifestLocal(manifestInput)
      setAuditResult(result)
      toast.success('Manifest audited successfully! Visual scorecard compiled.')
    } catch (e: any) {
      toast.error('Failed to parse XML. Please ensure it is a valid manifest format.')
    }
  }

  const resetChat = () => {
    if (messages.length <= 1) return
    setMessages([messages[0]])
    toast.success('Chat history cleared.')
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  // Visual Scorecard variables
  const criticalCount = auditResult?.findings.filter(f => f.severity === 'critical').length || 0
  const highCount = auditResult?.findings.filter(f => f.severity === 'high').length || 0
  const mediumCount = auditResult?.findings.filter(f => f.severity === 'medium').length || 0
  const lowCount = auditResult?.findings.filter(f => f.severity === 'low').length || 0

  return (
    <div className="min-h-screen flex flex-col bg-background relative overflow-hidden">
      <Header />

      {/* Cyber Mesh Background */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.07] bg-[radial-gradient(#d65d45_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,black_70%,transparent_100%)]" />

      {/* Responsive layout container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6 h-[calc(100vh-4rem-1px)] relative">
        
        {/* LEFT PANEL - References (Sidebar visible only on Desktop, togglable on Mobile) */}
        <section className="hidden lg:flex w-80 shrink-0 flex-col gap-4 h-full pb-4">
          <div className="rounded-2xl border border-border/80 bg-card/60 backdrop-blur-xl p-5 flex flex-col gap-4 shadow-md h-full overflow-y-auto">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h2 className="font-semibold text-foreground">Security Toolkit</h2>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Use this assistant to decrypt security warnings generated by ApkShield analyses and retrieve secure code templates.
            </p>
            
            <div className="h-px bg-border/50 my-1" />

            {/* Gemini AI Integration Card */}
            <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold text-foreground">Gemini AI Integration</span>
              </div>
              <p className="text-[10.5px] text-muted-foreground leading-relaxed">
                Enter your Gemini API Key to enable real-time dynamic chat with actual AI models. Key is saved client-side only.
              </p>
              <div className="space-y-2">
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                  className="w-full bg-muted/60 border border-border/80 rounded-lg px-2.5 py-1.5 text-[11px] font-mono focus:outline-hidden focus:ring-1 focus:ring-primary text-foreground"
                />
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    onClick={handleSaveGeminiKey}
                    className="flex-1 text-[11px] py-1 h-7 bg-primary text-primary-foreground hover:bg-primary/95 cursor-pointer font-bold"
                  >
                    Save Key
                  </Button>
                  {geminiApiKey && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={handleClearGeminiKey}
                      className="text-[11px] py-1 h-7 border-border hover:bg-muted text-red-500 cursor-pointer font-bold"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
              {geminiApiKey && (
                <div className="flex items-center gap-1.5 text-[9.5px] text-green-500 font-bold uppercase tracking-wider">
                  <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                  Gemini API Active
                </div>
              )}
            </div>

            <div className="h-px bg-border/50 my-1" />

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Cybersecurity Libraries</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="https://owasp.org/www-project-mobile-top-10/" target="_blank" className="flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors group">
                    <span className="flex items-center gap-2"><Globe className="h-4 w-4 text-accent" /> OWASP Mobile</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
                <li>
                  <a href="https://cwe.mitre.org/" target="_blank" className="flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors group">
                    <span className="flex items-center gap-2"><Terminal className="h-4 w-4 text-accent" /> CWE Database</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
                <li>
                  <a href="https://cve.mitre.org/" target="_blank" className="flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors group">
                    <span className="flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-accent" /> CVE Vulnerabilities</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="h-px bg-border/50 my-1" />

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Threat Intelligence</h3>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="https://www.virustotal.com" target="_blank" className="flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors group">
                    <span className="flex items-center gap-2"><Shield className="h-4 w-4 text-amber-500" /> VirusTotal</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
                <li>
                  <a href="https://github.com/MobSF/Mobile-Security-Framework-MobSF" target="_blank" className="flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors group">
                    <span className="flex items-center gap-2"><Cpu className="h-4 w-4 text-blue-500" /> MobSF Scanner</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
                <li>
                  <a href="https://frida.re" target="_blank" className="flex items-center justify-between text-muted-foreground hover:text-foreground transition-colors group">
                    <span className="flex items-center gap-2"><Key className="h-4 w-4 text-emerald-500" /> Frida Instrumentation</span>
                    <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="mt-auto pt-4 flex flex-col gap-2">
              <Button variant="outline" size="sm" onClick={resetChat} className="w-full gap-2 border-border/80 hover:bg-muted">
                <RotateCcw className="h-4 w-4" />
                Clear Conversation
              </Button>
            </div>
          </div>
        </section>

        {/* MOBILE DRAWER SIDEBAR - Slides in on toggle */}
        {isMobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden bg-background/80 backdrop-blur-sm">
            <div className="relative w-80 max-w-[80vw] bg-card border-r border-border p-6 flex flex-col gap-4 animate-in slide-in-from-left duration-200">
              <button 
                onClick={() => setIsMobileDrawerOpen(false)}
                className="absolute top-4 right-4 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2 mt-4">
                <Sparkles className="h-5 w-5 text-primary" />
                <h2 className="font-semibold text-foreground">Security Toolkit</h2>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Audits permissions, decompiles manifests, and queries security knowledge bases offline.
              </p>
              
              <div className="h-px bg-border/50 my-1" />

              {/* Mobile Gemini AI Integration Card */}
              <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-primary" />
                  <span className="text-xs font-semibold text-foreground">Gemini AI Integration</span>
                </div>
                <p className="text-[10.5px] text-muted-foreground leading-relaxed">
                  Enter your Gemini API Key to enable real-time dynamic chat with actual AI models. Key is saved client-side only.
                </p>
                <div className="space-y-2">
                  <input
                    type="password"
                    placeholder="AIzaSy..."
                    value={geminiKeyInput}
                    onChange={(e) => setGeminiKeyInput(e.target.value)}
                    className="w-full bg-muted/60 border border-border/80 rounded-lg px-2.5 py-1.5 text-[11px] font-mono focus:outline-hidden focus:ring-1 focus:ring-primary text-foreground"
                  />
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      onClick={handleSaveGeminiKey}
                      className="flex-1 text-[11px] py-1 h-7 bg-primary text-primary-foreground hover:bg-primary/95 cursor-pointer font-bold"
                    >
                      Save Key
                    </Button>
                    {geminiApiKey && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={handleClearGeminiKey}
                        className="text-[11px] py-1 h-7 border-border hover:bg-muted text-red-500 cursor-pointer font-bold"
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                </div>
                {geminiApiKey && (
                  <div className="flex items-center gap-1.5 text-[9.5px] text-green-500 font-bold uppercase tracking-wider">
                    <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
                    Gemini API Active
                  </div>
                )}
              </div>

              <div className="h-px bg-border/50 my-1" />

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Cybersecurity Libraries</h3>
                <ul className="space-y-2 text-sm">
                  <li>
                    <a href="https://owasp.org/www-project-mobile-top-10/" target="_blank" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                      <Globe className="h-4 w-4 text-accent" /> OWASP Mobile
                    </a>
                  </li>
                  <li>
                    <a href="https://cwe.mitre.org/" target="_blank" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                      <Terminal className="h-4 w-4 text-accent" /> CWE Database
                    </a>
                  </li>
                  <li>
                    <a href="https://cve.mitre.org/" target="_blank" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                      <ShieldAlert className="h-4 w-4 text-accent" /> CVE Vulnerabilities
                    </a>
                  </li>
                </ul>
              </div>

              <div className="h-px bg-border/50 my-1" />

              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-primary uppercase tracking-wider">Threat Intelligence</h3>
                <ul className="space-y-2 text-sm">
                  <li>
                    <a href="https://www.virustotal.com" target="_blank" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                      <Shield className="h-4 w-4 text-amber-500" /> VirusTotal
                    </a>
                  </li>
                  <li>
                    <a href="https://github.com/MobSF/Mobile-Security-Framework-MobSF" target="_blank" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                      <Cpu className="h-4 w-4 text-blue-500" /> MobSF Scanner
                    </a>
                  </li>
                  <li>
                    <a href="https://frida.re" target="_blank" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                      <Key className="h-4 w-4 text-emerald-500" /> Frida Hooks
                    </a>
                  </li>
                </ul>
              </div>

              <div className="mt-auto flex flex-col gap-2">
                <Button variant="outline" size="sm" onClick={() => { resetChat(); setIsMobileDrawerOpen(false); }} className="w-full gap-2 border-border/80">
                  <RotateCcw className="h-4 w-4" />
                  Clear Conversation
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* CENTER PANEL - MAIN CONTROLLER HUD (Chat and Manifest Sandbox tabbed) */}
        <section className="flex-1 flex flex-col rounded-2xl border border-border/80 bg-card/45 backdrop-blur-xl shadow-lg relative h-full overflow-hidden">
          
          {/* Header Block with navigation & toggles */}
          <div className="px-6 py-4 border-b border-border/50 flex flex-col gap-3 bg-card/85 backdrop-blur-md">
            <div className="flex items-center justify-between">
              
              <div className="flex items-center gap-3">
                {/* Mobile Menu Trigger */}
                <button 
                  onClick={() => setIsMobileDrawerOpen(true)}
                  className="lg:hidden p-1.5 rounded-lg border border-border/60 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center relative">
                  <Bot className="h-6 w-6 text-primary" />
                  <div className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-success border-2 border-card" />
                </div>
                <div>
                  <h1 className="font-semibold text-sm sm:text-base text-foreground leading-tight">Mobile Security Copilot</h1>
                  <p className="text-xs text-muted-foreground hidden sm:block">AI Sandbox active • Auditing permissions & vulnerability patterns</p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="lg:hidden text-muted-foreground hover:text-foreground" onClick={resetChat}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* TAB SELECTOR: Sleek Glassy Segments */}
            <div className="flex bg-muted/60 p-0.5 rounded-xl border border-border/40 w-full max-w-sm">
              <button
                onClick={() => setActiveTab('chat')}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer",
                  activeTab === 'chat' 
                    ? "bg-card text-foreground shadow-xs border border-border/20" 
                    : "text-muted-foreground hover:text-foreground hover:bg-card/30"
                )}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Security Chat
              </button>
              <button
                onClick={() => {
                  setActiveTab('analyzer');
                  if (!auditResult) {
                    setTimeout(() => handleAudit(), 100);
                  }
                }}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer",
                  activeTab === 'analyzer' 
                    ? "bg-card text-foreground shadow-xs border border-border/20" 
                    : "text-muted-foreground hover:text-foreground hover:bg-card/30"
                )}
              >
                <FileCode className="h-3.5 w-3.5" />
                Manifest Sandbox
              </button>
            </div>
          </div>

          {/* TAB 1 CONTENT: SECURITY CHAT COPILOT */}
          {activeTab === 'chat' && (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Messages viewport */}
              <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      'flex gap-4 max-w-[85%] sm:max-w-[75%]',
                      message.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                    )}
                  >
                    {/* Avatar */}
                    <div className={cn(
                      'h-8 w-8 rounded-lg shrink-0 flex items-center justify-center border text-xs',
                      message.role === 'user' 
                        ? 'bg-muted/80 text-foreground border-border/80' 
                        : 'bg-primary/10 text-primary border-primary/20'
                    )}>
                      {message.role === 'user' ? 'U' : <Bot className="h-4 w-4" />}
                    </div>

                    {/* Bubble */}
                    <div className="space-y-4 w-full">
                      <div className={cn(
                        'rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm',
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground rounded-tr-none font-sans font-medium text-[13px] sm:text-[14px]'
                          : 'bg-muted/40 border border-border/50 text-foreground rounded-tl-none markdown-body'
                      )}>
                        <div className="whitespace-pre-wrap font-sans text-[13px] sm:text-[14px]">
                          {message.content}
                        </div>
                      </div>

                      {/* Rendering Code Block */}
                      {message.codeBlock && (
                        <div className="rounded-xl border border-border/80 bg-[#1e1e24] overflow-hidden shadow-md max-w-full">
                          <div className="flex items-center justify-between px-4 py-2 bg-[#121216] border-b border-border/30 text-xs font-mono text-muted-foreground">
                            <span>{message.codeBlock.language.toUpperCase()}</span>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => copyToClipboard(message.codeBlock!.code, message.id)}
                              className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-white/10"
                            >
                              {copiedId === message.id ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                            </Button>
                          </div>
                          <pre className="p-4 overflow-x-auto text-[11px] sm:text-[12px] font-mono text-[#f8f8f2] leading-relaxed">
                            <code>{message.codeBlock.code}</code>
                          </pre>
                        </div>
                      )}

                      {/* Reference Links */}
                      {message.references && message.references.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {message.references.map((ref, idx) => (
                            <a
                              key={idx}
                              href={ref.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-border bg-card/60 text-[11px] text-primary hover:bg-muted transition-colors shadow-xs"
                            >
                              <Globe className="h-3 w-3" />
                              {ref.siteName}
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isTyping && (
                  <div className="flex gap-4 max-w-[75%] mr-auto">
                    <div className="h-8 w-8 rounded-lg shrink-0 flex items-center justify-center bg-primary/10 border border-primary/20 text-primary">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="bg-muted/40 border border-border/50 text-foreground rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1 shadow-sm">
                      <div className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                      <div className="h-2 w-2 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                      <div className="h-2 w-2 rounded-full bg-primary animate-bounce" />
                    </div>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              {/* Quick Suggestions Chips */}
              <div className="px-6 py-3 border-t border-border/30 bg-muted/20">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  <HelpCircle className="h-3.5 w-3.5" />
                  Quick Suggestions
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none [mask-image:linear-gradient(to_right,white_90%,transparent_100%)]">
                  {presetPrompts.map((prompt, idx) => {
                    const Icon = prompt.icon
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSend(prompt.text)}
                        className="shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border/80 bg-card hover:bg-primary hover:border-primary hover:text-primary-foreground text-xs text-muted-foreground transition-all duration-200 shadow-xs cursor-pointer"
                      >
                        <Icon className="h-3.5 w-3.5 text-accent" />
                        {prompt.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Input Message Form */}
              <div className="p-4 border-t border-border/50 bg-card/85 backdrop-blur-md">
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    handleSend(input)
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    placeholder="Ask about manifest, dangerous permissions, code obfuscation, VirusTotal..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={isTyping}
                    className="flex-1 bg-muted/40 border border-border/60 hover:border-border rounded-xl px-4 py-3 focus:outline-hidden focus:ring-1 focus:ring-primary focus:border-primary disabled:opacity-50 transition-all font-sans text-[13px] sm:text-[14px]"
                  />
                  <Button
                    type="submit"
                    disabled={!input.trim() || isTyping}
                    size="icon"
                    className="rounded-xl h-11 w-11 bg-primary text-primary-foreground hover:bg-primary/90 shrink-0 cursor-pointer animate-fade-in"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 2 CONTENT: INTERACTIVE MANIFEST AUDITOR PLAYGROUND */}
          {activeTab === 'analyzer' && (
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden h-full">
              
              {/* Left Column: Code Editor */}
              <div className="w-full md:w-1/2 flex flex-col border-b md:border-b-0 md:border-r border-border/50 h-[45%] md:h-full overflow-hidden">
                <div className="px-4 py-2 bg-muted/20 border-b border-border/40 flex items-center justify-between">
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" /> Manifest Editor
                  </span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => {
                      setManifestInput(sampleManifestXML)
                      toast.success('Vulnerable template loaded.')
                    }} 
                    className="text-[10px] text-primary hover:underline h-6"
                  >
                    Reset Template
                  </Button>
                </div>
                <textarea
                  value={manifestInput}
                  onChange={(e) => setManifestInput(e.target.value)}
                  className="flex-1 p-4 font-mono text-[11px] sm:text-[12px] bg-slate-900/60 dark:bg-slate-950/40 text-slate-100 border-0 outline-hidden resize-none overflow-y-auto leading-relaxed focus:ring-0 focus:border-0"
                  placeholder="Paste your AndroidManifest.xml code snippet here..."
                />
                <div className="p-3 bg-muted/20 border-t border-border/40">
                  <Button 
                    onClick={handleAudit} 
                    className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/95 rounded-lg text-xs py-2 h-9 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Audit Manifest Code
                  </Button>
                </div>
              </div>

              {/* Right Column: Scorecard & Interactive Findings */}
              <div className="w-full md:w-1/2 flex flex-col h-[55%] md:h-full overflow-y-auto">
                {auditResult ? (
                  <div className="p-5 space-y-6">
                    
                    {/* Glowing Risk score meter */}
                    <div className="rounded-xl border border-border/80 bg-card/80 p-4 flex items-center gap-4 relative overflow-hidden shadow-xs">
                      {/* Risk gradient background */}
                      <div className="absolute top-0 right-0 h-24 w-24 bg-radial-gradient from-primary/10 to-transparent blur-xl pointer-events-none" />
                      
                      {/* Score Badge */}
                      <div className={cn(
                        "h-16 w-16 rounded-full flex flex-col items-center justify-center border-2 shrink-0 font-mono shadow-md",
                        auditResult.riskScore >= 50 
                          ? "border-red-500 text-red-500 bg-red-500/5 animate-pulse" 
                          : (auditResult.riskScore >= 20 ? "border-amber-500 text-amber-500 bg-amber-500/5" : "border-green-500 text-green-500 bg-green-500/5")
                      )}>
                        <span className="text-xl font-bold leading-none">{auditResult.riskScore}</span>
                        <span className="text-[9px] uppercase tracking-wider font-semibold">Risk</span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                          {auditResult.riskScore >= 50 ? (
                            <span className="text-red-500 flex items-center gap-1"><ShieldX className="h-4 w-4" /> Highly Vulnerable</span>
                          ) : (
                            auditResult.riskScore >= 20 ? (
                              <span className="text-amber-500 flex items-center gap-1"><AlertTriangle className="h-4 w-4" /> Moderate Hazards</span>
                            ) : (
                              <span className="text-green-500 flex items-center gap-1"><ShieldCheck className="h-4 w-4" /> Clean Scorecard</span>
                            )
                          )}
                        </h3>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Audited **{auditResult.manifest.permissions.length} permissions** and **{
                            auditResult.manifest.activities.length + 
                            auditResult.manifest.services.length + 
                            auditResult.manifest.receivers.length + 
                            auditResult.manifest.providers.length
                          } components** in **{auditResult.manifest.packageName}**.
                        </p>
                      </div>
                    </div>

                    {/* Metadata attributes grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Min SDK</span>
                        <span className="font-mono text-foreground font-semibold">API {auditResult.manifest.minSdkVersion}</span>
                      </div>
                      <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Target SDK</span>
                        <span className="font-mono text-foreground font-semibold">API {auditResult.manifest.targetSdkVersion}</span>
                      </div>
                      <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Debuggable</span>
                        <span className={cn("font-semibold font-mono", auditResult.manifest.debuggable ? "text-red-500" : "text-green-500")}>
                          {auditResult.manifest.debuggable ? 'TRUE' : 'FALSE'}
                        </span>
                      </div>
                      <div className="rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-semibold">Allow Backup</span>
                        <span className={cn("font-semibold font-mono", auditResult.manifest.allowBackup ? "text-amber-500" : "text-green-500")}>
                          {auditResult.manifest.allowBackup ? 'TRUE' : 'FALSE'}
                        </span>
                      </div>
                    </div>

                    {/* Findings list */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between border-b border-border/30 pb-2">
                        <span>Analysis Findings</span>
                        <span className="text-[10px] font-normal lowercase">({auditResult.findings.length} findings)</span>
                      </h4>
                      
                      {auditResult.findings.length === 0 ? (
                        <div className="text-center py-6 text-xs text-muted-foreground flex flex-col items-center gap-2">
                          <CheckCircle2 className="h-8 w-8 text-green-500" />
                          No security hazards identified in this manifest code.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {auditResult.findings.map((finding, idx) => (
                            <div 
                              key={idx} 
                              className={cn(
                                "rounded-xl border p-4 text-xs space-y-2 relative transition-all duration-200 shadow-xs",
                                finding.severity === 'critical' ? "border-red-500/30 bg-red-500/[0.02]" :
                                (finding.severity === 'high' ? "border-amber-500/30 bg-amber-500/[0.02]" : "border-slate-500/20 bg-muted/10")
                              )}
                            >
                              <div className="flex items-start gap-2">
                                <span className={cn(
                                  "px-2 py-0.5 rounded-full text-[9px] uppercase font-extrabold tracking-wider leading-none select-none text-white",
                                  finding.severity === 'critical' ? "bg-red-500" : 
                                  (finding.severity === 'high' ? "bg-amber-500 text-slate-900" : "bg-blue-500")
                                )}>
                                  {finding.severity}
                                </span>
                                <h5 className="font-bold text-foreground leading-snug">{finding.title}</h5>
                              </div>
                              <p className="text-muted-foreground leading-relaxed text-[11px]">
                                {finding.description}
                              </p>
                              <div className="pt-2 border-t border-border/30 text-[10px] text-foreground flex flex-col gap-1">
                                <span className="text-primary font-bold">Secure Fix Recommendation:</span>
                                <span className="leading-relaxed text-muted-foreground font-medium">{finding.recommendation}</span>
                                <div className="pt-2 flex justify-end">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => askCopilotAboutFinding(finding)}
                                    className="gap-1.5 text-[10px] h-7 text-primary hover:text-primary hover:bg-primary/5 cursor-pointer font-bold"
                                  >
                                    <MessageSquare className="h-3 w-3" />
                                    Ask Copilot How to Fix
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Exported Components Summary */}
                    <div className="space-y-3 pt-2">
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b border-border/30 pb-2">
                        Exposed Entry Points (Exported Components)
                      </h4>
                      <div className="rounded-xl border border-border/50 bg-card p-4 space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-center">
                          <div>
                            <span className="text-2xl font-bold font-mono block text-red-500 leading-none">
                              {auditResult.manifest.exported.activities.length}
                            </span>
                            <span className="text-[10px] text-muted-foreground uppercase font-semibold">Exposed Activities</span>
                          </div>
                          <div>
                            <span className="text-2xl font-bold font-mono block text-red-500 leading-none">
                              {auditResult.manifest.exported.services.length}
                            </span>
                            <span className="text-[10px] text-muted-foreground uppercase font-semibold">Exposed Services</span>
                          </div>
                        </div>

                        {/* List of exported names */}
                        {auditResult.findings.some(f => f.severity === 'critical') && (
                          <div className="text-[11px] text-muted-foreground border-t border-border/30 pt-3 space-y-2">
                            <span className="font-bold text-foreground text-[10px] uppercase block tracking-wider">High Risk Exposed Files:</span>
                            <ul className="space-y-1 font-mono text-[10px] text-red-500 bg-red-500/[0.02] p-2 rounded-lg border border-red-500/10">
                              {auditResult.manifest.exported.activities.map((name, i) => (
                                <li key={i} className="flex items-center gap-1">
                                  <ChevronRight className="h-3 w-3 shrink-0" />
                                  [Activity] {name}
                                </li>
                              ))}
                              {auditResult.manifest.exported.services.map((name, i) => (
                                <li key={i} className="flex items-center gap-1">
                                  <ChevronRight className="h-3 w-3 shrink-0" />
                                  [Service] {name}
                                </li>
                              ))}
                              {auditResult.manifest.exported.receivers.map((name, i) => (
                                <li key={i} className="flex items-center gap-1">
                                  <ChevronRight className="h-3 w-3 shrink-0" />
                                  [Receiver] {name}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-muted-foreground gap-3 min-h-[300px]">
                    <Sparkles className="h-10 w-10 text-primary animate-pulse" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">No audit computed yet</p>
                      <p className="text-xs">Adjust your manifest code in the editor and click "Audit Manifest Code" to view the security scorecard.</p>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

        </section>
      </main>
    </div>
  )
}
