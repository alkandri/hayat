// netlify/functions/search.js (CommonJS)
// Cookie/crumb-free Yahoo proxy built on the stable /v1/finance/search endpoint.
const https = require("https");

const UA =
  process.env.YF_USER_AGENT ||
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const REQ_TIMEOUT_MS = 8000;

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": UA,
          Accept: "application/json,text/plain,*/*",
          "Accept-Language": "en-US,en;q=0.9",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          if (status < 200 || status >= 300) return reject(new Error("status_" + status));
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error("bad_json"));
          }
        });
      }
    );
    req.on("error", (e) => reject(e));
    req.setTimeout(REQ_TIMEOUT_MS, () => req.destroy(new Error("timeout")));
  });
}

exports.handler = async (event) => {
  const queryParams = event.queryStringParameters || {};
  const query = queryParams.q;

  if (!query) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: "Missing 'q' parameter" }),
    };
  }

  const encodedQuery = encodeURIComponent(query);
  const url = `https://query2.finance.yahoo.com/v1/finance/search?q=${encodedQuery}&quotesCount=10&newsCount=0`;

  try {
    const data = await httpGetJson(url);
    const quotes = data.quotes || [];

    // Map to the format the frontend expects: { ticker, name }
    const results = quotes
      .filter((q) => q.symbol && q.isYahooFinance)
      .map((q) => ({
        ticker: q.symbol,
        name: q.shortname || q.longname || q.symbol,
      }));

    if (results.length === 0) {
      // Server-side logging for 404 patterns
      console.warn(`[SEARCH 404] No results found for query: ${query}`);
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*", // for local dev
      },
      body: JSON.stringify({ results }),
    };
  } catch (err) {
    console.warn(`[SEARCH ERROR] Error fetching query '${query}': ${err.message}`);
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
      body: JSON.stringify({
        results: [],
        degraded: true,
        reason: 'search_unavailable'
      }),
    };
  }
};
