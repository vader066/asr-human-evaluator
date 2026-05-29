# ASR Analytics Dashboard — Frontend Implementation Spec

## Purpose

This document gives a React agent everything needed to implement the analytics dashboard page in one shot. It covers libraries, architecture, data fetching strategy, hook and service contracts, component structure, and per-chart payload shapes. The agent should read this alongside the existing `openapi.yaml` for exact endpoint signatures.

---

## 1. Libraries

Install the following if not already present:

```bash
npm install recharts @tanstack/react-query date-fns
```

| Library | Version | Purpose |
|---|---|---|
| `recharts` | `^2.x` | All charts — line, bar, donut, box plot |
| `@tanstack/react-query` | `^5.x` | Server state, caching, parallel fetching, loading/error states |
| `date-fns` | `^3.x` | Period selector date construction, bucket label formatting |

No other charting or data-fetching library is needed.use the existing API client
### Recharts components used per visual

| Visual | Recharts Components |
|---|---|
| T1, S1 — KPI Cards | No chart. Plain JSX. |
| T2, S2 — Trend Line | `LineChart`, `Line`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`, `Legend`, `ResponsiveContainer` |
| T3 — Accuracy by Duration | `BarChart`, `Bar`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`, `Legend`, `ResponsiveContainer` |
| T4 — Error Breakdown Donut | `PieChart`, `Pie`, `Cell`, `Tooltip`, `Legend`, `ResponsiveContainer` |
| T5 — Accuracy Distribution | `ComposedChart`, `Bar` (IQR box), `Line` (median), `ErrorBar` (whiskers), `Scatter` (outliers), `XAxis`, `YAxis`, `Tooltip`, `ResponsiveContainer` |
| S3 — Per-Class Recall Bar | `BarChart`, `Bar`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`, `Legend`, `ReferenceLine`, `ResponsiveContainer` |

> Box plot note: Recharts has no native box plot. Build it using `ComposedChart` with a stacked `Bar` for the IQR range (transparent bottom bar + coloured IQR bar), a `Line` for the median, `ErrorBar` for whiskers, and a `Scatter` layer for outlier dots. See the T5 data transform section below.

---

## 2. Architecture Overview

```
AnalyticsPage
├── PeriodSelector              (global — drives all queries)
├── ModuleToggle                (Transcription | Sentiment | Both)
│
├── TranscriptionSection
│   ├── KPICardRow              (one ModelKPICard per model)
│   ├── AccuracyTrendChart      (multi-line)
│   ├── AccuracyByDurationChart (grouped bar)
│   ├── ErrorBreakdownRow       (one DonutChart per model)
│   └── AccuracyDistributionChart (box plot, one box per model)
│
└── SentimentSection
    ├── KPICardRow              (one ModelKPICard per model)
    ├── SentimentTrendChart     (multi-line)
    └── PerClassRecallChart     (grouped bar with threshold line)
```

---

## 3. Global State — Period Selector

The period selector sits at the top of the page and owns three values shared by every query.

```ts
// types/analytics.ts

export type Granularity = 'week' | 'month' | 'quarter';

export interface PeriodState {
  period_start: string;   // ISO 8601 date string e.g. "2025-01-01"
  period_end:   string;   // ISO 8601 date string e.g. "2025-03-31"
  granularity:  Granularity;
}
```

Store this in a `useState` at the `AnalyticsPage` level and pass it down. Do not use context or a global store — it is page-scoped state.

**Default values on mount:**
```ts
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns';

