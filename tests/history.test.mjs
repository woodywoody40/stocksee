import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let vite;
let fetchHistoricalData;
before(async () => {
    vite = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false } });
    ({ fetchHistoricalData } = await vite.ssrLoadModule('/services/stockService.ts'));
});
after(() => vite.close());

test('cards share two monthly requests and the detail chart reuses them', async t => {
    const requested = new Set();
    let active = 0;
    let peak = 0;
    t.mock.method(globalThis, 'fetch', async url => {
        const target = new URL(new URL(url).searchParams.get('url'));
        const date = target.searchParams.get('date');
        assert.ok(!requested.has(date));
        requested.add(date);
        peak = Math.max(peak, ++active);
        await new Promise(resolve => setTimeout(resolve, 1));
        active--;
        const day = (Number(date.slice(0, 4)) - 1911) + '/' + date.slice(4, 6) + '/01';
        return Response.json({ stat: 'OK', data: [[day, '', '', '', '', '', '1,250.50']] });
    });
    const [a, b] = await Promise.all([fetchHistoricalData('2330', 2), fetchHistoricalData('2330', 2)]);
    assert.deepEqual(a, b);
    assert.equal(a.length, 2);
    assert.equal(a[0].close, 1250.50);
    assert.ok(a[0].date > a[1].date);
    assert.equal(requested.size, 2);
    assert.equal((await fetchHistoricalData('2330')).length, 36);
    assert.equal(requested.size, 36);
    assert.ok(peak <= 4);
});

test('uses the TPEx weighted average for emerging stocks after empty market responses', async t => {
    t.mock.method(globalThis, 'fetch', async url => {
        const target = new URL(new URL(url).searchParams.get('url'));
        if (target.hostname.includes('twse')) return Response.json({ stat: '查無資料' });
        const data = target.pathname.endsWith('/historical') ? [['114/10/01', '200', '2030', '11', '9', '10.15', '4']] : [];
        return Response.json({ tables: [{ data }] });
    });
    assert.deepEqual(await fetchHistoricalData('7709', 2), [{ date: '114/10/01', close: 10.15 }]);
});

test('a failed month is retried on the next lookup', async t => {
    const mock = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 503 }));
    await assert.rejects(fetchHistoricalData('6488', 2));
    mock.mock.mockImplementation(async url => {
        const target = new URL(new URL(url).searchParams.get('url'));
        if (target.hostname.includes('twse')) return Response.json({ stat: '查無資料' });
        return Response.json({ tables: [{ data: [['114/10/01', '', '', '', '', '', '462.50']] }] });
    });
    assert.equal((await fetchHistoricalData('6488', 2))[0].close, 462.5);
});
