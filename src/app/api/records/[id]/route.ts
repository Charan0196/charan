import { NextRequest, NextResponse } from 'next/server';
import { getRecord, saveRecord, deleteRecord, getAllRecords } from '@/lib/storage';
import { validateRecord } from '@/lib/validation';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const record = getRecord(id);
  if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(record);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const record = getRecord(id);
    if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await request.json();
    
    // Update fields — mark manually edited ones
    if (body.fields) {
      Object.entries(body.fields).forEach(([key, data]) => {
        const fieldKey = key as keyof typeof record.fields;
        if (record.fields[fieldKey]) {
          const existing = record.fields[fieldKey];
          const incoming = data as { value: unknown };
          if (existing.value !== incoming.value) {
            record.fields[fieldKey] = {
              ...existing,
              ...incoming as typeof existing,
              manuallyEdited: true,
              confidence: 1.0,
            };
          } else {
            record.fields[fieldKey] = { ...existing, ...(data as typeof existing) };
          }
        }
      });
    }

    if (body.status) record.status = body.status;
    if (body.status === 'approved' || body.status === 'review') {
      record.reviewedAt = new Date().toISOString();
    }

    // Re-validate
    const allRecords = getAllRecords();
    record.validationErrors = validateRecord(record, allRecords.filter(r => r.id !== id));

    // Recalculate overall confidence
    const fieldValues = Object.values(record.fields);
    record.overallConfidence = fieldValues.reduce((sum, f) => sum + (f.confidence || 0), 0) / fieldValues.length;

    saveRecord(record);
    return NextResponse.json(record);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  deleteRecord(id);
  return NextResponse.json({ success: true });
}