const today = new Date();
const defaultPeriod: PeriodState = {
  period_start: format(startOfMonth(subMonths(today, 2)), 'yyyy-MM-dd'),
  period_end:   format(endOfMonth(today), 'yyyy-MM-dd'),
  granularity:  'month',
};
```

This gives the last 3 calendar months as the default view.

---

## 4. Model IDs — Fetching Strategy

**All analytics endpoints take a single `model_id`.** The frontend must:

1. Fetch all available models once on page mount.
2. For each analytic, call the endpoint once per model in parallel.
3. Merge the per-model responses into a single data structure keyed by `model_id` before passing to the chart component.

### 4.1 Models endpoint

Refer to `openapi.yaml` for the exact route. It returns an array of model objects. The analytics page only needs `id` and `name`.

```ts
// types/analytics.ts
export interface Model {
  id:   string;
  name: string;
}
```

### 4.2 Fetching pattern — parallel calls per model

Use `useQueries` from `@tanstack/react-query`. It accepts an array of query configs and fires them all in parallel. Results arrive as an array in the same order as the input.

```ts
// General pattern — used inside every analytics hook
import { useQueries } from '@tanstack/react-query';

const results = useQueries({
  queries: models.map(model => ({
    queryKey: [queryKeyPrefix, model.id, period],
    queryFn:  () => fetchFn(model.id, period),
    enabled:  models.length > 0,
  })),
});
```

After all results resolve, merge into a record:
```ts
const byModel: Record<string, TData> = {};
results.forEach((result, i) => {
  if (result.data) byModel[models[i].id] = result.data;
});
```

### 4.3 Loading and error states

- `isLoading` — any result still pending → show skeleton.
- `isError` — any result failed → show per-chart error state (not a full-page error).
- Partial data (some models resolved, some failed) is acceptable — render what you have.

```ts
const isLoading = results.some(r => r.isLoading);
const isError   = results.some(r => r.isError);
const data      = /* merge resolved results */;
```

---

## 5. Service Functions

All service functions live in `services/analyticsService.ts`. They are plain `async` functions — no hooks, no side effects. They take params, call the API, and return typed data.

The existing API client (e.g. `apiClient.get(url, params)`) should be used. If none exists, use `fetch` with query params constructed via `URLSearchParams`.

```ts
// services/analyticsService.ts

import { PeriodState } from '../types/analytics';

// ─── Shared param builder ───────────────────────────────────────────────────

function periodParams(modelId: string, period: PeriodState): Record<string, string> {
  return {
    model_id:     modelId,
    period_start: period.period_start,
    period_end:   period.period_end,
  };
}

function trendParams(modelId: string, period: PeriodState): Record<string, string> {
  return {
    ...periodParams(modelId, period),
    granularity: period.granularity,
  };
}

// ─── Transcription ──────────────────────────────────────────────────────────

export const fetchTranscriptionPeriodAccuracy = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/transcription/period-accuracy', periodParams(modelId, period));

export const fetchAccuracyTrend = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/transcription/accuracy-trend', trendParams(modelId, period));

export const fetchAccuracyByDuration = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/transcription/accuracy-by-duration', periodParams(modelId, period));

export const fetchErrorBreakdown = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/transcription/error-breakdown', periodParams(modelId, period));

export const fetchAccuracyDistribution = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/transcription/accuracy-distribution', periodParams(modelId, period));

// ─── Sentiment ───────────────────────────────────────────────────────────────

export const fetchSentimentPeriodAccuracy = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/sentiment/period-accuracy', periodParams(modelId, period));

export const fetchSentimentTrend = (modelId: string, period: PeriodState) =>
  apiClient.get('/api/stats/sentiment/accuracy-trend', trendParams(modelId, period));

export const fetchPerClassRecall = (
  modelId: string,
  period: PeriodState,
  threshold: number = 70,
) =>
  apiClient.get('/api/stats/sentiment/accuracy-by-class', {
    ...periodParams(modelId, period),
    threshold: String(threshold),
  });
```

---

## 6. Hooks

All hooks live in `hooks/useAnalytics.ts`. Each hook accepts `models` and `period` and returns `{ data, isLoading, isError }`. The `data` object is always keyed by `model_id`.

```ts
// hooks/useAnalytics.ts

import { useQueries } from '@tanstack/react-query';
import { Model, PeriodState } from '../types/analytics';
import * as svc from '../services/analyticsService';

