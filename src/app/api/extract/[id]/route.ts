import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { getRecord, saveRecord } from '@/lib/storage';
import { extractWithGemini } from '@/lib/extraction';
import { validateRecord } from '@/lib/validation';
import { getAllRecords } from '@/lib/storage';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const record = getRecord(id);

    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }

    // Update status to extracting
    record.status = 'extracting';
    saveRecord(record);
    // Read the file
    let base64 = '';
    let mimeType = '';

    if (record.filePath.startsWith('data:')) {
      const match = record.filePath.match(/^data:([^;]+);base64,(.*)$/);
      if (match) {
        mimeType = match[1];
        base64 = match[2];
      } else {
        throw new Error('Invalid data URI format');
      }
    } else {
      // Read from filesystem (local dev fallback)
      const filePath = path.join(process.cwd(), 'public', record.filePath);
      const fileBuffer = await readFile(filePath);
      base64 = fileBuffer.toString('base64');

      const ext = record.filePath.split('.').pop()?.toLowerCase() || '';
      const mimeTypeMap: Record<string, string> = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        tiff: 'image/tiff',
        tif: 'image/tiff',
        pdf: 'application/pdf',
      };
      mimeType = mimeTypeMap[ext] || 'image/jpeg';
    }
    // For PDFs, Gemini can still process them
    const { fields, rawText, overallConfidence } = await extractWithGemini(base64, mimeType);

    // Run validation
    const allRecords = getAllRecords();
    const tempRecord = { ...record, fields, rawText, overallConfidence };
    const validationErrors = validateRecord(tempRecord, allRecords.filter(r => r.id !== id));

    // Update record with extraction results
    record.fields = fields;
    record.rawText = rawText;
    record.overallConfidence = overallConfidence;
    record.validationErrors = validationErrors;
    record.status = 'review';
    record.extractedAt = new Date().toISOString();
    saveRecord(record);

    return NextResponse.json({
      id,
      fields,
      rawText,
      overallConfidence,
      validationErrors,
      status: 'review',
    });
  } catch (error) {
    console.error('Extraction error:', error);
    
    // Update record status to reflect error
    const resolvedParams = await params;
    const record = getRecord(resolvedParams.id);
    if (record) {
      record.status = 'review'; // Still allow manual entry
      saveRecord(record);
    }
    
    return NextResponse.json(
      { error: `Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}
