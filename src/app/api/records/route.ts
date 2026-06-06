import { NextRequest, NextResponse } from 'next/server';
import { getAllRecords } from '@/lib/storage';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const shift = searchParams.get('shift') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    let records = getAllRecords();

    // Apply filters
    if (search) {
      const q = search.toLowerCase();
      records = records.filter(r =>
        r.fileName.toLowerCase().includes(q) ||
        String(r.fields.workOrderNumber?.value || '').toLowerCase().includes(q) ||
        String(r.fields.employeeNumber?.value || '').toLowerCase().includes(q) ||
        String(r.fields.machineNumber?.value || '').toLowerCase().includes(q) ||
        String(r.fields.operationCode?.value || '').toLowerCase().includes(q)
      );
    }

    if (status) {
      records = records.filter(r => r.status === status);
    }

    if (shift) {
      records = records.filter(r =>
        String(r.fields.shift?.value || '').toLowerCase() === shift.toLowerCase()
      );
    }

    if (dateFrom) {
      records = records.filter(r => String(r.fields.date?.value || '') >= dateFrom);
    }

    if (dateTo) {
      records = records.filter(r => String(r.fields.date?.value || '') <= dateTo);
    }

    const total = records.length;
    const paginated = records.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      records: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 });
  }
}