// ─── Helper ──────────────────────────────────────────────────────────────────

function usePerModelQueries<T>(
  queryKeyPrefix: string,
  models: Model[],
  period: PeriodState,
  fetchFn: (modelId: string, period: PeriodState) => Promise<T>,
) {
  const results = useQueries({
    queries: models.map(model => ({
      queryKey: [queryKeyPrefix, model.id, period],
      queryFn:  () => fetchFn(model.id, period),
      enabled:  models.length > 0,
      staleTime: 5 * 60 * 1000,   // 5 min — analytics data doesn't change mid-session
    })),
  });

  const isLoading = results.some(r => r.isLoading);
  const isError   = results.some(r => r.isError);

  const data: Record<string, T> = {};
  results.forEach((result, i) => {
    if (result.data) data[models[i].id] = result.data;
  });

  return { data, isLoading, isError };
}

// ─── Transcription hooks ──────────────────────────────────────────────────────

export const useTranscriptionPeriodAccuracy = (models: Model[], period: PeriodState) =>
  usePerModelQueries('txn-period-accuracy', models, period, svc.fetchTranscriptionPeriodAccuracy);

export const useAccuracyTrend = (models: Model[], period: PeriodState) =>
  usePerModelQueries('txn-accuracy-trend', models, period, svc.fetchAccuracyTrend);

export const useAccuracyByDuration = (models: Model[], period: PeriodState) =>
  usePerModelQueries('txn-accuracy-by-duration', models, period, svc.fetchAccuracyByDuration);

export const useErrorBreakdown = (models: Model[], period: PeriodState) =>
  usePerModelQueries('txn-error-breakdown', models, period, svc.fetchErrorBreakdown);

export const useAccuracyDistribution = (models: Model[], period: PeriodState) =>
  usePerModelQueries('txn-accuracy-distribution', models, period, svc.fetchAccuracyDistribution);

// ─── Sentiment hooks ──────────────────────────────────────────────────────────

export const useSentimentPeriodAccuracy = (models: Model[], period: PeriodState) =>
  usePerModelQueries('snt-period-accuracy', models, period, svc.fetchSentimentPeriodAccuracy);

export const useSentimentTrend = (models: Model[], period: PeriodState) =>
  usePerModelQueries('snt-accuracy-trend', models, period, svc.fetchSentimentTrend);

export const usePerClassRecall = (models: Model[], period: PeriodState, threshold: number) =>
  usePerModelQueries('snt-per-class-recall', models, period,
    (modelId, p) => svc.fetchPerClassRecall(modelId, p, threshold));
