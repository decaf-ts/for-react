/**
 * @module tests/unit/barcode-renderer.spec
 * @description Proves the barcode renderer contracts: module layout and reference defaults,
 * public surface, read-only allowlists, asynchronous argument/option validation before the lazy
 * encoder import, white background and quiet-zone enforcement, DOM-parser validation and
 * fail-closed behaviour, payload and parser-differential fuzzing (SAA-1490/SAA-1501) and the
 * validated container helper.
 */
import { ValidationError } from '@decaf-ts/db-decorators';
import fs from 'node:fs';
import path from 'node:path';
import {
  createBarcodeContainer,
  renderBarcodeSvg,
  validateBarcodeSvg,
} from '../../src/barcode/barcode-renderer/barcode-renderer';
import {
  ALLOWED_BARCODE_SVG_ATTRIBUTES,
  ALLOWED_BARCODE_SVG_ELEMENTS,
  BARCODE_DIMENSION_PATTERN,
  BARCODE_NUMERIC_RANGES,
  BARCODE_PADDING_OPTIONS,
  BOOLEAN_BARCODE_OPTIONS,
  COLOR_BARCODE_OPTIONS,
  DEFAULT_BARCODE_NUMERIC_RANGE,
  DEFAULT_BARCODE_OPTIONS,
  ENUM_BARCODE_OPTIONS,
  FONT_BARCODE_OPTIONS,
  MAX_BARCODE_TEXT_LENGTH,
  MIN_BARCODE_PADDING,
  NUMERIC_BARCODE_OPTIONS,
  TEXT_BARCODE_OPTIONS,
  BarcodeTypes,
} from '../../src/barcode/barcode-renderer/constants';
import type { BarcodeType } from '../../src/barcode/barcode-renderer/types';
import * as publicApi from '../../src/barcode/public-api';
import * as entry from '../../src/barcode/index';

const GS1_PAYLOAD = '(01)09501101530003(17)261231';
const PLAIN_PAYLOAD = 'https://example.test/barcode?batch=42';

const SYMBOLOGIES: BarcodeType[] = [
  BarcodeTypes.gs1datamatrix,
  BarcodeTypes.datamatrix,
  BarcodeTypes.qrcode,
];

const ALLOWED_SVG_ELEMENTS = new Set(['svg', 'defs', 'clippath', 'rect', 'path']);
const ALLOWED_SVG_ATTRIBUTES = new Set([
  'viewbox',
  'xmlns',
  'width',
  'height',
  'fill',
  'd',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'transform',
  'clip-path',
  'clip-rule',
  'id',
  'opacity',
]);
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const XMLNS_NAMESPACE = 'http://www.w3.org/2000/xmlns/';
const SVG_SCHEME_URI_PATTERN = /(?:javascript|vbscript|data)\s*:/i;
const SVG_TAG_PATTERN = /<\/?([a-zA-Z][\w:.-]*)/g;
const SVG_ATTRIBUTE_PATTERN = /\s([a-zA-Z_:][\w:.-]*)\s*=/g;

/**
 * Bypasses reported by the SAA-1501 security gate against the regex-based validator. They
 * target the HTML parser's view of the markup rather than the textual token stream, so only a
 * parsed-DOM oracle can prove they never reach the sink.
 */
const PARSER_DIFFERENTIAL_POCS = [
  '<svg><path d="M0 0"onmouseover="alert(document.domain)"/></svg>',
  "<svg><path d='M0 0'onmouseover='alert(1)'/></svg>",
  '<svg><path d="M0 0"href="https://attacker.example/"/></svg>',
  '<svg><path d="M0 0"href="&#106;avascript:alert(document.domain)"/></svg>',
  '<svg><path d="&#106;avascript:alert(document.domain)"/></svg>',
  '<svg><path d="&#100;ata:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=="/></svg>',
  '<svg></svg><svg></svg>',
  '<svg></svg>alert(1)<svg></svg>',
];

/** Payload fuzz corpus built from the SAA-1501 parser-differential constructs. */
const PARSER_DIFFERENTIAL_PAYLOADS = [
  '<svg><path d="M0 0"onmouseover="alert(1)"/></svg>',
  '"><svg><path d="M0 0"onmouseover="alert(1)"/></svg>',
  "' onload='alert(1)",
  'M0 0"onmouseover="alert(1)',
  '&#106;avascript:alert(document.domain)',
  '<svg></svg><svg></svg>',
  '<svg></svg>alert(1)<svg></svg>',
];

