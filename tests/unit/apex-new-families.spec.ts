/**
 * @module tests/unit/apex-new-families.spec
 * @description Pure option-builder contract of the scatter, funnel, heatmap and treemap Apex
 * families, ported from the for-angular `apex-new-families.spec.ts`.
 */
import {
  ApexFunnelChartConfigModel,
  ApexHeatmapChartConfigModel,
  ApexTreemapChartConfigModel,
  ScatterChartConfigModel,
  buildApexConfigModel,
  buildApexFunnelOptions,
  buildApexHeatmapOptions,
  buildApexOptions,
  buildApexScatterOptions,
  buildApexTreemapOptions,
  type ApexChartType,
  type IApexPalette,
} from '../../src/charts/public-api';
import en from '../../src/lib/i18n/data/en.json';
import pt from '../../src/lib/i18n/data/pt.json';

const palette: IApexPalette = {
  colors: ['#112233', '#445566'],
  text: '#101010',
  grid: '#dddddd',
  mode: 'light',
  fontFamily: 'Test',
  fontSizes: { xs: '11px', sm: '13px', base: '15px', lg: '17px', xl: '19px' },
};

const slices = [
  { name: 'Visits', value: 40 },
  { name: 'Orders', value: 10 },
];
const cells = [
  { x: 'Jan', y: 10, series: 'A' },
  { x: 'Feb', y: 20, series: 'A' },
  { x: 'Jan', y: 5, series: 'B' },
];

type Family = {
  type: ApexChartType;
  component: string;
  rows: Record<string, unknown>[];
  config: object;
  mark: string;
  marks: number;
  cell: string;
  model: unknown;
};

const families: Family[] = [
  {
    type: 'scatter',
    component: 'scatter',
    rows: cells,
    config: { seriesField: 'series' },
    mark: '.apexcharts-scatter-series .apexcharts-marker',
    marks: 3,
    cell: 'Feb',
    model: ScatterChartConfigModel,
  },
  {
    type: 'funnel',
    component: 'funnel',
    rows: slices,
    config: {},
    mark: '.apexcharts-bar-area',
    marks: 2,
    cell: 'Orders',
    model: ApexFunnelChartConfigModel,
  },
  {
    type: 'heatmap',
    component: 'heatmap',
    rows: cells,
    config: { seriesField: 'series' },
    mark: '.apexcharts-heatmap-rect',
    marks: 4,
    cell: 'Feb',
    model: ApexHeatmapChartConfigModel,
  },
  {
    type: 'treemap',
    component: 'treemap',
    rows: slices,
    config: {},
    mark: '.apexcharts-treemap-rect',
    marks: 2,
    cell: 'Orders',
    model: ApexTreemapChartConfigModel,
  },
];

describe('scatter, funnel, heatmap and treemap options', () => {
  it('scatter keeps repeated x values, picks the axis by the data and drops rows without a numeric y', () => {
    const numeric = buildApexScatterOptions(
      {},
      [
        { x: 1, y: 2 },
        { x: 1, y: 3 },
        { x: 2, y: null },
      ],
      palette,
      300
    );
    expect(numeric.series).toEqual([
      {
        name: 'y',
        data: [
          { x: 1, y: 2 },
          { x: 1, y: 3 },
        ],
      },
    ]);
    expect(numeric.xaxis?.max).toBeUndefined();

    const named = buildApexScatterOptions({ seriesField: 'series', symbolSize: 12 }, cells, palette, 300);
    expect(named.series).toEqual([
      {
        name: 'A',
        data: [
          { x: 1, y: 10 },
          { x: 2, y: 20 },
        ],
      },
      { name: 'B', data: [{ x: 1, y: 5 }] },
    ]);
    expect(named.xaxis).toMatchObject({ min: 0, max: 3, tickAmount: 3 });
    const format = named.xaxis?.labels?.formatter as (value: string) => string;
    expect(['0', '1', '2', '3'].map(format)).toEqual(['', 'Jan', 'Feb', '']);
    expect(named.markers?.size).toBe(6);
  });

  it('funnel draws one centered stage per row, in row order, labelled with name and value', () => {
    const options = buildApexFunnelOptions({}, [...slices].reverse(), palette, 300);
    expect(options.series).toEqual([{ name: 'value', data: [10, 40] }]);
    expect(options.plotOptions?.bar).toMatchObject({ horizontal: true, isFunnel: true, distributed: true });
    const format = options.dataLabels?.formatter as unknown as (value: number, o: { dataPointIndex: number }) => string;
    expect(format(40, { dataPointIndex: 1 })).toBe('Visits: 40');
  });

  it('heatmap shades one hue, keeps a gap as null and follows the legend flag', () => {
    const options = buildApexHeatmapOptions({ seriesField: 'series' }, cells, palette, 300);
    expect(options.series).toEqual([
      {
        name: 'A',
        data: [
          { x: 'Jan', y: 10 },
          { x: 'Feb', y: 20 },
        ],
      },
      {
        name: 'B',
        data: [
          { x: 'Jan', y: 5 },
          { x: 'Feb', y: null },
        ],
      },
    ]);
    expect(options.colors).toEqual(['#112233', '#112233']);
    expect(options.plotOptions?.heatmap?.colorScale?.gradientLegend?.enabled).toBe(true);
    expect(buildApexHeatmapOptions({ legend: false }, cells, palette, 300).legend?.show).toBe(false);
  });

  it('treemap sizes one named tile per row', () => {
    const options = buildApexTreemapOptions({}, slices, palette, 300);
    expect(options.series).toEqual([
      {
        name: 'value',
        data: [
          { x: 'Visits', y: 40 },
          { x: 'Orders', y: 10 },
        ],
      },
    ]);
    expect(options.colors).toEqual(['#112233', '#445566']);
  });

  it.each(families)(
    '$type takes color, font and mode from the palette and its texts from both catalogs',
    ({ type, model }) => {
      const options = buildApexOptions(type, {}, slices, { ...palette, mode: 'dark' }, 300);
      expect(options.theme?.mode).toBe('dark');
      expect(options.chart).toMatchObject({ foreColor: '#101010', fontFamily: 'Test' });
      expect(['11px', '13px']).toContain(options.dataLabels?.style?.fontSize ?? options.xaxis?.labels?.style?.fontSize);
      expect(buildApexConfigModel(type, { title: 'T' })).toBeInstanceOf(model);
      for (const catalog of [en, pt]) {
        const chart = catalog.component.chart as unknown as {
          type: Record<string, string>;
          form: { placeholder: Record<string, string> };
        };
        expect(chart.type[type]).toBeTruthy();
        expect(chart.form.placeholder[type]).toBeTruthy();
      }
    }
  );
});

