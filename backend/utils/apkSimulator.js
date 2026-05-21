const delay = ms => new Promise(res => setTimeout(res, ms));

const PERMISSION_CATALOG = [
  {
    permission: 'android.permission.INTERNET',
    isRisky: false,
    riskLevel: 'low',
    description: 'Allows network communication.',
    protectionLevel: 'normal'
  },
  {
    permission: 'android.permission.ACCESS_FINE_LOCATION',
    isRisky: true,
    riskLevel: 'high',
    description: 'Accesses precise device location.',
    protectionLevel: 'dangerous'
  },
  {
    permission: 'android.permission.CAMERA',
    isRisky: true,
    riskLevel: 'high',
    description: 'Allows camera capture and image/video access.',
    protectionLevel: 'dangerous'
  },
  {
    permission: 'android.permission.RECORD_AUDIO',
    isRisky: true,
    riskLevel: 'high',
    description: 'Allows microphone capture and audio recording.',
    protectionLevel: 'dangerous'
  },
  {
    permission: 'android.permission.READ_CONTACTS',
    isRisky: true,
    riskLevel: 'high',
    description: 'Reads the user contact list.',
    protectionLevel: 'dangerous'
  },
  {
    permission: 'android.permission.READ_SMS',
    isRisky: true,
    riskLevel: 'critical',
    description: 'Reads SMS messages and verification codes.',
    protectionLevel: 'dangerous'
  }
];

function buildMockManifest(hash) {
  const baseName = `com.example.apksheld.${hash.toString(16).slice(-6)}`;
  const packageName = `com.example.apksheld.${Math.abs(hash % 10000)}`;

  const activities = [
    `${baseName}.MainActivity`,
    `${baseName}.LoginActivity`,
    `${baseName}.DashboardActivity`
  ];
  const services = [`${baseName}.SyncService`, `${baseName}.NotificationService`];
  const receivers = [`${baseName}.BootReceiver`];
  const providers = [`${baseName}.FileProvider`];

  const exported = {
    activities: hash % 2 === 0 ? [activities[0]] : [activities[1]],
    services: hash % 3 === 0 ? [services[0]] : [],
    receivers: hash % 5 === 0 ? [receivers[0]] : [],
    providers: hash % 7 === 0 ? [providers[0]] : []
  };

  const permissions = PERMISSION_CATALOG.filter((permission, index) => (hash + index) % 2 === 0 || permission.isRisky);

  return {
    packageName,
    versionName: `1.${Math.abs(hash % 9)}.${Math.abs(hash % 20)}`,
    versionCode: Math.abs(hash % 900) + 1,
    minSdkVersion: 21 + (Math.abs(hash) % 4),
    targetSdkVersion: 33,
    permissions: permissions.map(permission => permission.permission),
    activities,
    services,
    receivers,
    providers,
    exported,
    debuggable: hash % 2 === 0,
    allowBackup: hash % 3 !== 0
  };
}

exports.runApkSimulation = async (action, data) => {
  await delay(2000); // Simulate processing time

  if (action === 'analyse') {
    const hash = (data || "").split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    const manifest = buildMockManifest(hash);
    const permissions = PERMISSION_CATALOG.filter((permission, index) => manifest.permissions.includes(permission.permission) || (hash + index) % 2 === 0);

    const vulns = [];
    if (manifest.debuggable) {
      vulns.push({
        type: 'Security Misconfig',
        title: 'Application is debuggable',
        severity: 'high',
        description: 'The simulated app is marked debuggable.',
        recommendation: 'Disable debuggable mode in production builds.',
        location: 'AndroidManifest.xml',
        cweId: 'CWE-489'
      });
    }
    if (manifest.allowBackup) {
      vulns.push({
        type: 'Data Leakage',
        title: 'App backup is enabled',
        severity: 'medium',
        description: 'android:allowBackup is enabled in the simulated manifest.',
        recommendation: 'Disable allowBackup unless required for a supported backup flow.',
        location: 'AndroidManifest.xml',
        cweId: 'CWE-921'
      });
    }
    if (manifest.exported.activities.length || manifest.exported.services.length || manifest.exported.receivers.length || manifest.exported.providers.length) {
      vulns.push({
        type: 'Component Exposure',
        title: 'Exported components detected',
        severity: 'critical',
        description: 'The simulated manifest contains exported components.',
        recommendation: 'Reduce exported surface area and guard entry points with permissions.',
        location: `AndroidManifest.xml:${(manifest.exported.activities[0] || manifest.exported.services[0] || manifest.exported.receivers[0] || manifest.exported.providers[0])}`,
        cweId: 'CWE-926'
      });
    }
    if (hash % 5 === 0) {
      vulns.push({
        type: 'Insecure Crypto',
        title: 'Weak cipher usage simulated',
        severity: 'high',
        description: 'A weak cipher pattern was found in the simulated bytecode scan.',
        recommendation: 'Replace weak crypto with authenticated encryption.',
        location: 'smali/com/example/Security.smali:84',
        cweId: 'CWE-327'
      });
    }
    if (hash % 7 === 0) {
      vulns.push({
        type: 'Secret Exposure',
        title: 'Secret-like string simulated',
        severity: 'critical',
        description: 'A secret-like token was found during simulation.',
        recommendation: 'Move secrets out of the application binary.',
        location: 'smali/com/example/Auth.smali:112',
        cweId: 'CWE-798'
      });
    }
    if (vulns.length === 0) {
      vulns.push({
        type: 'Clean',
        title: 'No simulated findings',
        severity: 'low',
        description: 'No vulnerabilities were simulated for this APK hash.',
        recommendation: 'Appears secure.',
        location: 'AndroidManifest.xml'
      });
    }

    return {
      success: true,
      report: {
        staticAnalysis: "Completed (Simulated)",
        manifestExtracted: true,
        minSdkVersion: manifest.minSdkVersion,
        targetSdkVersion: manifest.targetSdkVersion,
        manifest,
        permissions,
        vulnerabilities: vulns
      }
    };
  }

  if (action === 'inject' || action === 'test') {
    return { success: true };
  }

  return { success: false };
};