/** Option overrides that attempt the same constructs through encoder options. */
const PARSER_DIFFERENTIAL_OPTIONS: Array<Record<string, unknown>> = [
  { alttext: '"><path d="M0 0"onmouseover="alert(1)"/>' },
  { backgroundcolor: '"><path onmouseover="alert(1)"/>' },
  { textfont: "Arial' onload='alert(1)" },
  { barcolor: '&#106;avascript:alert(1)' },
  { rotate: 'N"><path onmouseover="alert(1)"/>' },
  { textxalign: 'center"onmouseover="alert(1)' },
];

const MALICIOUS_PAYLOADS = [
  '<script>alert(1)</script>',
  '"><script>alert(1)</script>',
  'onload=alert(1)',
  'javascript:alert(1)',
  'vbscript:msgbox(1)',
  'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
  '"double quotes"',
  "'single quotes'",
  'left < angle',
  'right > angle',
  'MiXeD<ScRiPt>CaSe</ScRiPt>',
  '<img src=x onerror=alert(1)>',
];

const MALICIOUS_OPTION_VALUES = [
  { backgroundcolor: '#ffffff" onload="alert(1)' },
  { backgroundcolor: 'javascript:alert(1)' },
  { backgroundcolor: '<script>alert(1)</script>' },
  { barcolor: '#ff0000" onload="alert(1)' },
  { barcolor: 'url(javascript:alert(1))' },
  { textcolor: '<script>alert(1)</script>' },
  { textcolor: '" onload="alert(1)' },
  { bordercolor: 'red;background:url(javascript:alert(1))' },
  { bordercolor: '<script>alert(1)</script>' },
  { textfont: '<script>alert(1)</script>' },
  { textfont: 'Arial;background:url(javascript:alert(1))' },
  { alttext: '<script>alert(1)</script>' },
  { alttext: '"><img src=x onerror=alert(1)>' },
  { foo: '<script>' },
  { rotate: 'X' },
  { rotate: '<script>' },
  { textxalign: 'middle' },
  { textyalign: '<script>' },
  { includetext: 'true' },
  { scale: 'not-a-number' },
  { scale: Number.NaN },
  { scale: Number.POSITIVE_INFINITY },
  { height: {} },
  { width: '12px' },
  { paddingwidth: '<script>' },
];

/**
 * Parser-oracle assertion for barcode output.
 *
 * Parses the markup with the same HTML sink semantics the application uses
 * (`DOMParser` -> `text/html`) and inspects the resulting DOM rather than the source string.
 * This is the assertion that closes the SAA-1501 parser differential: an attribute that is only
 * adjacent to a quoted value, or whose scheme is entity-encoded in the source, still has to
 * survive this walk. `xmlns` is the single tolerated namespaced attribute because the HTML parser
 * places it in the XMLNS namespace; every other namespaced attribute (for example `xlink:href`)
 * fails, and every attribute still has to be allowlisted.
 */
function expectSafeParsedSvg(svg: string): void {
  expect(typeof svg).toBe('string');

  const parsed = new DOMParser().parseFromString(svg, 'text/html');
  const roots = Array.from(parsed.body.children);
  expect(roots).toHaveLength(1);

  const root = roots[0];
  expect(root.namespaceURI).toBe(SVG_NAMESPACE);
  expect(root.localName.toLowerCase()).toBe('svg');

  const strayBodyNodes = Array.from(parsed.body.childNodes).filter(
    (node) =>
      node !== root &&
      !(node.nodeType === 3 && (node.textContent ?? '').trim().length === 0)
  );
  expect(strayBodyNodes).toHaveLength(0);

  const elements = [root, ...Array.from(root.querySelectorAll('*'))];
  expect(elements.length).toBeGreaterThan(0);

  for (const element of elements) {
    expect(element.namespaceURI).toBe(SVG_NAMESPACE);
    const elementName = element.localName.toLowerCase();
    expect(ALLOWED_SVG_ELEMENTS.has(elementName)).toBe(true);

    for (const attribute of Array.from(element.attributes)) {
      const attributeName = attribute.localName.toLowerCase();
      expect(attributeName.startsWith('on')).toBe(false);
      expect(ALLOWED_SVG_ATTRIBUTES.has(attributeName)).toBe(true);
      expect(SVG_SCHEME_URI_PATTERN.test(attribute.value)).toBe(false);

      if (attribute.namespaceURI !== null) {
        expect(attributeName).toBe('xmlns');
        expect(attribute.namespaceURI).toBe(XMLNS_NAMESPACE);
      }

      if (attributeName === 'xmlns') {
        expect(attribute.value).toBe(SVG_NAMESPACE);
      }
    }

    for (const child of Array.from(element.childNodes)) {
      if (child.nodeType === 3) {
        expect((child.textContent ?? '').trim()).toBe('');
      }
    }
  }
}

