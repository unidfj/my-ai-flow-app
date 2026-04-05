import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const DEFAULT_URL =
  'https://decathlon.tmall.com/search.htm?keyword=%D7%D4%D0%D0%B3%B5&viewType=grid';
const DEFAULT_OUTPUT = path.resolve(
  process.cwd(),
  '../apps/desktop/src/renderer/data/decathlon-crawled-bikes.json',
);
const DEFAULT_KEYWORDS = ['自行车', '单车', '山地车', '公路车', '童车'];
const DEFAULT_MAX_PAGES = 10;

function parseArgs(argv) {
  const args = {
    url: DEFAULT_URL,
    output: DEFAULT_OUTPUT,
    maxPages: DEFAULT_MAX_PAGES,
    keywords: DEFAULT_KEYWORDS,
    headed: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    const next = argv[i + 1];
    if (key === '--url' && next) {
      args.url = next;
      i += 1;
    } else if (key === '--output' && next) {
      args.output = path.resolve(process.cwd(), next);
      i += 1;
    } else if (key === '--max-pages' && next) {
      args.maxPages = Math.max(1, Number(next) || DEFAULT_MAX_PAGES);
      i += 1;
    } else if (key === '--keyword' && next) {
      args.keywords = next
        .split(/[，,|]/g)
        .map((item) => item.trim())
        .filter(Boolean);
      i += 1;
    } else if (key === '--headed') {
      args.headed = true;
    }
  }

  return args;
}

