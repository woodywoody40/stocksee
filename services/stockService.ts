import { Stock, HistoricalDataPoint } from '../types';
import { getProxiedUrl } from './proxyHelper';

// Interface for the structure of a single stock object from the TWSE getStockInfo API response
interface TwseStock {
    c: string; // code
    n: string; // name
    z: string; // price
    v: string; // volume
    o: string; // open
    h: string; // high
    l: string; // low
    y: string; // yesterday's price
    a: string; // best ask prices
    b: string; // best bid prices
}

/**
 * Fetches real-time stock data from the Taiwan Stock Exchange (TWSE) API.
 * Due to browser CORS (Cross-Origin Resource Sharing) policies, we must use a proxy
 * to fetch data from the TWSE domain. This function routes the request through a
 * configured CORS proxy to enable access.
 * @param codes - An array of stock codes to fetch data for.
 * @returns A promise that resolves to an array of Stock objects.
 */
export const fetchStockData = async (codes: string[], signal?: AbortSignal): Promise<Stock[]> => {
    if (codes.length === 0) {
        return [];
    }

    const query = codes.flatMap(code => [`tse_${code}.tw`, `otc_${code}.tw`]).join('|');
    const apiUrl = `https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=${query}&json=1&delay=0&_=${Date.now()}`;

    const proxyUrl = getProxiedUrl(apiUrl);

    try {
        const timeout = AbortSignal.timeout(15_000);
        const response = await fetch(proxyUrl, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
        if (!response.ok) {
            const errorBody = await response.text();
            console.error(`Proxy request failed with status ${response.status}:`, errorBody.substring(0, 500));
            throw new Error(`Network response was not ok: ${response.statusText}`);
        }

        const responseText = await response.text();
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (jsonError) {
            console.error("Failed to parse stock data JSON from proxy. Response text:", responseText.substring(0, 500));
            throw new Error("無法解析從證交所收到的資料。 API 可能暫時無法使用。");
        }

        if (!Array.isArray(data?.msgArray) || (data.rtcode && data.rtcode !== '0000')) {
            throw new Error('證交所報價服務暫時無法使用。');
        }
        if (data.msgArray.length === 0) {
            return []; // No data for the given codes, not an error.
        }

        // Define a temporary type that includes a flag for valid price data
        type StockWithFlag = Stock & { hasRealPrice: boolean };

        const stocks: StockWithFlag[] = data.msgArray.map((item: TwseStock) => {
            // Parse with fallback for safety
            const yesterdayPrice = parseFloat(item.y);
            let price = parseFloat(item.z);
            let hasRealPrice = !isNaN(price);

            // If "Recent Trade Price" (z) is missing (common in MIS API), try to infer from Market Depth
            if (!hasRealPrice) {
                // Try Best Ask (Sell Price) FIRST - Yahoo Finance often aligns with the lowest sell price 
                // when there's no recent trade match.
                if (item.a && item.a.includes('_')) {
                    const bestAsk = parseFloat(item.a.split('_')[0]);
                    if (!isNaN(bestAsk) && bestAsk > 0) {
                        price = bestAsk;
                        hasRealPrice = true;
                    }
                }

                // If no Ask, try Best Bid (Buy Price)
                if (!hasRealPrice && item.b && item.b.includes('_')) {
                    const bestBid = parseFloat(item.b.split('_')[0]);
                    if (!isNaN(bestBid) && bestBid > 0) {
                        price = bestBid;
                        hasRealPrice = true;
                    }
                }
            }

            // If still no price (e.g. pre-market), fallback to yesterday's price
            if (!hasRealPrice && !isNaN(yesterdayPrice)) {
                price = yesterdayPrice;
            }

            const change = price - yesterdayPrice;
            const changePercent = yesterdayPrice !== 0 ? (change / yesterdayPrice) * 100 : 0;

            return {
                code: item.c,
                name: item.n,
                price: isNaN(price) ? 0 : price,
                change: isNaN(change) ? 0 : parseFloat(change.toFixed(2)),
                changePercent: isNaN(changePercent) ? 0 : parseFloat(changePercent.toFixed(2)),
                open: parseFloat(item.o) || 0,
                high: parseFloat(item.h) || 0,
                low: parseFloat(item.l) || 0,
                volume: parseInt(item.v, 10) || 0,
                yesterdayPrice: isNaN(yesterdayPrice) ? 0 : yesterdayPrice,
                hasRealPrice: hasRealPrice
            };
        });

        // Deduplicate: If we get multiple entries for the same code (e.g. TSE vs OTC query),
        // prioritize the one that actually has a real trade price.
        const uniqueStockMap = new Map<string, StockWithFlag>();

        stocks.forEach(stock => {
            const existing = uniqueStockMap.get(stock.code);
            if (!existing) {
                uniqueStockMap.set(stock.code, stock);
            } else {
                // If the new entry has a real price and the existing one doesn't, overwrite it.
                // This handles cases where the API returns an empty object for the wrong market type
                // before or after the correct market type object.
                if (stock.hasRealPrice && !existing.hasRealPrice) {
                    uniqueStockMap.set(stock.code, stock);
                }
            }
        });

        // Remove the temporary flag before returning
        return Array.from(uniqueStockMap.values()).map(({ hasRealPrice, ...stock }) => stock);

    } catch (error) {
        if (signal?.aborted) throw error;
        console.error("Failed to fetch real stock data via CORS proxy:", error);
        throw new Error("無法從台灣證券交易所獲取即時資料。這可能是暫時性網路問題或 CORS Proxy 服務不穩定所致。");
    }
};


interface HistoryResponse {
    stat?: string;
    data?: unknown[];
    tables?: { data?: unknown[] }[];
}

function tpexRows(json: HistoryResponse): unknown[] {
    const rows = json.tables?.[0]?.data;
    if (!Array.isArray(rows)) throw new Error('櫃買中心歷史資料格式異常。');
    return rows;
}

const sources = [
    {
        getUrl: (year: number, month: string, code: string) => `https://www.twse.com.tw/exchangeReport/STOCK_DAY?response=json&date=${year}${month}01&stockNo=${code}`,
        getData: (json: HistoryResponse) => json.stat === 'OK' && Array.isArray(json.data) ? json.data : [],
        priceIndex: 6,
    },
    {
        getUrl: (year: number, month: string, code: string) => `https://www.tpex.org.tw/www/zh-tw/afterTrading/tradingStock?code=${code}&date=${year}/${month}/01&response=json`,
        getData: tpexRows,
        priceIndex: 6,
    },
    {
        getUrl: (year: number, month: string, code: string) => `https://www.tpex.org.tw/www/zh-tw/emerging/historical?type=Monthly&code=${code}&date=${year}/${month}/01&response=json`,
        getData: tpexRows,
        priceIndex: 5, // Weighted average trading price.
    },
];

// Share successful monthly responses between sparklines and the detail chart.
const months = new Map<string, { rows: unknown[]; expires: number }>();
const pendingMonths = new Map<string, Promise<unknown[]>>();

function loadMonth(url: string, getRows: (json: HistoryResponse) => unknown[]): Promise<unknown[]> {
    const cached = months.get(url);
    if (cached && cached.expires > Date.now()) return Promise.resolve(cached.rows);
    const pending = pendingMonths.get(url);
    if (pending) return pending;

    const request = fetch(getProxiedUrl(url), { signal: AbortSignal.timeout(15_000) }).then(async response => {
        if (!response.ok) throw new Error('歷史股價服務暫時無法使用。');
        const rows = getRows(await response.json());
        months.delete(url);
        if (months.size >= 512) months.delete(months.keys().next().value!);
        months.set(url, { rows, expires: Date.now() + 5 * 60_000 });
        return rows;
    }).finally(() => pendingMonths.delete(url));
    pendingMonths.set(url, request);
    return request;
}

export async function fetchHistoricalData(code: string, monthCount: 2 | 36 = 36, signal?: AbortSignal): Promise<HistoricalDataPoint[]> {
    const today = new Date();
    const dates = Array.from({ length: monthCount }, (_, offset) =>
        new Date(today.getFullYear(), today.getMonth() - offset, 1)
    );
    let failed = false;
    for (const source of sources) {
        const points = new Map<string, HistoricalDataPoint>();
        for (let start = 0; start < dates.length; start += 4) {
            signal?.throwIfAborted();
            const batch = dates.slice(start, start + 4).map(date => {
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                return loadMonth(source.getUrl(year, month, code), source.getData);
            });
            const results = await Promise.allSettled(batch);
            signal?.throwIfAborted();
            for (const result of results) {
                if (result.status === 'rejected') {
                    failed = true;
                    continue;
                }
                for (const row of result.value) {
                    if (!Array.isArray(row)) continue;
                    const date = String(row[0]).trim();
                    const close = Number(String(row[source.priceIndex]).replace(/,/g, ''));
                    if (/^\d{2,3}\/\d{2}\/\d{2}$/.test(date) && Number.isFinite(close) && close > 0) {
                        points.set(date, { date, close });
                    }
                }
            }
        }
        if (points.size) {
            return [...points.values()].sort((a, b) => b.date.localeCompare(a.date, 'en', { numeric: true }));
        }
    }
    throw new Error(failed ? '無法獲取歷史股價資料。' : '無法從上市、上櫃或興櫃市場獲取此股票的歷史股價資料。');
}