/** Asserts the shared output contract from SAA-1459 F1 / SAA-1490. */
function expectSafeSvg(svg: string): void {
  expect(typeof svg).toBe('string');
  expect(svg).toMatch(/^<svg[\s\S]*<\/svg>$/);
  expect(svg).not.toMatch(/<script/i);
  expect(svg).not.toMatch(/(?:^|[\s/])on[a-z][\w:-]*\s*=/i);
  expect(svg).not.toMatch(/(?:javascript|vbscript|data)\s*:/i);
  expect(svg).not.toMatch(/\b(?:href|xlink:href)\s*=/i);

  const elements = Array.from(svg.matchAll(SVG_TAG_PATTERN), (match) =>
    match[1].toLowerCase()
  );
  expect(elements.length).toBeGreaterThan(0);
  for (const element of elements) {
    expect(ALLOWED_SVG_ELEMENTS.has(element)).toBe(true);
  }

  const attributes = Array.from(
    svg.matchAll(SVG_ATTRIBUTE_PATTERN),
    (match) => match[1].toLowerCase()
  );
  for (const attribute of attributes) {
    expect(attribute.startsWith('on')).toBe(false);
    expect(attribute).not.toBe('href');
    expect(attribute).not.toBe('xlink:href');
  }

  expectSafeParsedSvg(svg);
}

interface EncoderModule {
  toSVG(options: Record<string, unknown>): string;
}

function currentEncoder(): EncoderModule {
  // Resolve through the live module registry so a resetModules() elsewhere in this suite
  // cannot leave a spy attached to an outdated instance.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('@bwip-js/browser').default as EncoderModule;
}

async function renderOrThrow(
  text: unknown,
  options?: unknown
): Promise<{ markup?: string; error?: unknown }> {
  try {
    return {
      markup: await renderBarcodeSvg(text as string, options as never),
    };
  } catch (error) {
    return { error };
  }
}