```

---

## 7. Data Transforms — Merging Per-Model Responses for Charts

Each chart type needs the per-model data reshaped into a structure Recharts can consume. These transforms are pure functions — write them in `utils/analyticsTransforms.ts`.

---

### T2 / S2 — Multi-Line Trend Chart

**Raw data (per model):**
```json
{
  "data": [
    { "bucket": "2025-01-01T00:00:00Z", "avg_accuracy": 85.30, "evaluation_count": 48 },
    { "bucket": "2025-02-01T00:00:00Z", "avg_accuracy": 87.10, "evaluation_count": 61 }
  ]
}
```

**Target shape (Recharts `LineChart` `data` prop):**
```ts
[
  { bucket: "Jan 2025", "Model A": 85.30, "Model B": 82.10 },
  { bucket: "Feb 2025", "Model A": 87.10, "Model B": 84.50 },
]
```

**Transform:**
```ts
export function mergeTrendData(
  byModel: Record<string, { data: { bucket: string; avg_accuracy: number }[] }>,
  models: Model[],
): object[] {
  // Collect all unique buckets across all models
  const bucketSet = new Set<string>();
  Object.values(byModel).forEach(m => m.data.forEach(d => bucketSet.add(d.bucket)));
  const buckets = Array.from(bucketSet).sort();

  return buckets.map(bucket => {
    const row: Record<string, string | number> = {
      bucket: format(new Date(bucket), 'MMM yyyy'),
    };
    models.forEach(model => {
      const point = byModel[model.id]?.data.find(d => d.bucket === bucket);
      row[model.name] = point?.avg_accuracy ?? null;
    });
    return row;
  });
}
// For sentiment trend: same function — replace avg_accuracy key with accuracy.
```

Each `<Line dataKey={model.name} />` maps to one model. Pass `models.map(m => m.name)` to render one `<Line>` per model.

---

### T3 — Accuracy by Duration Grouped Bar

**Raw data (per model):**
```json
{ "data": [{ "bucket_start": 0, "avg_accuracy": 94.20 }, ...] }
```

**Target shape:**
```ts
[
  { bucket: "0–5s",  "Model A": 94.20, "Model B": 91.10 },
  { bucket: "5–10s", "Model A": 91.05, "Model B": 88.40 },
]
```

**Transform:**
```ts
export function mergeDurationData(
  byModel: Record<string, { bucket_width_seconds: number; data: { bucket_start: number; avg_accuracy: number }[] }>,
  models: Model[],
): object[] {
  const bucketWidth = Object.values(byModel)[0]?.bucket_width_seconds ?? 5;
  const bucketSet = new Set<number>();
  Object.values(byModel).forEach(m => m.data.forEach(d => bucketSet.add(d.bucket_start)));
  const buckets = Array.from(bucketSet).sort((a, b) => a - b);

  return buckets.map(b => {
    const row: Record<string, string | number> = {
      bucket: `${b}–${b + bucketWidth}s`,
    };
    models.forEach(model => {
      const point = byModel[model.id]?.data.find(d => d.bucket_start === b);
      row[model.name] = point?.avg_accuracy ?? null;
    });
    return row;
  });
}
```

---

### T4 — Error Breakdown Donut (no merge needed)

Each donut is rendered per model independently — no cross-model merge. The hook `data[model.id]` is passed directly to each `DonutChart` component.

**Data shape passed to component:**
```ts
{
  substitution_ratio: 53.17,
  deletion_ratio:     31.34,
  insertion_ratio:    15.49,
  total_errors:       284
}
```

**Recharts `Pie` data constructed inside the component:**
```ts
const pieData = [
  { name: 'Substitutions', value: data.substitution_ratio },
  { name: 'Deletions',     value: data.deletion_ratio },
  { name: 'Insertions',    value: data.insertion_ratio },
];
// If data.substitution_ratio === null → render "N/A" state instead of pie.
```

---

### T5 — Accuracy Distribution Box Plot

**Raw data (per model):**
```json
{
  "min": 12.50, "q1": 81.30, "median": 89.10,
  "q3": 94.70,  "max": 100.0, "mean": 88.45,
  "iqr": 13.40, "outliers": [12.50, 18.20]
}
```

**Box plot strategy using `ComposedChart`:**

The box is built from two stacked `Bar` layers per model:
- Layer 1 (transparent): height = Q1 — acts as invisible base to push the visible bar up.
- Layer 2 (coloured): height = Q3 − Q1 — the visible IQR box.

Whiskers use `ErrorBar` on a `Scatter` at the median point.
Outlier dots use a separate `Scatter` layer.

**Transform — one row per model:**
```ts
export function buildBoxPlotData(
  byModel: Record<string, { min: number; q1: number; median: number; q3: number; max: number; outliers: number[] }>,
  models: Model[],
) {
  return models.map(model => {
    const d = byModel[model.id];
    if (!d) return { name: model.name, q1: null, iqr: null, median: null, whiskerLow: null, whiskerHigh: null };
    return {
      name:        model.name,
      base:        d.q1,                      // transparent bar base (Y offset)
      iqr:         d.q3 - d.q1,               // visible box height
      median:      d.median,
      whiskerLow:  d.q1 - d.min,              // ErrorBar lower value
      whiskerHigh: d.max - d.q3,              // ErrorBar upper value
      outliers:    d.outliers,
      mean:        d.mean,
    };
  });
}
```

Render inside `ComposedChart`:
```tsx
<Bar dataKey="base"   stackId="box" fill="transparent" />
<Bar dataKey="iqr"    stackId="box" fill={COLOR}>
  <ErrorBar dataKey="whiskerHigh" width={4} strokeWidth={2} direction="y" />
