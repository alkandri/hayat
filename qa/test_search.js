import { GET } from '../app/api/search/route.js';

async function test() {
  const req = {
    nextUrl: { searchParams: new URLSearchParams('?q=AAPL') },
    ip: '127.0.0.1'
  };
  try {
    const res = await GET(req);
    console.log("Status:", res.status);
    console.log("StatusText:", res.statusText);
    const body = await res.text();
    console.log("Body:", body);
  } catch (e) {
    console.error("Uncaught error:", e);
  }
}

test();
