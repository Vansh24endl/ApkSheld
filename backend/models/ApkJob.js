const mongoose = require('mongoose');

const VulnerabilitySchema = new mongoose.Schema({
  type: String,
  title: String,
  severity: { type: String, enum: ['low', 'medium', 'high', 'critical'] },
  description: String,
  recommendation: String,
  location: String,
  cweId: String
}, { _id: false });

const PermissionAnalysisSchema = new mongoose.Schema({
  permission: String,
  isRisky: Boolean,
  riskLevel: { type: String, enum: ['low', 'medium', 'high', 'critical'] },
  description: String,
  protectionLevel: String
}, { _id: false });

const ManifestSchema = new mongoose.Schema({
  packageName: String,
  versionName: String,
  versionCode: Number,
  minSdkVersion: Number,
  targetSdkVersion: Number,
  permissions: { type: [String], default: [] },
  activities: { type: [String], default: [] },
  services: { type: [String], default: [] },
  receivers: { type: [String], default: [] },
  providers: { type: [String], default: [] },
  exported: {
    activities: { type: [String], default: [] },
    services: { type: [String], default: [] },
    receivers: { type: [String], default: [] },
    providers: { type: [String], default: [] }
  },
  debuggable: { type: Boolean, default: false },
  allowBackup: { type: Boolean, default: false }
}, { _id: false });

const ApkJobSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  filename: { type: String, required: true },
  originalFilePath: String,
  modifiedFilePath: String,
  status: { 
    type: String, 
    enum: [
      'Pending', 
      'Validity Check Failed',
      'Assessing Security',
      'Analysis Failed',
      'Awaiting Review', 
      'Approved',
      'Rejected',
      'Injecting Layers',
      'Injection Failed',
      'Testing Compatibility',
      'Validation Failed',
      'Completed'
    ],
    default: 'Pending'
  },
  layers: [String], // e.g., ['Obfuscation', 'Anti-Tamper', 'Encryption']
  report: {
    staticAnalysis: String,
    manifestExtracted: Boolean,
    minSdkVersion: Number,
    targetSdkVersion: Number,
    manifest: ManifestSchema,
    permissions: { type: [PermissionAnalysisSchema], default: [] },
    vulnerabilities: { type: [VulnerabilitySchema], default: [] }
  },
  logs: [{
    stage: String,
    message: String,
    timestamp: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('ApkJob', ApkJobSchema);