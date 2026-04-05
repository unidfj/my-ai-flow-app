# Tools Scripts

## 公开页面采集模板（Decathlon）

仅用于采集公开可访问网页数据，请遵守目标网站服务条款与法律法规。

### 1. 安装依赖

```bash
cd tools
npm install
npx playwright install chromium
```

### 2. 运行采集

```bash
npm run crawl:decathlon -- --url "https://www.decathlon.com.cn/..." --output "../apps/desktop/src/renderer/data/decathlon-crawled-bikes.json"
```

天猫店铺示例：

```bash
npm run crawl:decathlon -- --url "https://decathlon.tmall.com/search.htm?keyword=%D7%D4%D0%D0%B3%B5&viewType=grid" --max-pages 12 --keyword "自行车,山地车,公路车,童车"
```

可选参数：

- `--max-pages 12`：最多抓取页数
- `--keyword "自行车,山地车"`：关键词过滤
- `--headed`：可视化浏览器模式（便于调试）

### 3. 导入到桌面端

采集完成后，在桌面应用点击“导入门店数据（JSON/CSV/XLSX）”，选择导出的 JSON 文件。

### 4. 你需要手动补全的字段

- `brakeType`
- `frameMaterial`
- `wheelSize`
- `stock`
- `tags`
- `scenes`

原因：这些字段通常不在列表页完整展示，建议二次补数或结合门店库存系统。
