/**
 * @module demo/pages/AsciiPage
 * @description Demo page exercising the `@decaf-ts/for-react/ascii` secondary entry.
 * @summary Shows named and direct pieces (static, animated, canvas and mono), banner options,
 * theme overrides, animation playback, canvas traces, width handling and direct `mount()` usage
 * beside the React components. Mirrors the for-angular `ascii.page`.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  banner,
  canvas,
  cellWidth,
  DecafAscii,
  DecafAsciiBanner,
  fonts,
  isPiece,
  load,
  mount,
  names,
  pieceIn,
  shadows,
  UPSTREAM,
  type IAsciiBannerTheme,
  type IAsciiTheme,
  type Piece,
} from "../../src/ascii";
import { DecafCardTitle, useTranslate } from "../../src/lib";

const WIDTH_ROWS = ["A新BアC", "新新 A ", "-新A新-", "A   B  C"];

/**
 * @description Synthetic direct piece with narrow and full-width characters to show width handling.
 */
const WIDTH_PIECE: Piece = {
  meta: {
    name: "width sample",
    category: "type",
    note: "narrow and full-width characters in one frame",
    cols: 5,
    rows: 4,
    fps: 0,
  },
  default: () => () => WIDTH_ROWS.join("\n"),
};

const CUSTOM_THEME: Partial<IAsciiTheme> = {
  root: "block rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-4",
};

const CUSTOM_BANNER_THEME: Partial<IAsciiBannerTheme> = {
  root: "block rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-4",
};

const BANNER_COLORS: readonly string[] = ["#f97316", "#f778ba"];

const BANNER_OPTIONS = {
  color: "#f97316",
  shadow: "rounded",
  effect: "glint",
} as const;

const WIDTH_SAMPLES = ["a", "A", "新", "ア", "한"].map((char) => ({
  char,
  cells: cellWidth(char.charCodeAt(0)),
}));

/**
 * @description ASCII entry demo page.
 * @summary Hosts the two ascii components across their public props, plus a mounted `<pre>` and a
 * width table computed through `cellWidth`, so every documented feature of the entry is visible.
 * @returns {React.ReactElement} The ascii demo page.
 */
