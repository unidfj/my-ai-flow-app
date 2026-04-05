import { useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import seedBikes from '../data/decathlon-dongpu-bikes.json';

type BrakeType = 'V刹' | '油压碟刹' | '线拉碟刹' | '抱刹';
type FrameMaterial = '碳纤维' | '铝合金' | '钢架';

interface BikeItem {
  id: string;
  name: string;
  category: string;
  price: number;
  brakeType: BrakeType;
  frameMaterial: FrameMaterial;
  wheelSize: string;
  stock: number;
  tags: string[];
  scenes: string[];
}

type RawRow = Record<string, unknown>;

function toText(value: unknown): string {
  return String(value ?? '').toLowerCase().trim();
}

function splitByDelimiters(value: unknown): string[] {
  return String(value ?? '')
    .split(/[，,|/;；]/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function pickField(
  row: RawRow,
  keys: string[],
  fallback: unknown = '',
): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
      return row[key];
    }
  }
  return fallback;
}

function normalizeBikeRow(row: RawRow, index: number): BikeItem {
  const id = String(
    pickField(row, ['id', 'ID', 'sku', 'SKU', '商品编码', '货号'], `bike-${index + 1}`),
  );
  const name = String(
    pickField(row, ['name', '名称', '车型名', '商品名', 'title', '标题']),
  ).trim();
  if (!name) {
    throw new Error(`第 ${index + 1} 行缺少车型名称（name）。`);
  }

  const category = String(
    pickField(row, ['category', '分类', '类型', '品类'], '未分类'),
  );
  const price = toNumber(
    pickField(row, ['price', '价格', '售价', 'priceCny'], 0),
    0,
  );
  const brakeType = String(
    pickField(row, ['brakeType', '刹车', '刹车类型'], 'V刹'),
  ) as BrakeType;
  const frameMaterial = String(
    pickField(row, ['frameMaterial', '车架', '车架材质', '材质'], '铝合金'),
  ) as FrameMaterial;
  const wheelSize = String(
    pickField(row, ['wheelSize', '轮径', '轮组尺寸'], ''),
  );
  const stock = toNumber(
    pickField(row, ['stock', '库存', '门店库存', 'qty'], 0),
    0,
  );
  const tags = splitByDelimiters(pickField(row, ['tags', '标签', '卖点'], ''));
  const scenes = splitByDelimiters(
    pickField(row, ['scenes', '适用场景', '场景', '适用'], ''),
  );

  return {
    id,
    name,
    category,
    price,
    brakeType,
    frameMaterial,
    wheelSize,
    stock,
    tags,
    scenes,
  };
}

function parseCsv(text: string): RawRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((item) => item.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((item) => item.trim());
    return headers.reduce<RawRow>((acc, header, idx) => {
      acc[header] = values[idx] ?? '';
      return acc;
    }, {});
  });
}

function parseImportedRows(input: unknown): RawRow[] {
  if (!Array.isArray(input)) {
    throw new Error('导入失败：JSON 根节点必须是数组。');
  }
  return input as RawRow[];
}

function calculateScore(item: BikeItem, keyword: string): number {
  if (!keyword) return 1;
  const terms = keyword
    .split(/\s+/)
    .map((term) => term.trim().toLowerCase())
    .filter(Boolean);

  return terms.reduce((score, term) => {
    let next = score;
    if (toText(item.name).includes(term)) next += 8;
    if (toText(item.category).includes(term)) next += 5;
    if (item.tags.some((tag) => toText(tag).includes(term))) next += 4;
    if (item.scenes.some((scene) => toText(scene).includes(term))) next += 3;
    if (toText(item.brakeType).includes(term)) next += 2;
    if (toText(item.frameMaterial).includes(term)) next += 2;
    return next;
  }, 0);
}

