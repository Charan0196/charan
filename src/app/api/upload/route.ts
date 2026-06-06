import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { saveRecord, ExtractionRecord } from '@/lib/storage';


export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/tiff', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file type. Please upload JPG, PNG, WEBP, TIFF, or PDF' },
        { status: 400 }
      );
    }

    // Validate file size (max 20MB)
    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large. Maximum size is 20MB' }, { status: 400 });
    }
    const id = uuidv4();
    const ext = file.name.split('.').pop() || 'jpg';
    const fileName = `${id}.${ext}`;
    const isVercel = !!process.env.VERCEL || process.env.NODE_ENV === 'production';
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');

    // Convert to Base64 Data URL to allow serverless execution without static file system writes
    const bytes = await file.arrayBuffer();
    const base64Content = Buffer.from(bytes).toString('base64');
    const dataUrl = `data:${file.type};base64,${base64Content}`;

    // On local development, write to disk for fallback/caching
    if (!isVercel) {
      try {
        if (!existsSync(uploadDir)) {
          await mkdir(uploadDir, { recursive: true });
        }
        const filePath = path.join(uploadDir, fileName);
        await writeFile(filePath, Buffer.from(bytes));
      } catch (err) {
        console.warn('Failed to write file to local disk (expected on Vercel):', err);
      }
    }

    // Create initial record
    const record: ExtractionRecord = {
      id,
      fileName: file.name,
      fileType: file.type === 'application/pdf' ? 'pdf' : 'image',
      filePath: dataUrl, // Store data URL directly
      uploadedAt: new Date().toISOString(),
      status: 'pending',
      fields: {
        date: { value: '', confidence: 0 },
        shift: { value: '', confidence: 0 },
        employeeNumber: { value: '', confidence: 0 },
        operationCode: { value: '', confidence: 0 },
        machineNumber: { value: '', confidence: 0 },
        workOrderNumber: { value: '', confidence: 0 },
        quantityProduced: { value: 0, confidence: 0 },
        timeTaken: { value: '', confidence: 0 },
        supervisorName: { value: '', confidence: 0 },
        remarks: { value: '', confidence: 0 },
      },
      validationErrors: [],
      rawText: '',
      overallConfidence: 0,
    };

    saveRecord(record);

    return NextResponse.json({ id, fileName: file.name, filePath: dataUrl });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
