# Pro Map｜曼報公司地圖

> **In English:** An unofficial, reader-built map of 300+ companies covered by Manny Pro, a Traditional Chinese business newsletter and podcast. Search a company, person, or article title, then follow supply-chain, investment, and acquisition links between companies. The site and docs are in Traditional Chinese.

Pro Map 是曼報讀者維護的非官方索引。用公司、人物或文章標題找回曼報談過的主題，再沿著上下游、投資和收購關係探索相關公司。

**[開啟公司地圖](https://aiwlulu.com/manny-pro-map/)** · [使用導覽](https://aiwlulu.com/manny-pro-map/guide) · [更新紀錄](CHANGELOG.md)

[![Pro Map 產業地圖操作畫面](site/guide/landscape.jpg)](https://aiwlulu.com/manny-pro-map/)

## 怎麼用

- **找文章與節目**　搜尋公司、人物或文章標題。公司卡會列出收錄的曼報 Pro 文章、Pro Podcast 和公開曼報 Podcast，點標題即可前往原站。
- **看一家公司**　例如開啟 [NVIDIA 公司卡](https://aiwlulu.com/manny-pro-map/#/c/nvidia)，查看關鍵人物、相關文章、營收結構和資料來源。
- **沿著產業鏈探索**　從產業地圖選一家公司，查看上下游與資金關係。也可以切換到 [氣泡圖](https://aiwlulu.com/manny-pro-map/#/bubbles)，瀏覽公司在各產業的分布。
- **從人名回找內容**　在 [人物索引](https://aiwlulu.com/manny-pro-map/#/people) 查看人物與公司的關聯，或依「巨人之聲」欄目篩選。

## 資料來源

網站索引收錄標題、日期和原站連結。公司簡介與關係以官網、財報等公開資料為基礎，圖片授權與來源標在公司卡或人物頁。

地圖由四種資料組成，彼此用 id 串起來：

```mermaid
flowchart LR
  co[("公司<br/>data/companies/*.yaml<br/>簡介、人物、營收結構")]
  src[("文章與節目<br/>data/sources.yaml<br/>標題、日期、原站連結")]
  ind[("產業<br/>data/industries.yaml<br/>上中下游區段")]
  ppl[("人物索引<br/>data/people-sources.json")]
  co -->|sources：談到它的文章| src
  co -->|industry、segment| ind
  co -->|relations：收購、投資、<br/>競爭、合作、供應| co
  ppl -->|人名對到文章| src
  classDef data fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
  classDef step fill:#f4f4f5,stroke:#71717a,color:#18181b
  classDef good fill:#ecfdf5,stroke:#059669,color:#064e3b
  classDef bad fill:#fef2f2,stroke:#dc2626,color:#7f1d1d
  class co,src,ind,ppl data
```

Pro Map 與曼報（Manny Li）無隸屬關係。完整文章與節目請到曼報原站閱讀或收聽，可從 [曼報 Pro 訂閱頁](https://pro.manny-li.com/join) 或 [曼報 Pro 免費導覽](https://tour.manny-li.com/index.html) 開始。

## 在本機執行

使用 Node.js 22（與 CI 相同）。

```bash
npm ci
npm run dev
```

`npm run dev` 會產生網站資料並啟動本機預覽。只需驗證資料和建置網站時，執行 `npm run build`。

```mermaid
flowchart LR
  data[("data/ 底下的<br/>YAML 與 JSON")]
  subgraph local["本機"]
    build["npm run build<br/>檢查 CSP 雜湊與每筆資料"]
    build -->|有誤| fail(["列出錯誤並停止"])
    build -->|通過| out(["產生 site/data.json<br/>與字型，可本機預覽"])
  end
  subgraph ci["push 到 main 之後"]
    action["GitHub Actions<br/>用 Node 22 重跑 build"] --> pages(["發布到 GitHub Pages"])
  end
  data -->|commit、push| action
  data --> build
  style local fill:transparent,stroke:#a1a1aa,stroke-dasharray:4 3
  style ci fill:transparent,stroke:#a1a1aa,stroke-dasharray:4 3
  classDef data fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
  classDef step fill:#f4f4f5,stroke:#71717a,color:#18181b
  classDef good fill:#ecfdf5,stroke:#059669,color:#064e3b
  classDef bad fill:#fef2f2,stroke:#dc2626,color:#7f1d1d
  class data data
  class build,action step
  class out,pages good
  class fail bad
```

建置會檢查每筆資料：文章連結必須是曼報原站的 https 網址、id 與網址不能重複、公司與產業的 id 要對得上，上下游關係要附來源。營收資料超過兩個財年只提醒、不擋建置。

## 回報問題與貢獻

歡迎 [開 issue](https://github.com/aiwlulu/manny-pro-map/issues/new) 回報職稱、公司關係或連結錯誤。附上公司或人物名稱，以及可核對的公開來源，方便維護者確認。

公司資料放在 `data/companies/`，每家一個 YAML。文章與節目的索引放在 `data/sources.yaml`。新增或修改資料前，請參閱 [貢獻指南](CONTRIBUTING.md)。

```mermaid
flowchart LR
  find(["發現錯誤或缺漏"]) --> how{"自己改？"}
  how -->|否| issue["開 issue<br/>附名稱與公開來源"]
  how -->|是| pr["改 data/ 的 YAML<br/>送 PR"]
  pr --> ci["CI 跑 npm run build"]
  ci --> review["維護者核對來源<br/>與著作權底線"]
  issue --> review
  review --> merge(["合併到 main<br/>網站自動更新"])
  merge -.-> release["累積到一個版本<br/>寫進 CHANGELOG 並發版"]
  classDef data fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
  classDef step fill:#f4f4f5,stroke:#71717a,color:#18181b
  classDef good fill:#ecfdf5,stroke:#059669,color:#064e3b
  classDef bad fill:#fef2f2,stroke:#dc2626,color:#7f1d1d
  class find,how,issue,pr,ci,review,release step
  class merge good
```

## 授權

- 程式碼採 [MIT](LICENSE)。
- 社群撰寫的資料採 [CC BY 4.0](LICENSE-DATA.md)。
- 曼報文章與節目著作權屬於原作者。圖片依個別標示的來源與授權使用，商標僅供識別。