describe('barcode-renderer', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('ships the constants types interfaces and helper modules with the reference defaults', () => {
    const folder = path.resolve(__dirname, '../../src/barcode/barcode-renderer');
    for (const file of [
      'constants.ts',
      'types.ts',
      'interfaces.ts',
      'barcode-renderer.ts',
      'README.md',
    ]) {
      expect(fs.existsSync(path.join(folder, file))).toBe(true);
    }
    const typesSource = fs.readFileSync(path.join(folder, 'types.ts'), 'utf8');
    const interfacesSource = fs.readFileSync(
      path.join(folder, 'interfaces.ts'),
      'utf8'
    );
    expect(typesSource).toMatch(/export type BarcodeType = keyof typeof BarcodeTypes/);
    expect(interfacesSource).toMatch(/export interface BarcodeRenderOptions/);
    expect(interfacesSource).toMatch(/bcid\?: BarcodeType/);
    expect(interfacesSource).toMatch(/options\?: BarcodeOverrides/);

    expect(BarcodeTypes).toEqual({
      gs1datamatrix: 'gs1datamatrix',
      datamatrix: 'datamatrix',
      qrcode: 'qrcode',
    });
    expect(DEFAULT_BARCODE_OPTIONS).toEqual({
      text: '',
      includeBarcodeText: true,
      scale: 4,
      textxalign: 'center',
      textyalign: 'center',
      backgroundcolor: 'ffffff',
      paddingwidth: 4,
      paddingheight: 4,
    });
    expect(MIN_BARCODE_PADDING).toBe(1);
    expect(MAX_BARCODE_TEXT_LENGTH).toBe(4096);
    expect(DEFAULT_BARCODE_NUMERIC_RANGE).toEqual([-10000, 10000]);
    expect(BARCODE_PADDING_OPTIONS.size).toBe(7);
    expect(ALLOWED_BARCODE_SVG_ELEMENTS.size).toBe(5);
    expect(ALLOWED_BARCODE_SVG_ATTRIBUTES.size).toBe(16);
    expect(NUMERIC_BARCODE_OPTIONS.size).toBe(34);
    expect(BOOLEAN_BARCODE_OPTIONS.size).toBe(11);
    expect(COLOR_BARCODE_OPTIONS.size).toBe(4);
    expect(FONT_BARCODE_OPTIONS.size).toBe(2);
    expect(TEXT_BARCODE_OPTIONS.size).toBe(1);
    expect(Object.keys(ENUM_BARCODE_OPTIONS)).toEqual(['textxalign', 'textyalign', 'rotate']);
    expect(ENUM_BARCODE_OPTIONS.textxalign).toHaveLength(6);
    expect(ENUM_BARCODE_OPTIONS.textyalign).toHaveLength(3);
    expect(ENUM_BARCODE_OPTIONS.rotate).toHaveLength(4);
    expect(Object.keys(BARCODE_NUMERIC_RANGES)).toHaveLength(19);
    expect(BARCODE_NUMERIC_RANGES.scale).toEqual([0.01, 100]);
    expect(BARCODE_NUMERIC_RANGES.width).toEqual([1, 10000]);
    expect(BARCODE_NUMERIC_RANGES.padding).toEqual([0, 1000]);
    expect(BARCODE_DIMENSION_PATTERN.test('99999px')).toBe(true);
    expect(BARCODE_DIMENSION_PATTERN.test('280')).toBe(true);
    expect(BARCODE_DIMENSION_PATTERN.test('100000')).toBe(false);
  });

  it('exports only the documented names', () => {
    const expected = [
      'BarcodeTypes',
      'DEFAULT_BARCODE_OPTIONS',
      'DecafBarcode',
      'createBarcodeContainer',
      'registerBarcodeComponents',
      'renderBarcodeSvg',
      'validateBarcodeSvg',
    ].sort();
    expect(Object.keys(publicApi).sort()).toEqual(expected);
    expect(Object.keys(entry).sort()).toEqual(expected);
    expect(Object.keys(publicApi)).not.toContain('Barcode');
    expect(Object.keys(publicApi)).not.toContain('BarcodeComponent');
    expect(Object.keys(publicApi)).not.toContain('BarcodeType');
    expect(Object.keys(publicApi)).not.toContain('BarcodeRenderOptions');
  });

  it('keeps the SVG allowlists read-only', () => {
    const allowlists = [
      ALLOWED_BARCODE_SVG_ELEMENTS,
      ALLOWED_BARCODE_SVG_ATTRIBUTES,
      NUMERIC_BARCODE_OPTIONS,
      BOOLEAN_BARCODE_OPTIONS,
      COLOR_BARCODE_OPTIONS,
      FONT_BARCODE_OPTIONS,
      TEXT_BARCODE_OPTIONS,
      BARCODE_PADDING_OPTIONS,
    ];

    for (const allowlist of allowlists) {
      expect(Object.isFrozen(allowlist)).toBe(true);
      expect(() => (allowlist as Set<string>).add('script')).toThrow(TypeError);
      expect(() => (allowlist as Set<string>).delete('svg')).toThrow(TypeError);
      expect(() => (allowlist as Set<string>).clear()).toThrow(TypeError);
      expect(() =>
        allowlist.forEach((_value, _valueAgain, collection) =>
          (collection as Set<string>).add('script')
        )
      ).toThrow(TypeError);
    }
    expect(ALLOWED_BARCODE_SVG_ELEMENTS.has('svg')).toBe(true);
    expect(ALLOWED_BARCODE_SVG_ELEMENTS.has('script')).toBe(false);
    expect(() => validateBarcodeSvg('<svg><script>alert(1)</script></svg>')).toThrow(
      ValidationError
    );
  });

  it('rejects invalid arguments and options before importing the encoder', async () => {
    const encoder = jest.spyOn(currentEncoder(), 'toSVG');
    const invalidArguments: Array<[unknown, unknown]> = [
      [42, { bcid: BarcodeTypes.qrcode }],
      [null, undefined],
      [undefined, undefined],
      [{}, undefined],
      [[], undefined],
      [true, undefined],
      ['A'.repeat(4097), { bcid: BarcodeTypes.datamatrix }],
      [PLAIN_PAYLOAD, { bcid: 'code128' }],
      [PLAIN_PAYLOAD, { bcid: 'toString' }],
      [PLAIN_PAYLOAD, { bcid: 'constructor' }],
      [PLAIN_PAYLOAD, { bcid: '__proto__' }],
      [PLAIN_PAYLOAD, { bcid: '' }],
      [PLAIN_PAYLOAD, { options: { foo: 'bar' } }],
      [PLAIN_PAYLOAD, { options: { scale: 'not-a-number' } }],
      [PLAIN_PAYLOAD, { options: { scale: 1e9 } }],
      [PLAIN_PAYLOAD, { options: { rotate: 'X' } }],
      [PLAIN_PAYLOAD, { options: { includetext: 'true' } }],
      [PLAIN_PAYLOAD, { options: { height: {} } }],
    ];
    for (const [text, options] of invalidArguments) {
      const { markup, error } = await renderOrThrow(text, options);
      expect(error).toBeInstanceOf(ValidationError);
      expect(markup).toBeUndefined();
    }
    expect(encoder).not.toHaveBeenCalled();
    encoder.mockRestore();

    jest.resetModules();
    const imported: string[] = [];
    jest.doMock('@bwip-js/browser', () => {
      imported.push('@bwip-js/browser');
      return {
        __esModule: true,
        default: { toSVG: () => '<svg><path d="M0 0"/></svg>' },
      };
    });
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const fresh = require('../../src/barcode/barcode-renderer/barcode-renderer') as typeof import('../../src/barcode/barcode-renderer/barcode-renderer');
      await expect(
        fresh.renderBarcodeSvg(PLAIN_PAYLOAD, { options: { foo: 'bar' } as never })
      ).rejects.toThrow(/Invalid barcode option/);
      await expect(fresh.renderBarcodeSvg('A'.repeat(4097))).rejects.toThrow(
        /at most 4096 characters/
      );
      expect(imported).toEqual([]);
      await expect(fresh.renderBarcodeSvg(PLAIN_PAYLOAD)).resolves.toContain('<svg');
      expect(imported).toEqual(['@bwip-js/browser']);
    } finally {
      jest.dontMock('@bwip-js/browser');
      jest.resetModules();
    }
  });

  it('rejects out-of-range scale options and payloads over 4096 characters', async () => {
    for (const scale of [1e9, '1000000000', '1e9']) {
      const { markup, error } = await renderOrThrow(PLAIN_PAYLOAD, {
        options: { scale },
      });
      expect(error).toBeInstanceOf(ValidationError);
      expect(markup).toBeUndefined();
    }

    const overLimit = await renderOrThrow('A'.repeat(4097), {
      bcid: BarcodeTypes.datamatrix,
    });
    expect(overLimit.error).toBeInstanceOf(ValidationError);
    expect(overLimit.markup).toBeUndefined();

    const markup = await renderBarcodeSvg(PLAIN_PAYLOAD, {
      bcid: BarcodeTypes.datamatrix,
      options: { scale: 4 },
    });
    expectSafeSvg(markup);
    expect(markup).toContain('<path');
  });

  it('rejects dangerous option values and never leaks a malicious option marker', async () => {
    for (const badOptions of MALICIOUS_OPTION_VALUES) {
      const { markup, error } = await renderOrThrow(PLAIN_PAYLOAD, {
        options: badOptions,
      });
      expect(markup).toBeUndefined();
      expect(error).toBeInstanceOf(ValidationError);
    }

    const marker = 'XSS_MARKER_9f3c2b';
    const maliciousOptions = [
      { alttext: `${marker}<script>` },
      { backgroundcolor: `${marker}" onload="alert(1)` },
      { textfont: `${marker};background:url(javascript:alert(1))` },
      { foo: marker },
    ];
    for (const options of maliciousOptions) {
      const { markup, error } = await renderOrThrow(PLAIN_PAYLOAD, { options });
      expect(error).toBeInstanceOf(ValidationError);
      expect(markup).toBeUndefined();
      if (markup !== undefined) {
        expect(markup).not.toContain(marker);
        expect(markup).not.toMatch(/<script|onload\s*=|javascript:/i);
      }
    }
  });

  it('rejects unsupported symbologies prototype keys and non-string text and defaults to datamatrix', async () => {
    for (const bcid of ['code128', 'ean13', '<script>', 'DATAMATRIX', '']) {
      const { markup, error } = await renderOrThrow(PLAIN_PAYLOAD, { bcid });
      expect(error).toBeInstanceOf(ValidationError);
      expect(markup).toBeUndefined();
    }
    for (const bcid of ['toString', 'constructor', '__proto__']) {
      await expect(
        renderBarcodeSvg(PLAIN_PAYLOAD, { bcid: bcid as never })
      ).rejects.toThrow(ValidationError);
    }
    for (const text of [42, null, undefined, {}, [], true]) {
      const { markup, error } = await renderOrThrow(text, {
        bcid: BarcodeTypes.qrcode,
      });
      expect(error).toBeInstanceOf(ValidationError);
      expect(markup).toBeUndefined();
    }

    const markup = await renderBarcodeSvg(PLAIN_PAYLOAD);
    expectSafeSvg(markup);
    expect(markup).toContain('<path');
  });

  it('accepts a 4096 character payload and rejects 4097 and coercing numeric scale bounds', async () => {
    const encoder = jest
      .spyOn(currentEncoder(), 'toSVG')
      .mockReturnValue('<svg><path d="M0 0"/></svg>');
    try {
      expect(
        await renderBarcodeSvg('A'.repeat(4096), { bcid: BarcodeTypes.qrcode })
      ).toBe('<svg><path d="M0 0"/></svg>');
      await expect(renderBarcodeSvg('A'.repeat(4097))).rejects.toThrow(
        ValidationError
      );
      expect(encoder).toHaveBeenCalledTimes(1);

      encoder.mockClear();
      await renderBarcodeSvg(PLAIN_PAYLOAD, { options: { scale: '0.01' } });
      await renderBarcodeSvg(PLAIN_PAYLOAD, { options: { scale: 100 } });
      expect(encoder).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({ scale: 0.01 })
      );
      expect(encoder).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ scale: 100 })
      );
      await expect(
        renderBarcodeSvg(PLAIN_PAYLOAD, { options: { scale: 0.009 } })
      ).rejects.toThrow(ValidationError);
      await expect(
        renderBarcodeSvg(PLAIN_PAYLOAD, { options: { scale: 100.01 } })
      ).rejects.toThrow(ValidationError);
    } finally {
      encoder.mockRestore();
    }
  });

  it('rejects a wrong-case symbology', async () => {
    await expect(
      renderBarcodeSvg(PLAIN_PAYLOAD, { bcid: 'DATAMATRIX' as never })
    ).rejects.toThrow(ValidationError);
  });

  it('renders valid overrides for every symbology and keeps a white background and non-zero quiet zone', async () => {
    const overrides: Array<Record<string, unknown>> = [
      { scale: 4 },
      { backgroundcolor: '#003366' },
      { barcolor: '123456', includetext: true },
      { rotate: 'R' },
      { textxalign: 'center' },
    ];

    for (const bcid of SYMBOLOGIES) {
      const text = bcid === BarcodeTypes.gs1datamatrix ? GS1_PAYLOAD : PLAIN_PAYLOAD;
      for (const options of overrides) {
        const markup = await renderBarcodeSvg(text, {
          bcid,
          options: options as never,
        });
        expectSafeSvg(markup);
        expect(markup.length).toBeGreaterThan(0);
      }

      const markup = await renderBarcodeSvg(text, {
        bcid,
        options: {
          backgroundcolor: '#003366',
          padding: 0,
          paddingwidth: 0,
          paddingheight: 0,
          paddingtop: 0,
          paddingleft: 0,
          paddingright: 0,
          paddingbottom: 0,
        },
      });
      const svg = new DOMParser().parseFromString(markup, 'text/html').body
        .firstElementChild as SVGSVGElement;
      const background = svg.querySelector('rect');
      const [, , width, height] = (svg.getAttribute('viewBox') ?? '')
        .split(/\s+/)
        .map(Number);
      const pathValues = Array.from(svg.querySelectorAll('path'), (element) =>
        Array.from(
          element.getAttribute('d')?.matchAll(/-?\d+(?:\.\d+)?/g) ?? [],
          ([value]) => Number(value)
        )
      ).flat();

      expect(background?.getAttribute('fill')).toBe('#ffffff');
      expect(pathValues.length).toBeGreaterThan(0);
      expect(Math.min(...pathValues)).toBeGreaterThanOrEqual(1);
      expect(Math.max(...pathValues)).toBeLessThanOrEqual(
        Math.max(width, height) - 1
      );
      expectSafeSvg(markup);
    }
  });

  it('rejects parser-differential PoCs and accepts a minimal safe svg through the parsed DOM oracle', () => {
    for (const svg of PARSER_DIFFERENTIAL_POCS) {
      expect(() => validateBarcodeSvg(svg)).toThrow(ValidationError);
    }

    const svg = '<svg><path d="M0 0"/></svg>';
    expect(validateBarcodeSvg(svg)).toBe(svg);
    expectSafeParsedSvg(svg);
  });

  it('rejects comments processing instructions CDATA text non-SVG namespaces wrong xmlns and multiple roots', () => {
    const rejected = [
      '<svg><!-- unsafe --></svg>',
      '<svg><?unsafe instruction?></svg>',
      '<svg><![CDATA[unsafe]]></svg>',
      '<svg>unsafe</svg>',
      '<svg><math><mi>x</mi></math></svg>',
      '<svg xmlns="http://example.test/evil"></svg>',
      '<svg></svg><svg></svg>',
    ];
    for (const svg of rejected) {
      expect(() => validateBarcodeSvg(svg)).toThrow(ValidationError);
    }
  });

  it('rejects disallowed markup shapes and attributes', () => {
    const rejected: Array<[string, string]> = [
      ['a non-svg root', '<div>hello</div>'],
      ['an empty string', ''],
      ['a non-string value', 123 as unknown as string],
      ['markup outside the root element', '<svg></svg><script>alert(1)</script>'],
      ['a script element', '<svg><script>alert(1)</script></svg>'],
      ['an event-handler attribute', '<svg onload="alert(1)"></svg>'],
      ['a javascript URI', '<svg><path d="javascript:alert(1)" /></svg>'],
      ['a vbscript URI', '<svg><path d="vbscript:msgbox(1)" /></svg>'],
      [
        'a data URI',
        '<svg><path d="data:text/html,<script>alert(1)</script>" /></svg>',
      ],
      ['a foreignObject element', '<svg><foreignObject></foreignObject></svg>'],
      ['an anchor element', '<svg><a href="https://example.test">x</a></svg>'],
      ['an href attribute', '<svg><path href="https://example.test" /></svg>'],
      [
        'an xlink:href attribute',
        '<svg><path xlink:href="https://example.test" /></svg>',
      ],
      [
        'a style attribute',
        '<svg style="background:url(javascript:alert(1))"></svg>',
      ],
      ['an unlisted element', '<svg><image /></svg>'],
      ['an unlisted attribute', '<svg><path data-x="1" /></svg>'],
    ];
    for (const [, svg] of rejected) {
      expect(() => validateBarcodeSvg(svg)).toThrow(ValidationError);
    }
  });

  it('fails closed when DOMParser is unavailable', () => {
    const original = globalThis.DOMParser;
    try {
      Object.defineProperty(globalThis, 'DOMParser', {
        configurable: true,
        writable: true,
        value: undefined,
      });
      expect(() => validateBarcodeSvg('<svg></svg>')).toThrow(ValidationError);
    } finally {
      Object.defineProperty(globalThis, 'DOMParser', {
        configurable: true,
        writable: true,
        value: original,
      });
    }
  });

  it('never emits unsafe markup for malicious payloads and valid gs1 output', async () => {
    for (const bcid of [BarcodeTypes.datamatrix, BarcodeTypes.qrcode]) {
      for (const payload of MALICIOUS_PAYLOADS) {
        const { markup, error } = await renderOrThrow(payload, { bcid });
        if (error) {
          expect(error).toBeInstanceOf(ValidationError);
          expect(markup).toBeUndefined();
          continue;
        }
        expectSafeSvg(markup as string);
      }
    }
    for (const payload of MALICIOUS_PAYLOADS) {
      const { markup, error } = await renderOrThrow(payload, {
        bcid: BarcodeTypes.gs1datamatrix,
      });
      if (error) {
        expect(markup).toBeUndefined();
        continue;
      }
      expectSafeSvg(markup as string);
    }

    const gs1 = await renderBarcodeSvg(GS1_PAYLOAD, {
      bcid: BarcodeTypes.gs1datamatrix,
    });
    expectSafeSvg(gs1);
    expect(gs1).not.toContain(GS1_PAYLOAD);

    for (const bcid of SYMBOLOGIES) {
      const text = bcid === BarcodeTypes.gs1datamatrix ? GS1_PAYLOAD : PLAIN_PAYLOAD;
      const markup = await renderBarcodeSvg(text, { bcid });
      expectSafeSvg(markup);
      expect(() => validateBarcodeSvg(markup)).not.toThrow();
    }
  });

  it('renders or rejects parser-differential payloads and options with only safe parsed DOM output', async () => {
    for (const bcid of SYMBOLOGIES) {
      for (const payload of PARSER_DIFFERENTIAL_PAYLOADS) {
        const { markup, error } = await renderOrThrow(payload, { bcid });
        if (error) {
          expect(markup).toBeUndefined();
          continue;
        }
        expectSafeParsedSvg(markup as string);
      }
      for (const options of PARSER_DIFFERENTIAL_OPTIONS) {
        const text =
          bcid === BarcodeTypes.gs1datamatrix ? GS1_PAYLOAD : PLAIN_PAYLOAD;
        const { markup, error } = await renderOrThrow(text, {
          bcid,
          options,
        });
        if (error) {
          expect(markup).toBeUndefined();
          continue;
        }
        expectSafeParsedSvg(markup as string);
      }
    }
  });

  it('returns a validated svg container validates all symbologies and never exposes PoCs', async () => {
    const consoleErrorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    try {
      const container = await createBarcodeContainer(PLAIN_PAYLOAD, {
        bcid: BarcodeTypes.datamatrix,
        width: '280px',
        height: '120',
      });
      expect(container).toBeInstanceOf(HTMLElement);
      expect(container?.innerHTML).toMatch(/^<svg[\s\S]*<\/svg>$/);
      expect(() =>
        validateBarcodeSvg(container?.innerHTML ?? '')
      ).not.toThrow();
      expectSafeSvg(container?.innerHTML ?? '');
      expect(container?.getAttribute('style')).toBe(
        'width: 280px; height: 120;'
      );

      const gs1 = await createBarcodeContainer(GS1_PAYLOAD, {
        bcid: BarcodeTypes.gs1datamatrix,
      });
      expect(gs1).toBeInstanceOf(HTMLElement);
      expect(() => validateBarcodeSvg(gs1?.innerHTML ?? '')).not.toThrow();

      for (const bcid of SYMBOLOGIES) {
        const text =
          bcid === BarcodeTypes.gs1datamatrix ? GS1_PAYLOAD : PLAIN_PAYLOAD;
        const element = await createBarcodeContainer(text, { bcid });
        expect(element).toBeInstanceOf(HTMLElement);
        expect(() => validateBarcodeSvg(element?.innerHTML ?? '')).not.toThrow();
        expectSafeParsedSvg(element?.innerHTML ?? '');
      }

      for (const payload of PARSER_DIFFERENTIAL_POCS) {
        const element = await createBarcodeContainer(payload, {
          bcid: BarcodeTypes.datamatrix,
        });
        if (element === undefined) {
          expect(consoleErrorSpy).toHaveBeenCalled();
          continue;
        }
        expectSafeParsedSvg(element.innerHTML);
        expect(element.innerHTML).not.toMatch(SVG_SCHEME_URI_PATTERN);
      }
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('returns undefined and logs when options are rejected or encoding fails', async () => {
    const consoleErrorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    try {
      for (const badOptions of MALICIOUS_OPTION_VALUES) {
        const container = await createBarcodeContainer(PLAIN_PAYLOAD, {
          options: badOptions as never,
        });
        expect(container).toBeUndefined();
        expect(consoleErrorSpy).toHaveBeenCalled();
      }

      consoleErrorSpy.mockClear();
      const encoder = jest.spyOn(currentEncoder(), 'toSVG').mockImplementation(() => {
        throw new Error('encoding failed');
      });
      try {
        expect(await createBarcodeContainer(PLAIN_PAYLOAD)).toBeUndefined();
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Invalid barcode data supplied:',
          expect.any(Error)
        );
      } finally {
        encoder.mockRestore();
      }
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('throws ValidationError for invalid width and height before encoding', async () => {
    const invalidDimensions = [
      '280px; background: url(javascript:alert(1))',
      'auto',
      '12rem',
      '123456',
      '<script>',
      '280 px',
    ];
    const encoder = jest.spyOn(currentEncoder(), 'toSVG');
    try {
      for (const width of invalidDimensions) {
        await expect(
          createBarcodeContainer(PLAIN_PAYLOAD, { width })
        ).rejects.toThrow(ValidationError);
      }
      for (const height of invalidDimensions) {
        await expect(
          createBarcodeContainer(PLAIN_PAYLOAD, { height })
        ).rejects.toThrow(ValidationError);
      }
      await expect(
        createBarcodeContainer(PLAIN_PAYLOAD, { width: '100000' })
      ).rejects.toThrow(ValidationError);
      await expect(
        createBarcodeContainer(PLAIN_PAYLOAD, { height: 'auto' })
      ).rejects.toThrow(ValidationError);
      expect(encoder).not.toHaveBeenCalled();
    } finally {
      encoder.mockRestore();
    }
  });

  it('accepts the five digit dimension edge and rejects out of pattern values before encoding', async () => {
    const encoder = jest
      .spyOn(currentEncoder(), 'toSVG')
      .mockReturnValue('<svg><path d="M0 0"/></svg>');
    try {
      expect(
        await createBarcodeContainer(PLAIN_PAYLOAD, { width: '99999px' })
      ).toBeInstanceOf(HTMLElement);
      expect(encoder).toHaveBeenCalledTimes(1);

      encoder.mockClear();
      for (const width of ['100000', '', '10\n']) {
        await expect(
          createBarcodeContainer(PLAIN_PAYLOAD, { width })
        ).rejects.toThrow(ValidationError);
      }
      expect(encoder).not.toHaveBeenCalled();
    } finally {
      encoder.mockRestore();
    }
  });
});
