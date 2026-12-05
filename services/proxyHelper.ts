const proxy = new URL(import.meta.env.VITE_MARKET_PROXY_URL || 'https://stock.woody40814.workers.dev');

export function getProxiedUrl(target: string): string {
    const url = new URL(proxy);
    if (url.hostname === 'corsproxy.io') {
        url.search = encodeURIComponent(target);
    } else {
        url.searchParams.set('url', target);
    }
    return url.href;
}