</Bar>
<Scatter dataKey="median" ... />
```

---

### S3 — Per-Class Recall Grouped Bar

**Raw data (per model):**
```json
{
  "threshold": 70.0,
  "data": [
    { "sentiment_label": "Jealous", "recall": 22.00, "below_threshold": true },
    { "sentiment_label": "Angry",   "recall": 76.32, "below_threshold": false }
  ]
}
```

**Target shape (already sorted ascending by recall from BE):**
```ts
[
  { label: "Jealous", "Model A": 22.00, "Model B": 35.10 },
  { label: "Angry",   "Model A": 76.32, "Model B": 71.20 },
]
```

**Transform:**
```ts
export function mergePerClassData(
  byModel: Record<string, { data: { sentiment_label: string; recall: number }[] }>,
  models: Model[],
): object[] {
  // Use first model's label order (already sorted by BE)
  const firstModel = models.find(m => byModel[m.id]);
  if (!firstModel) return [];
  const labels = byModel[firstModel.id].data.map(d => d.sentiment_label);

  return labels.map(label => {
    const row: Record<string, string | number> = { label };
    models.forEach(model => {
      const point = byModel[model.id]?.data.find(d => d.sentiment_label === label);
      row[model.name] = point?.recall ?? null;
    });
    return row;
  });
}
```

**Threshold line:**
```tsx
// The threshold is consistent across models — read from any resolved response
const threshold = Object.values(byModelData)[0]?.threshold ?? 70;

<ReferenceLine y={threshold} stroke="#ef4444" strokeDasharray="4 4" label="Threshold" />
```

**Bar coloring** — use a custom `Bar` with `Cell` to colour each bar based on `below_threshold`:
```tsx
<Bar dataKey={model.name}>
  {chartData.map((entry, index) => {
    const modelData = byModel[model.id]?.data.find(d => d.sentiment_label === entry.label);
    const color = modelData?.below_threshold ? '#ef4444' : '#22c55e';
    return <Cell key={index} fill={color} />;
  })}
</Bar>
```

---

## 8. Component Contracts

### `<AnalyticsPage />`

```ts
// No props — top-level page component
// Owns: period state, models fetch, module toggle state
// Renders: PeriodSelector, ModuleToggle, TranscriptionSection, SentimentSection
```

### `<PeriodSelector />`

```ts
interface PeriodSelectorProps {
  value:    PeriodState;
  onChange: (period: PeriodState) => void;
}
// Renders: date range pickers for period_start / period_end + granularity select (week|month|quarter)
```

### `<TranscriptionSection />`

```ts
interface TranscriptionSectionProps {
  models: Model[];
  period: PeriodState;
}
// Calls all five transcription hooks internally.
// Renders all five transcription visuals.
```

### `<SentimentSection />`

```ts
interface SentimentSectionProps {
  models:    Model[];
  period:    PeriodState;
  threshold: number;          // default 70 — configurable via UI in section header
}
// Calls all three sentiment hooks internally.
// Renders all three sentiment visuals.
```

### `<ModelKPICard />` (used for both T1 and S1)

```ts
interface ModelKPICardProps {
  modelName:       string;
  accuracy:        number | null;
  evaluationCount: number;
  lowestClass?:    { sentiment_label: string; recall: number } | null;  // sentiment only
  isLoading:       boolean;
  isError:         boolean;
}
// If accuracy is null → render "N/A"
// If lowestClass present → render callout tag beneath accuracy
// evaluationCount renders as subtext e.g. "Based on 214 evaluations"
```

### Chart components

Each chart component is a thin wrapper around the Recharts chart. It receives already-transformed data and a `models` array for legend keys. It does not fetch data or call hooks.

```ts
interface TrendChartProps {
  data:     object[];       // output of mergeTrendData()
  models:   Model[];
  isLoading: boolean;
  isError:   boolean;
}

