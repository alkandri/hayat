import { NextResponse } from 'next/server';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbols = searchParams.get('symbols');

  if (!symbols) {
    return NextResponse.json({ fundamentals: [], errors: { all: "Missing symbols" } }, { status: 400 });
  }

  try {
    const url = `https://query1.finance.yahoo.com/v7/finance/quote?symbols=${encodeURIComponent(symbols)}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        'Accept': 'application/json'
      },
      next: { revalidate: 3600 } // cache for 1 hour for fundamentals
    });
    
    if (!res.ok) throw new Error(`Yahoo API returned ${res.status}`);
    const data = await res.json();
    
    // We pass the raw quote objects as fundamentals
    const fundamentals = data.quoteResponse?.result || [];

    return NextResponse.json({ fundamentals });
  } catch (error) {
    console.error("Fundamentals API Error:", error);
    return NextResponse.json({ error: error.message, fundamentals: [] }, { status: 500 });
  }
}