export function AsciiPage() {
  const translate = useTranslate();
  const mountHost = useRef<HTMLPreElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [mountedName, setMountedName] = useState("");

  const playbackOptions = useMemo(
    () => ({ motion: playing, fps: playing ? 15 : 0 }),
    [playing]
  );

  const summary = useMemo(
    () => ({
      pieces: names.length,
      canvasPieces: canvas.size,
      fonts: Object.keys(fonts).length,
      shadows: Object.keys(shadows).length,
      version: UPSTREAM.version,
      knownPiece: isPiece("donut"),
      bannerName: banner("ASCII").meta.name,
    }),
    []
  );

  useEffect(() => {
    const host = mountHost.current;
    if (!host || !isPiece("box-frames")) return;
    let stop: (() => void) | undefined;
    let live = true;
    void load["box-frames"]()
      .then((module) => {
        if (!live) return;
        const piece = pieceIn(module, "box-frames");
        setMountedName(piece.meta.name);
        stop = mount(host, piece);
      })
      .catch((error: unknown) => {
        console.warn("<app-ascii> could not mount piece:", error);
      });
    return () => {
      live = false;
      stop?.();
    };
  }, []);

  return (
    <>
      <DecafCardTitle content="asciiPage.title" translatable />
      <p className="mb-4 max-w-3xl text-gray-500 dark:text-gray-100">
        {translate("asciiPage.intro")}
      </p>
        <div className="dcf-ascii-grid dcf-grid dcf-grid-medium dcf-child-width-1-1 dcf-child-width-1-2@l">
          <section className="min-w-0 dcf-first-column" data-testid="ascii-pieces-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.pieces_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.pieces_note")}
            </p>
            <div className="space-y-4">
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.static_piece")}
                </h3>
                <DecafAscii
                  piece="box-frames"
                  label="Box frames"
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.animated_piece")}
                </h3>
                <DecafAscii
                  piece="donut"
                  fps={12}
                  label="Donut"
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.options_piece")}
                </h3>
                <DecafAscii
                  piece="big-text"
                  options={{ text: "ASCII" }}
                  label="Big text"
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.direct_piece")}
                </h3>
                <DecafAscii
                  piece={WIDTH_PIECE}
                  label="Width sample"
                />
              </div>
            </div>
          </section>

          <section className="min-w-0" data-testid="ascii-canvas-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.canvas_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.canvas_note")}
            </p>
            <div className="space-y-4">
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.canvas_piece")}
                </h3>
                <DecafAscii
                  piece="rust"
                  label="Rust logo"
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.mono_piece")}
                </h3>
                <DecafAscii
                  piece="rust"
                  mono
                  label="Rust logo mono"
                />
              </div>
            </div>
          </section>

          <section className="min-w-0 dcf-grid-margin dcf-first-column" data-testid="ascii-width-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.width_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.width_note")}
            </p>
            <table
              className="mb-4 w-full max-w-sm text-left text-sm"
              data-testid="ascii-width-table"
            >
              <caption className="sr-only">
                {translate("asciiPage.sections.width_title")}
              </caption>
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="py-1 font-semibold">
                    {translate("asciiPage.width.char")}
                  </th>
                  <th className="py-1 font-semibold">
                    {translate("asciiPage.width.cells")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {WIDTH_SAMPLES.map((sample) => (
                  <tr
                    key={sample.char}
                    className="border-b border-gray-100 dark:border-gray-800"
                  >
                    <td className="py-1 font-mono" data-testid="ascii-width-char">
                      {sample.char}
                    </td>
                    <td className="py-1" data-testid="ascii-width-cells">
                      {sample.cells}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p
              className="text-sm text-gray-500 dark:text-gray-400"
              data-testid="ascii-width-piece-label"
            >
              {translate("asciiPage.labels.width_piece")}
            </p>
            <pre
              className="overflow-x-auto rounded border border-gray-200 p-2 font-mono dark:border-gray-700"
              data-testid="ascii-width-preview"
            >
              {WIDTH_ROWS.join("\n")}
            </pre>
          </section>

          <section className="min-w-0 dcf-grid-margin" data-testid="ascii-playback-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.playback_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.playback_note")}
            </p>
            <button
              type="button"
              className="mb-3 rounded-md border border-gray-300 px-3 py-1 text-sm dark:border-gray-600"
              data-testid="ascii-playback-toggle"
              aria-pressed={playing}
              onClick={() => setPlaying((value) => !value)}
            >
              {translate(
                playing ? "asciiPage.playback.pause" : "asciiPage.playback.play"
              )}
            </button>
            <DecafAscii
              piece="cat"
              options={playbackOptions}
              label="Animated cat"
            />
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.playback.motion_note")}
            </p>
            <DecafAscii
              piece="donut"
              options={{ motion: true }}
              fps={8}
              label="Forced motion donut"
            />
          </section>

          <section className="min-w-0 dcf-grid-margin dcf-first-column" data-testid="ascii-themes-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.themes_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.themes_note")}
            </p>
            <h3 className="mb-1 text-sm font-semibold">
              {translate("asciiPage.labels.custom_ascii_theme")}
            </h3>
            <DecafAscii
              piece="donut"
              theme={CUSTOM_THEME}
              className="text-primary-500"
              label="Themed donut"
            />
            <h3 className="mb-1 mt-4 text-sm font-semibold">
              {translate("asciiPage.labels.custom_banner_theme")}
            </h3>
            <DecafAsciiBanner
              text="THEME"
              effect="still"
              theme={CUSTOM_BANNER_THEME}
              className="text-primary-500"
            />
          </section>

          <section className="min-w-0 dcf-grid-margin" data-testid="ascii-banner-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.banner_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.banner_note")}
            </p>
            <div className="space-y-4">
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.banner_default")}
                </h3>
                <DecafAsciiBanner
                  text="DECAF"
                  effect="still"
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.banner_typed")}
                </h3>
                <DecafAsciiBanner
                  text="DEMO"
                  font="tall"
                  shadow="single"
                  fill="#"
                  effect="type"
                  type={{ step: 0.25 }}
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.banner_options")}
                </h3>
                <DecafAsciiBanner
                  text="ASCII"
                  options={BANNER_OPTIONS}
                  font="slim"
                  shadow="none"
                />
              </div>
              <div>
                <h3 className="mb-1 text-sm font-semibold">
                  {translate("asciiPage.labels.banner_colored")}
                </h3>
                <DecafAsciiBanner
                  text="COLOR"
                  color={BANNER_COLORS}
                  shadow="rounded"
                  effect="still"
                />
                <DecafAsciiBanner
                  text="COLOR"
                  color={BANNER_COLORS}
                  shadow="rounded"
                  effect="still"
                  mono
                />
              </div>
            </div>
          </section>

          <section className="min-w-0 dcf-grid-margin dcf-first-column" data-testid="ascii-mount-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.mounting_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.mounting_note")}
            </p>
            <p className="mb-2 text-sm" data-testid="ascii-mounted-name">
              {translate("asciiPage.mount.mounted", { name: mountedName })}
            </p>
            <pre
              ref={mountHost}
              className="overflow-x-auto rounded border border-gray-200 p-2 font-mono leading-tight dark:border-gray-700"
              data-testid="ascii-mount-host"
              role="img"
              aria-label={translate("asciiPage.mount.aria")}
            />
          </section>

          <section className="min-w-0 dcf-grid-margin" data-testid="ascii-library-section">
            <DecafCardTitle
              ariaLevel="2"
              content="asciiPage.sections.library_title"
              translatable
            />
            <p className="mb-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.sections.library_note")}
            </p>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="font-semibold">
                {translate("asciiPage.library.version")}
              </dt>
              <dd data-testid="ascii-library-version">{summary.version}</dd>
              <dt className="font-semibold">
                {translate("asciiPage.library.pieces")}
              </dt>
              <dd data-testid="ascii-library-pieces">{summary.pieces}</dd>
              <dt className="font-semibold">
                {translate("asciiPage.library.canvas_pieces")}
              </dt>
              <dd data-testid="ascii-library-canvas-pieces">
                {summary.canvasPieces}
              </dd>
              <dt className="font-semibold">
                {translate("asciiPage.library.fonts")}
              </dt>
              <dd data-testid="ascii-library-fonts">{summary.fonts}</dd>
              <dt className="font-semibold">
                {translate("asciiPage.library.shadows")}
              </dt>
              <dd data-testid="ascii-library-shadows">{summary.shadows}</dd>
              <dt className="font-semibold">
                {translate("asciiPage.library.known_piece")}
              </dt>
              <dd data-testid="ascii-library-known-piece">
                {String(summary.knownPiece)}
              </dd>
              <dt className="font-semibold">
                {translate("asciiPage.library.banner_name")}
              </dt>
              <dd data-testid="ascii-library-banner-name">
                {summary.bannerName}
              </dd>
            </dl>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.library.translatable_note")}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {translate("asciiPage.library.editable_note")}
            </p>
          </section>
        </div>
    </>
  );
}
