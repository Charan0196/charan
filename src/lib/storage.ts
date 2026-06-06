import fs from 'fs';
import path from 'path';

let DATA_DIR = path.join(process.cwd(), 'data');
let RECORDS_FILE = path.join(DATA_DIR, 'records.json');
const UPLOADS_DIR = path.join(process.cwd(), 'public', 'uploads');

const isVercel = !!process.env.VERCEL || process.env.NODE_ENV === 'production';
if (isVercel) {
  DATA_DIR = '/tmp';
  RECORDS_FILE = path.join(DATA_DIR, 'records.json');
}

export interface FieldData {
  value: string | number;
  confidence: number;
  validated?: boolean;
  manuallyEdited?: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ExtractionRecord {
  id: string;
  fileName: string;
  fileType: 'image' | 'pdf';
  filePath: string;
  uploadedAt: string;
  status: 'pending' | 'extracting' | 'review' | 'approved' | 'rejected';
  extractedAt?: string;
  reviewedAt?: string;
  fields: {
    date: FieldData;
    shift: FieldData;
    employeeNumber: FieldData;
    operationCode: FieldData;
    machineNumber: FieldData;
    workOrderNumber: FieldData;
    quantityProduced: FieldData;
    timeTaken: FieldData;
    supervisorName: FieldData;
    remarks: FieldData;
  };
  validationErrors: ValidationError[];
  rawText: string;
  overallConfidence: number;
}

function ensureDirectories() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!isVercel && !fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
  } catch (err) {
    console.error('Error ensuring directories, proceeding with ephemeral storage:', err);
  }
}

function seedSampleRecords() {
  const sampleRecords: ExtractionRecord[] = [
    {
      id: "demo-sample-1",
      fileName: "BiztelAI_Sample_Manufacturing_Log.pdf",
      fileType: "pdf",
      filePath: "/BiztelAI_Sample_Manufacturing_Log.pdf",
      uploadedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
      status: "approved",
      extractedAt: new Date(Date.now() - 3600000 * 24 + 10000).toISOString(),
      fields: {
        date: { value: new Date(Date.now() - 3600000 * 24).toISOString().split('T')[0], confidence: 0.95 },
        shift: { value: "B", confidence: 0.92 },
        employeeNumber: { value: "EMP-1024", confidence: 0.96 },
        operationCode: { value: "OP-221", confidence: 0.90 },
        machineNumber: { value: "MCH-003", confidence: 0.94 },
        workOrderNumber: { value: "WO-78451", confidence: 0.93 },
        quantityProduced: { value: 520, confidence: 0.95 },
        timeTaken: { value: "07:30", confidence: 0.88 },
        supervisorName: { value: "R. Kumar", confidence: 0.85 },
        remarks: { value: "Minor vibration observed during startup.", confidence: 0.90 }
      },
      validationErrors: [],
      rawText: "Date: 05/06/2026\nShift: B\nEmployee Number: EMP-1024\nMachine Number: MCH-003\nWork Order Number: WO-78451\nOperation Code: OP-221\nQuantity Produced: 520\nTime Taken: 07:30\nSupervisor Name: R. Kumar\nRemarks: Minor vibration observed during startup.",
      overallConfidence: 0.92
    },
    {
      id: "demo-sample-2",
      fileName: "sample_log_warnings.jpg",
      fileType: "image",
      filePath: "/sample_manufacturing_log.html",
      uploadedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      status: "review",
      extractedAt: new Date(Date.now() - 3600000 * 2 + 15000).toISOString(),
      fields: {
        date: { value: new Date().toISOString().split('T')[0], confidence: 0.55 },
        shift: { value: "Night", confidence: 0.48 },
        employeeNumber: { value: "EMP-1025", confidence: 0.88 },
        operationCode: { value: "", confidence: 0.1 },
        machineNumber: { value: "MC-XYZ", confidence: 0.45 },
        workOrderNumber: { value: "WO-999", confidence: 0.50 },
        quantityProduced: { value: 120000, confidence: 0.72 },
        timeTaken: { value: "12:00", confidence: 0.65 },
        supervisorName: { value: "", confidence: 0.1 },
        remarks: { value: "Needs supervisor signoff.", confidence: 0.90 }
      },
      validationErrors: [
        { field: "shift", message: "Low confidence value (48%)", severity: "warning" },
        { field: "machineNumber", message: "Low confidence value (45%)", severity: "warning" },
        { field: "workOrderNumber", message: "Low confidence value (50%)", severity: "warning" },
        { field: "quantityProduced", message: "Suspiciously high quantity (>100,000)", severity: "warning" },
        { field: "workOrderNumber", message: "Work order 'WO-999' does not match standard pattern (e.g. WO-12345)", severity: "warning" },
        { field: "machineNumber", message: "Machine identifier 'MC-XYZ' does not match standard pattern (e.g. MCH-123)", severity: "warning" }
      ],
      rawText: "Quantity: 120000\nShift: Night\nMachine: MC-XYZ\nWO: WO-999",
      overallConfidence: 0.54
    }
  ];
  try {
    fs.writeFileSync(RECORDS_FILE, JSON.stringify(sampleRecords, null, 2));
  } catch (err) {
    console.error('Error seeding sample records:', err);
  }
}