function normalizeText(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function normalizePrice(value) {
  const text = String(value ?? '');
  const onlyNumber = text.replace(/[^\d.]/g, '');
  const parsed = Number(onlyNumber);
  return Number.isFinite(parsed) ? parsed : 0;
}

function containsAnyKeyword(text, keywords) {
  const lower = normalizeText(text).toLowerCase();
  return keywords.some((keyword) => lower.includes(keyword.toLowerCase()));
}

async function autoScroll(page, rounds = 4) {
  for (let i = 0; i < rounds; i += 1) {
    await page.mouse.wheel(0, 2600);
    await page.waitForTimeout(1200);
  }
}

async function scrapeCurrentPage(page, pageNo) {
  const records = await page.evaluate((currentPage) => {
    const cardSelectors = [
      '.item',
      '.J_TItems .item',
      '[class*="product-card"]',
      '[class*="ProductCard"]',
      '.product-item',
      '[data-testid*="product"]',
    ];
    const cards = Array.from(
      document.querySelectorAll(cardSelectors.join(',')),
    );

    const items = cards.map((card, idx) => {
      const pickText = (selectors) => {
        for (const selector of selectors) {
          const el = card.querySelector(selector);
          if (el?.textContent?.trim()) return el.textContent.trim();
        }
        return '';
      };
      const pickAttr = (selectors, attr) => {
        for (const selector of selectors) {
          const el = card.querySelector(selector);
          const val = el?.getAttribute(attr);
          if (val) return val;
        }
        return '';
      };

      const link =
        pickAttr(['a[href*="item.htm"]', '.detail a[href]', 'a[href]'], 'href') || '';
      const rawName =
        pickText(['.item-name', '.title', '.desc', 'h2', 'h3', 'a[title]']) ||
        pickAttr(['a[title]'], 'title');
      const priceText = pickText([
        '.c-price',
        '.price',
        '.item-price',
        '.price g',
        '[class*="price"]',
      ]);
      const image =
        pickAttr(['img[src]', 'img[data-ks-lazyload]', 'img[data-src]'], 'src') ||
        pickAttr(['img[data-ks-lazyload]', 'img[data-src]'], 'data-ks-lazyload') ||
        pickAttr(['img[data-src]'], 'data-src');

      return {
        id: `p${currentPage}-i${idx + 1}`,
        name: rawName,
        category: '未分类',
        priceText,
        link,
        image,
        pageNo: currentPage,
      };
    });

    return items.filter((item) => item.name || item.link);
  }, pageNo);

  return records;
}

async function gotoNextPage(page) {
  const nextSelectors = [
    '.ui-page-next:not(.ui-page-disabled)',
    '.ui-page-s-next:not(.ui-page-disabled)',
    '.pagination-next:not(.disabled)',
    '.next:not(.disabled)',
    'a[title="下一页"]',
    'a[aria-label="下一页"]',
  ];

  const beforeUrl = page.url();
  for (const selector of nextSelectors) {
    const locator = page.locator(selector).first();
    const count = await locator.count();
    if (count === 0) continue;

    const disabled = await locator.evaluate((el) => {
      const className = (el.getAttribute('class') || '').toLowerCase();
      const ariaDisabled = el.getAttribute('aria-disabled');
      return (
        className.includes('disabled') ||
        ariaDisabled === 'true' ||
        el.hasAttribute('disabled')
      );
    });
    if (disabled) continue;

    await locator.scrollIntoViewIfNeeded();
    await Promise.allSettled([
      page.waitForLoadState('domcontentloaded', { timeout: 15000 }),
      locator.click({ timeout: 8000 }),
    ]);
    await page.waitForTimeout(2500);

    const afterUrl = page.url();
    if (afterUrl !== beforeUrl) return true;

    return true;
  }

  return false;
}

function toBikeItem(raw, index) {
  return {
    id: raw.id || `bike-${index + 1}`,
    name: normalizeText(raw.name) || `未命名车型-${index + 1}`,
    category: normalizeText(raw.category) || '未分类',
    price: normalizePrice(raw.priceText),
    brakeType: 'V刹',
    frameMaterial: '铝合金',
    wheelSize: '',
    stock: 0,
    tags: ['待补充'],
    scenes: ['待补充'],
    sourceUrl: raw.link || '',
    image: raw.image || '',
    pageNo: raw.pageNo || 1,
  };
}

function dedupe(items) {
  const map = new Map();
  for (const item of items) {
    const key = `${item.name}|${item.sourceUrl}`;
    if (!map.has(key)) map.set(key, item);
  }
  return Array.from(map.values());
}

async function run() {
  const { url, output, maxPages, keywords, headed } = parseArgs(
    process.argv.slice(2),
  );
  console.log(`[scraper] start: ${url}`);
  console.log(`[scraper] max pages: ${maxPages}`);
  console.log(`[scraper] keyword filter: ${keywords.join(', ')}`);

  const browser = await launchBrowser({ headed });
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await detectAndWarnPunishPage(page, headed);

  const allRaw = [];
  let pageNo = 1;
  let lastFirstKey = '';

  while (pageNo <= maxPages) {
    await autoScroll(page, 4);
    const currentRaw = await scrapeCurrentPage(page, pageNo);
    console.log(`[scraper] page ${pageNo}: ${currentRaw.length} records`);
    if (currentRaw.length === 0) {
      await writeDebugSnapshot(page, output, pageNo);
    }
    allRaw.push(...currentRaw);

    const first = currentRaw[0];
    const firstKey = first ? `${first.name}|${first.link}` : '';
    if (!firstKey || firstKey === lastFirstKey) {
      console.log('[scraper] no new page content, stop.');
      break;
    }
    lastFirstKey = firstKey;

    const hasNext = await gotoNextPage(page);
    if (!hasNext) {
      console.log('[scraper] no next page, stop.');
      break;
    }
    pageNo += 1;
  }

  await browser.close();

  const mapped = allRaw.map(toBikeItem);
  const deduped = dedupe(mapped);
  const filtered = deduped.filter((item) =>
    containsAnyKeyword(`${item.name} ${item.category}`, keywords),
  );
  const finalResult = filtered.filter(
    (item) => item.name && item.name !== '未命名车型',
  );

  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.writeFile(output, `${JSON.stringify(finalResult, null, 2)}\n`, 'utf-8');

  console.log(`[scraper] done: ${finalResult.length} items`);
  console.log(`[scraper] output: ${output}`);
  console.log('[scraper] note: 仅采集公开页面数据，请遵守平台规则与法律法规。');
}

async function detectAndWarnPunishPage(page, headed) {
  const currentUrl = page.url();
  const html = await page.content();
  const isPunish =
    currentUrl.includes('_____tmd_____/punish') || html.includes('x5secdata=');
  if (!isPunish) return;

  console.warn(
    '[scraper] 检测到风控/惩罚页，当前不是商品列表页。请使用 --headed 手动完成验证后再抓取。',
  );

  if (headed) {
    console.warn('[scraper] 已开启 headed 模式，等待 30 秒手动处理验证...');
    await page.waitForTimeout(30000);
  }
}

async function writeDebugSnapshot(page, outputFile, pageNo) {
  try {
    const dir = path.dirname(outputFile);
    const htmlPath = path.resolve(dir, `scraper-debug-page-${pageNo}.html`);
    const pngPath = path.resolve(dir, `scraper-debug-page-${pageNo}.png`);
    await fs.writeFile(htmlPath, await page.content(), 'utf-8');
    await page.screenshot({ path: pngPath, fullPage: true });
    console.log(`[scraper] debug saved: ${htmlPath}`);
    console.log(`[scraper] debug saved: ${pngPath}`);
  } catch (error) {
    console.warn('[scraper] failed to write debug snapshot:', error);
  }
}

async function launchBrowser({ headed }) {
  const launchers = [
    async () => chromium.launch({ headless: !headed }),
    async () => chromium.launch({ channel: 'chrome', headless: !headed }),
    async () => chromium.launch({ channel: 'msedge', headless: !headed }),
  ];

  let lastError = null;
  for (const launch of launchers) {
    try {
      return await launch();
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(
    `无法启动浏览器。请先安装 Chrome 或 Edge，或执行 "npx playwright install chromium"。原始错误: ${String(
      lastError,
    )}`,
  );
}

run().catch((error) => {
  console.error('[scraper] failed:', error);
  process.exit(1);
});