export function DecathlonBikeAssistant() {
  const [bikes, setBikes] = useState<BikeItem[]>(seedBikes as BikeItem[]);
  const [keyword, setKeyword] = useState('');
  const [selectedBrakes, setSelectedBrakes] = useState<BrakeType[]>([]);
  const [selectedFrames, setSelectedFrames] = useState<FrameMaterial[]>([]);
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [message, setMessage] = useState(
    '已载入东圃店样例数据，可导入 JSON/CSV/XLSX 覆盖。',
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const brakeOptions = useMemo(
    () =>
      Array.from(new Set(bikes.map((item) => item.brakeType))).sort((a, b) =>
        a.localeCompare(b, 'zh-CN'),
      ),
    [bikes],
  );
  const frameOptions = useMemo(
    () =>
      Array.from(new Set(bikes.map((item) => item.frameMaterial))).sort((a, b) =>
        a.localeCompare(b, 'zh-CN'),
      ),
    [bikes],
  );

  const recommendations = useMemo(() => {
    const result = bikes
      .filter((item) => (onlyInStock ? item.stock > 0 : true))
      .filter((item) =>
        selectedBrakes.length ? selectedBrakes.includes(item.brakeType) : true,
      )
      .filter((item) =>
        selectedFrames.length
          ? selectedFrames.includes(item.frameMaterial)
          : true,
      )
      .map((item) => ({
        item,
        score: calculateScore(item, keyword),
      }))
      .filter(({ score }) => (keyword ? score > 0 : true))
      .sort((a, b) => b.score - a.score || a.item.price - b.item.price);

    return result.slice(0, 8);
  }, [bikes, keyword, onlyInStock, selectedBrakes, selectedFrames]);

  const toggleBrake = (value: BrakeType) => {
    setSelectedBrakes((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );
  };

  const toggleFrame = (value: FrameMaterial) => {
    setSelectedFrames((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );
  };

  const importBikes = async (file: File) => {
    try {
      const lowerName = file.name.toLowerCase();
      let rows: RawRow[] = [];

      if (lowerName.endsWith('.json')) {
        const text = await file.text();
        rows = parseImportedRows(JSON.parse(text));
      } else if (lowerName.endsWith('.csv')) {
        const text = await file.text();
        rows = parseCsv(text);
      } else if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const buffer = await file.arrayBuffer();
        const wb = XLSX.read(buffer, { type: 'array' });
        const firstSheetName = wb.SheetNames[0];
        const firstSheet = wb.Sheets[firstSheetName];
        rows = XLSX.utils.sheet_to_json<RawRow>(firstSheet, { defval: '' });
      } else {
        throw new Error('仅支持 .json / .csv / .xlsx / .xls 文件。');
      }

      const imported = rows.map((row, index) => normalizeBikeRow(row, index));
      if (!imported.length) {
        throw new Error('未识别到有效数据行。');
      }
      setBikes(imported);
      setMessage(`导入成功：共 ${imported.length} 款单车。`);
    } catch (error) {
      const err = error as Error;
      setMessage(`导入失败：${err.message}`);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">迪卡侬东圃店单车推荐</h2>
      <p className="mt-1 text-xs text-slate-500">
        支持关键词检索 + 刹车类型 + 车架材质筛选，适用于门店导购场景。
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          导入门店数据（JSON/CSV/XLSX）
        </button>
        <button
          type="button"
          onClick={() => {
            setKeyword('');
            setSelectedBrakes([]);
            setSelectedFrames([]);
            setOnlyInStock(true);
          }}
          className="rounded border border-slate-300 px-3 py-1 text-xs"
        >
          重置筛选
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,.xlsx,.xls"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importBikes(file);
            event.currentTarget.value = '';
          }}
        />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs">
          关键词
          <input
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="如：通勤、童车、公路、轻量"
            className="rounded border border-slate-300 px-2 py-1"
          />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(event) => setOnlyInStock(event.target.checked)}
          />
          仅显示有库存
        </label>
        <div className="text-xs text-slate-500">
          当前数据：{bikes.length} 款 | 推荐结果：{recommendations.length} 款
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded border border-slate-200 p-3">
          <div className="mb-2 text-xs font-semibold">刹车类型</div>
          <div className="flex flex-wrap gap-2">
            {brakeOptions.map((value) => (
              <label key={value} className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={selectedBrakes.includes(value)}
                  onChange={() => toggleBrake(value)}
                />
                {value}
              </label>
            ))}
          </div>
        </div>

        <div className="rounded border border-slate-200 p-3">
          <div className="mb-2 text-xs font-semibold">车架材质</div>
          <div className="flex flex-wrap gap-2">
            {frameOptions.map((value) => (
              <label key={value} className="flex items-center gap-1 text-xs">
                <input
                  type="checkbox"
                  checked={selectedFrames.includes(value)}
                  onChange={() => toggleFrame(value)}
                />
                {value}
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 rounded border border-slate-200">
        {recommendations.length ? (
          recommendations.map(({ item, score }) => (
            <div
              key={item.id}
              className="flex flex-col gap-1 border-b border-slate-100 p-3 text-xs last:border-b-0 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <div className="font-semibold">{item.name}</div>
                <div className="text-slate-500">
                  {item.category} | {item.brakeType} | {item.frameMaterial} |{' '}
                  {item.wheelSize}
                </div>
              </div>
              <div className="text-slate-600">
                ￥{item.price} | 库存 {item.stock} | 匹配分 {score}
              </div>
            </div>
          ))
        ) : (
          <div className="p-3 text-xs text-slate-500">
            没有找到匹配车型，请放宽关键词或筛选条件。
          </div>
        )}
      </div>

      <div className="mt-3 rounded bg-slate-50 p-2 text-xs text-slate-600">
        {message}
      </div>
    </section>
  );
}