interface DurationChartProps {
  data:     object[];       // output of mergeDurationData()
  models:   Model[];
  isLoading: boolean;
  isError:   boolean;
}

interface DonutChartProps {
  modelName:  string;
  data:       { substitution_ratio: number | null; deletion_ratio: number | null; insertion_ratio: number | null; total_errors: number };
  isLoading:  boolean;
  isError:    boolean;
}

interface BoxPlotChartProps {
  data:     ReturnType<typeof buildBoxPlotData>;
  isLoading: boolean;
  isError:   boolean;
}

interface PerClassRecallChartProps {
  data:      object[];      // output of mergePerClassData()
  models:    Model[];
  threshold: number;
  byModel:   Record<string, { data: { sentiment_label: string; below_threshold: boolean }[] }>;
  isLoading: boolean;
  isError:   boolean;
}
```

---

## 9. Skeleton / Loading State

When `isLoading` is true for a chart, render a skeleton placeholder the same dimensions as the chart. Use plain CSS or an existing skeleton component from the design system. Do not render a spinner at the chart level — render a grey rounded rectangle of the same height.

When `isError` is true, render a minimal error state inside the chart container: icon + "Failed to load" text + retry button that calls `refetch()` from the query result.

---

## 10. File Structure

```
src/
├── pages/
│   └── AnalyticsPage.tsx
├── components/analytics/
│   ├── PeriodSelector.tsx
│   ├── ModuleToggle.tsx
│   ├── TranscriptionSection.tsx
│   ├── SentimentSection.tsx
│   ├── ModelKPICard.tsx
│   ├── charts/
│   │   ├── AccuracyTrendChart.tsx
│   │   ├── AccuracyByDurationChart.tsx
│   │   ├── ErrorBreakdownDonut.tsx
│   │   ├── AccuracyDistributionBoxPlot.tsx
│   │   ├── SentimentTrendChart.tsx
│   │   └── PerClassRecallChart.tsx
├── hooks/
│   └── useAnalytics.ts
├── services/
│   └── analyticsService.ts
├── utils/
│   └── analyticsTransforms.ts
└── types/
    └── analytics.ts
```

---

## 11. Model Color Assignment

Models need a consistent color across all charts (the same model is always the same color). Assign colors once at the `AnalyticsPage` level based on index and pass down or look up by `model.id`.

```ts
const MODEL_COLORS = ['#6366f1', '#f59e0b', '#10b981'];  // max 3 models

const modelColorMap: Record<string, string> = {};
models.forEach((model, i) => {
  modelColorMap[model.id] = MODEL_COLORS[i];
});
```

Pass `modelColorMap` to each section. Chart components use it when rendering `<Line>`, `<Bar>`, and `<Cell>` elements.

---

## 12. Acceptance Checklist

Before considering the implementation complete, verify:

- [ ] All models are fetched once on page mount via a single `useQuery` call
- [ ] All analytics hooks use `useQueries` to fetch per-model data in parallel
- [ ] Period selector changes invalidate and re-fetch all queries simultaneously
- [ ] All chart data passes through the transform functions in `analyticsTransforms.ts` before reaching Recharts
- [ ] `null` accuracy values render as `"N/A"` — never as `0` or `0%`
- [ ] `evaluation_count` is visible on KPI cards as subtext
- [ ] Donut charts render `"N/A"` state when `total_errors === 0`
- [ ] Per-class recall bars are coloured red below threshold, green above
- [ ] Threshold reference line is visible on S3 chart
- [ ] Each model has a consistent color across all charts
- [ ] Loading state shows skeleton at correct chart dimensions
- [ ] Error state shows retry option at chart level
- [ ] No chart component fetches data directly — all data flows from hooks via props
