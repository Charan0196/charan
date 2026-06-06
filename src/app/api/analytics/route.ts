import { NextResponse } from 'next/server';
import { getAnalytics } from '@/lib/storage';

export async function GET() {
  try {
    const analytics = getAnalytics();
    return NextResponse.json(analytics);
  } catch (error) {
    return NextResponse.json({ error: 'Analytics failed' }, { status: 500 });
  }
}
