import { ExtractionRecord } from './storage';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

const EXTRACTION_PROMPT = `You are an expert OCR system for manufacturing operational documents. 
Analyze this document image and extract the following fields. 
For each field, provide a confidence score (0.0 to 1.0) based on how clearly readable the value is.

Extract these fields:
- date (document date, format as YYYY-MM-DD if possible)
- shift (work shift: A, B, C, Night, Morning, Evening, or Day)
- employeeNumber (employee ID or number)
- operationCode (operation or process code)
- machineNumber (machine identifier/number)
- workOrderNumber (work order or job number)
- quantityProduced (numeric quantity produced)
- timeTaken (time taken, in HH:MM or decimal hours)
- supervisorName (supervisor or manager name)
- remarks (any notes, comments, or additional information)

IMPORTANT: Return ONLY valid JSON in this exact format, no other text:
{
  "rawText": "the full raw text you see in the document",
  "fields": {
    "date": {"value": "", "confidence": 0.0},
    "shift": {"value": "", "confidence": 0.0},
    "employeeNumber": {"value": "", "confidence": 0.0},
    "operationCode": {"value": "", "confidence": 0.0},
    "machineNumber": {"value": "", "confidence": 0.0},
    "workOrderNumber": {"value": "", "confidence": 0.0},
    "quantityProduced": {"value": 0, "confidence": 0.0},
    "timeTaken": {"value": "", "confidence": 0.0},
    "supervisorName": {"value": "", "confidence": 0.0},
    "remarks": {"value": "", "confidence": 0.0}
  }
}

Rules:
- If a field is not visible or illegible, set value to "" and confidence to 0.1
- confidence 0.9+ = clearly printed/typed text
- confidence 0.7-0.9 = legible handwriting
- confidence 0.5-0.7 = partially legible or uncertain
- confidence below 0.5 = barely legible or guessed
- For quantityProduced, always return a number (0 if not found)
- Try to normalize shift values to: A, B, C, Night, Morning, Evening, or Day`;

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
}