export function getAllRecords(): ExtractionRecord[] {
  ensureDirectories();
  if (!fs.existsSync(RECORDS_FILE)) {
    seedSampleRecords();
  }
  try {
    const data = fs.readFileSync(RECORDS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}


export function getRecord(id: string): ExtractionRecord | null {
  const records = getAllRecords();
  return records.find(r => r.id === id) || null;
}

export function saveRecord(record: ExtractionRecord): void {
  ensureDirectories();
  const records = getAllRecords();
  const idx = records.findIndex(r => r.id === record.id);
  if (idx >= 0) {
    records[idx] = record;
  } else {
    records.unshift(record);
  }
  fs.writeFileSync(RECORDS_FILE, JSON.stringify(records, null, 2));
}

export function deleteRecord(id: string): void {
  const records = getAllRecords().filter(r => r.id !== id);
  fs.writeFileSync(RECORDS_FILE, JSON.stringify(records, null, 2));
}

export function getAnalytics() {
  const records = getAllRecords();
  const approved = records.filter(r => r.status === 'approved');
  const withErrors = records.filter(r => r.validationErrors.some(e => e.severity === 'error'));

  // Shift-wise summary
  const shiftMap: Record<string, { count: number; totalQty: number }> = {};
  approved.forEach(r => {
    const shift = String(r.fields.shift?.value || 'Unknown');
    if (!shiftMap[shift]) shiftMap[shift] = { count: 0, totalQty: 0 };
    shiftMap[shift].count++;
    shiftMap[shift].totalQty += Number(r.fields.quantityProduced?.value || 0);
  });

  // Machine-wise summary
  const machineMap: Record<string, { count: number; totalQty: number }> = {};
  approved.forEach(r => {
    const machine = String(r.fields.machineNumber?.value || 'Unknown');
    if (!machineMap[machine]) machineMap[machine] = { count: 0, totalQty: 0 };
    machineMap[machine].count++;
    machineMap[machine].totalQty += Number(r.fields.quantityProduced?.value || 0);
  });

  // Daily quantity trend (last 14 days)
  const dateMap: Record<string, number> = {};
  approved.forEach(r => {
    const date = String(r.fields.date?.value || '').substring(0, 10);
    if (date) {
      dateMap[date] = (dateMap[date] || 0) + Number(r.fields.quantityProduced?.value || 0);
    }
  });

  // Confidence distribution
  const confBuckets = { high: 0, medium: 0, low: 0 };
  records.forEach(r => {
    if (r.overallConfidence >= 0.85) confBuckets.high++;
    else if (r.overallConfidence >= 0.6) confBuckets.medium++;
    else confBuckets.low++;
  });

  return {
    totalUploads: records.length,
    pending: records.filter(r => r.status === 'pending' || r.status === 'extracting').length,
    inReview: records.filter(r => r.status === 'review').length,
    approved: approved.length,
    rejected: records.filter(r => r.status === 'rejected').length,
    validationFailures: withErrors.length,
    totalQuantityProduced: approved.reduce((sum, r) => sum + Number(r.fields.quantityProduced?.value || 0), 0),
    avgConfidence: records.length ? records.reduce((s, r) => s + r.overallConfidence, 0) / records.length : 0,
    shiftSummary: Object.entries(shiftMap).map(([shift, data]) => ({ shift, ...data })),
    machineSummary: Object.entries(machineMap).map(([machine, data]) => ({ machine, ...data })).slice(0, 10),
    dateTrend: Object.entries(dateMap).sort(([a], [b]) => a.localeCompare(b)).slice(-14).map(([date, qty]) => ({ date, qty })),
    confidenceDistribution: confBuckets,
  };
}
