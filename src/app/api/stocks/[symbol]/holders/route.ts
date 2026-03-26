import { NextResponse } from 'next/server';
import { fetchHolders } from '@/services/stockApi';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol } = await params;
  const sym = symbol.toUpperCase();

  try {
    const holders = await fetchHolders(sym);
    if (!holders) {
      return NextResponse.json({ error: `Holdings data not available for ${sym}` }, { status: 404 });
    }
    return NextResponse.json({ holders, timestamp: new Date().toISOString() });
  } catch (e) {
    console.error(`Failed to fetch holders for ${sym}:`, e);
    return NextResponse.json({ error: 'Failed to fetch holdings data' }, { status: 500 });
  }
}