export async function extractWithGemini(
  imageBase64: string,
  mimeType: string
): Promise<{ fields: ExtractionRecord['fields']; rawText: string; overallConfidence: number }> {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    console.warn('No GEMINI_API_KEY found, using mock extraction');
    return getMockExtraction();
  }

  const requestBody = {
    contents: [
      {
        parts: [
          { text: EXTRACTION_PROMPT },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 2048,
    },
  };

  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${error}`);
  }

  const data: GeminiResponse = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

  // Parse the JSON response
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Could not parse JSON from Gemini response');
  }

  const parsed = JSON.parse(jsonMatch[0]);
  const fields = parsed.fields || {};
  const rawText = parsed.rawText || '';

  const normalizedFields = normalizeFields(fields);
  const overallConfidence = calculateOverallConfidence(normalizedFields);

  return { fields: normalizedFields, rawText, overallConfidence };
}

function normalizeFields(fields: Record<string, { value: unknown; confidence: number }>): ExtractionRecord['fields'] {
  const defaults = {
    date: { value: '', confidence: 0.1 },
    shift: { value: '', confidence: 0.1 },
    employeeNumber: { value: '', confidence: 0.1 },
    operationCode: { value: '', confidence: 0.1 },
    machineNumber: { value: '', confidence: 0.1 },
    workOrderNumber: { value: '', confidence: 0.1 },
    quantityProduced: { value: 0, confidence: 0.1 },
    timeTaken: { value: '', confidence: 0.1 },
    supervisorName: { value: '', confidence: 0.1 },
    remarks: { value: '', confidence: 0.1 },
  };

  const result = { ...defaults } as ExtractionRecord['fields'];
  
  Object.keys(defaults).forEach(key => {
    const k = key as keyof typeof defaults;
    if (fields[key]) {
      const confidence = Math.min(1, Math.max(0, Number(fields[key].confidence) || 0.1));
      result[k] = {
        value: key === 'quantityProduced' 
          ? Number(fields[key].value) || 0 
          : String(fields[key].value || ''),
        confidence,
        validated: false,
        manuallyEdited: false,
      } as ExtractionRecord['fields'][typeof k];
    }
  });

  return result;
}

function calculateOverallConfidence(fields: ExtractionRecord['fields']): number {
  const weights: Record<string, number> = {
    date: 2,
    shift: 2,
    workOrderNumber: 2,
    quantityProduced: 2,
    employeeNumber: 1.5,
    machineNumber: 1.5,
    operationCode: 1,
    timeTaken: 1,
    supervisorName: 0.5,
    remarks: 0.5,
  };

  let totalWeight = 0;
  let weightedSum = 0;

  Object.entries(fields).forEach(([key, data]) => {
    const weight = weights[key] || 1;
    const confidence = (data as { confidence: number }).confidence || 0;
    weightedSum += confidence * weight;
    totalWeight += weight;
  });

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

// ── Mock Extraction (Demo Mode) ────────────────────────────────────────────────
// Returns realistic, valid values that pass all validation rules.
// Used when GEMINI_API_KEY is not configured.
export function getMockExtraction(): { fields: ExtractionRecord['fields']; rawText: string; overallConfidence: number } {
  const today = new Date();
  // Use yesterday's date to avoid "future date" validation error
  today.setDate(today.getDate() - 1);
  const dateStr = today.toISOString().split('T')[0];

  const fields: ExtractionRecord['fields'] = {
    date:             { value: dateStr,    confidence: 0.55, manuallyEdited: false },
    shift:            { value: 'B',        confidence: 0.60, manuallyEdited: false },
    employeeNumber:   { value: 'EMP-1024', confidence: 0.58, manuallyEdited: false },
    operationCode:    { value: 'OP-221',   confidence: 0.55, manuallyEdited: false },
    machineNumber:    { value: 'MCH-003',  confidence: 0.57, manuallyEdited: false },
    workOrderNumber:  { value: 'WO-78451', confidence: 0.60, manuallyEdited: false },
    quantityProduced: { value: 520,        confidence: 0.62, manuallyEdited: false },
    timeTaken:        { value: '07:30',    confidence: 0.55, manuallyEdited: false },
    supervisorName:   { value: 'R. Kumar', confidence: 0.52, manuallyEdited: false },
    remarks: {
      value: 'Minor vibration observed during startup. [Demo mode — add GEMINI_API_KEY for real AI extraction]',
      confidence: 0.99,
      manuallyEdited: false,
    },
  };

  const rawText =
    '[DEMO MODE — No GEMINI_API_KEY configured]\n' +
    'Showing pre-filled sample values from: BiztelAI Sample Manufacturing Log\n\n' +
    'Date: ' + dateStr + '\n' +
    'Shift: B\n' +
    'Employee Number: EMP-1024\n' +
    'Machine Number: MCH-003\n' +
    'Operation Code: OP-221\n' +
    'Work Order Number: WO-78451\n' +
    'Quantity Produced: 520\n' +
    'Time Taken: 07:30\n' +
    'Supervisor Name: R. Kumar\n' +
    'Remarks: Minor vibration observed during startup.\n\n' +
    'To enable real AI extraction, add your Gemini API key to .env.local:\n' +
    'GEMINI_API_KEY=your_key_here\n' +
    'Get a free key at: https://aistudio.google.com/app/apikey';

  return {
    fields,
    rawText,
    overallConfidence: calculateOverallConfidence(fields),
  };
}

// ── Regex-based text extractor (no AI needed) ──────────────────────────────────
// Used as a fast pre-pass for typed/printed PDFs when Gemini is unavailable.
export function extractFromRawText(rawText: string): Partial<ExtractionRecord['fields']> {
  const partial: Partial<ExtractionRecord['fields']> = {};

  const find = (patterns: RegExp[]): string => {
    for (const re of patterns) {
      const m = rawText.match(re);
      if (m?.[1]?.trim()) return m[1].trim();
    }
    return '';
  };

  const date = find([
    /[Dd]ate[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/,
    /(\d{4}-\d{2}-\d{2})/,
  ]);
  if (date) partial.date = { value: date, confidence: 0.75 };

  const shift = find([/[Ss]hift[:\s]+([ABCDEFG])\b/, /[Ss]hift[:\s]+(\w+)/]);
  if (shift) partial.shift = { value: shift, confidence: 0.78 };

  const emp = find([/[Ee]mployee\s*(?:[Nn]umber|[Nn]o|ID)?[:\s]+(EMP[-\s]?\d+)/i, /(EMP[-]\d+)/]);
  if (emp) partial.employeeNumber = { value: emp, confidence: 0.80 };

  const machine = find([/[Mm]achine\s*(?:[Nn]umber|[Nn]o)?[:\s]+(MC[H]?[-]\d+)/i, /(MCH?[-]\d+)/]);
  if (machine) partial.machineNumber = { value: machine, confidence: 0.82 };

  const wo = find([/[Ww]ork\s*[Oo]rder\s*(?:[Nn]umber|[Nn]o)?[:\s]+(WO[-]\d+)/i, /(WO[-]\d+)/]);
  if (wo) partial.workOrderNumber = { value: wo, confidence: 0.82 };

  const op = find([/[Oo]peration\s*[Cc]ode[:\s]+(OP[-]\d+)/i, /(OP[-]\d+)/]);
  if (op) partial.operationCode = { value: op, confidence: 0.78 };

  const qtyStr = find([
    /[Qq]uantity\s*[Pp]roduced[:\s]+(\d+)/,
    /[Qq]ty[:\s]+(\d+)/,
  ]);
  const qty = parseInt(qtyStr, 10);
  if (!isNaN(qty) && qty > 0) partial.quantityProduced = { value: qty, confidence: 0.82 };

  const time = find([/[Tt]ime\s*[Tt]aken[:\s]+(\d{1,2}:\d{2})/, /[Tt]ime[:\s]+(\d{1,2}:\d{2})/]);
  if (time) partial.timeTaken = { value: time, confidence: 0.76 };

  const sup = find([/[Ss]upervisor\s*(?:[Nn]ame)?[:\s]+([A-Z][a-z]*\.?\s+[A-Z][a-z]+)/]);
  if (sup) partial.supervisorName = { value: sup.substring(0, 50), confidence: 0.72 };

  return partial;
}
