# 股見 - 台灣股市洞察

一個專為台灣股市設計的 Web 應用程式，結合即時市場數據與 AI 新聞分析，幫助使用者快速掌握市場動態並從新聞中洞察先機。

## ✨ 主要功能

-   **即時市場數據**: 獲取台灣證券交易所 (TWSE) 的即時股價資訊。
-   **自訂關注列表**: 追蹤您感興趣的股票，建立個人化的投資組合。
-   **詳細個股資訊**: 查看開盤、最高、最低、成交量等詳細交易數據。
-   **AI 新聞分析**: 貼上任何財經新聞，利用 Google Gemini API 快速生成：
    -   **重點摘要**: 提煉新聞核心內容。
    -   **情緒分析**: 判斷新聞對股價的潛在影響是正面、負面還是中性。
    -   **趨勢預測**: 預測股價可能的短期波動。

## 🛠️ 技術棧

-   **前端**: React, TypeScript, Tailwind CSS
-   **AI 模型**: Google Gemini API (`gemini-2.5-flash`)

## 本機開發

使用 Node.js 22.12 以上版本，在專案根目錄執行：

```sh
npm ci
npm run dev
```

執行 `npm test` 驗證歷史行情查詢，執行 `npm run build` 檢查 TypeScript 型別並產生靜態網站。`npm run preview` 可在本機預覽建置結果；部署目錄為 `dist/`。

## 🚀 部署與設定

這個專案是一個純前端應用，可以直接部署到任何靜態網站託管服務，例如 Cloudflare Pages, Vercel, 或 Netlify。

行情查詢預設經由專案的 Cloudflare Worker。若使用自有代理，可在建置前設定環境變數 `VITE_MARKET_PROXY_URL` 為支援 `?url=` 參數的 Worker 網址。

### AI 功能設定

本應用的 AI 新聞分析功能需要使用 Google Gemini API。您需要在應用程式的「AI 新聞分析」頁面中，輸入您自己的 Google Gemini API 金鑰。

1.  前往 [Google AI Studio](https://aistudio.google.com/app/apikey) 取得您的 API 金鑰。
2.  將金鑰複製並貼到應用程式「AI 新聞分析」頁面上方的輸入框中。
3.  點擊「儲存金鑰」。瀏覽器會將金鑰保存在本機的 Local Storage 中，下次開啟時可沿用。使用 AI 功能時，瀏覽器會使用此金鑰向 Google Gemini 發送請求。

**重要提示**: 請妥善保管您的 API 金鑰，不要與他人分享。