/**
 * Security regression probe — FA-1 (SAA-1803 F1, remediation bar for SAA-1722).
 *
 * Ports `for-angular/src/lib/security-probes/fa1-empty-state-xss.probe.spec.ts`
 * to the React main-lib surface. The React port dropped the SAA-1630 escape,
 * so a reflected XSS reached the empty-state subtitle through raw
 * `dangerouslySetInnerHTML`.
 *
 * These probes assert the POST-FIX behaviour required by SAA-1811:
 *   - `DecafList` subtitle interpolation  (`DecafList.tsx` search branch)
 *   - `DecafTable` subtitle interpolation (`DecafTable.tsx` search branch)
 *   - `DecafEmptyState` subtitle interpolation (`DecafEmptyState.tsx` search path)
 *
 * The assertion is behavioural: no executable node/attribute may exist in the
 * rendered empty state, and the user value must appear as inert text.
 */
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { DecafEmptyState } from "../../src/lib/components/empty-state/DecafEmptyState";
import { DecafList } from "../../src/lib/components/list/DecafList";
import { DecafTable } from "../../src/lib/components/table/DecafTable";
import { I18nLoader } from "../../src/lib/i18n/Loader";

const PAYLOAD = `<img src=x onerror=alert(document.domain)>`;
const SVG_PAYLOAD = `<svg onload=alert(document.domain)></svg>`;
const BREAKOUT_PAYLOAD = `"><img src=x onerror=alert(document.domain)>`;

type WindowWithFlag = Window & { __fa1Executed?: boolean };

function expectInertEmptyState(
  container: HTMLElement,
  payload: string,
  selector = "p[role='heading']"
): void {
  expect(container.querySelector("script")).toBeNull();
  expect(container.querySelector("[onerror]")).toBeNull();
  expect(container.querySelector("[onload]")).toBeNull();

  const subtitle = container.querySelector(selector);
  expect(subtitle).toBeTruthy();
  const sink = subtitle as HTMLElement;
  expect(sink.querySelector("img")).toBeNull();
  expect(sink.querySelector("script")).toBeNull();
  expect(sink.querySelector("svg")).toBeNull();
  expect(sink.querySelector("[onerror]")).toBeNull();
  expect(sink.querySelector("[onload]")).toBeNull();

  for (const element of Array.from(sink.querySelectorAll("*"))) {
    for (const attribute of Array.from(element.attributes)) {
      expect(attribute.name.toLowerCase().startsWith("on")).toBe(false);
    }
  }

  // Escaped value is displayed verbatim as text, never promoted to markup.
  expect(sink.textContent).toContain(payload);
  expect((window as WindowWithFlag).__fa1Executed).toBeFalsy();
}

async function typeSearch(value: string): Promise<void> {
  fireEvent.change(screen.getByPlaceholderText("Search"), {
    target: { value },
  });
  await act(async () => {
    jest.advanceTimersByTime(600);
    await Promise.resolve();
  });
}

describe("[SAA-1803 F1] FA-1 empty-state search subtitle XSS regression (for-react)", () => {
  beforeEach(() => {
    (window as WindowWithFlag).__fa1Executed = false;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("DecafList renders the search value in the empty-state subtitle as inert text", async () => {
    jest.useFakeTimers();
    const { container } = render(
      <DecafList customSource data={[]} searchbarPlaceholder="Search" />
    );

    await typeSearch(PAYLOAD);

    expectInertEmptyState(container, PAYLOAD, ".dcf-list-empty-subtitle");
  });

  it("DecafTable renders the search value in the empty-state subtitle as inert text", async () => {
    jest.useFakeTimers();
    const { container } = render(
      <DecafTable customSource data={[]} searchbarPlaceholder="Search" />
    );

    await typeSearch(PAYLOAD);

    expectInertEmptyState(container, PAYLOAD);
  });

  it("DecafEmptyState escapes the search value before the subtitle interpolation", () => {
    const original = I18nLoader.cache;
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "fa1.subtitle": 'No results for <span class="font-bold">{0}</span>',
      },
    };
    try {
      const { container } = render(
        <DecafEmptyState
          subtitle="fa1.subtitle"
          searchValue={PAYLOAD}
        />
      );

      expectInertEmptyState(container, PAYLOAD);
      // The trusted template markup (the bold span) still renders.
      expect(container.querySelector(".font-bold")).toBeTruthy();
    } finally {
      I18nLoader.cache = original;
    }
  });

  it.each([
    ["attribute breakout", BREAKOUT_PAYLOAD],
    ["svg onload", SVG_PAYLOAD],
    [
      "script tag",
      `<script>window.__fa1Executed=true</script>`,
    ],
    [
      "svg use data url",
      `<svg><use href="data:image/svg+xml;base64,PHN2Zz48c2NyaXB0PmFsZXJ0KDEpPC9zY3JpcHQ+PC9zdmc+#x"/></svg>`,
    ],
  ])(
    "DecafEmptyState keeps %s payload inert",
    (_name: string, payload: string) => {
      const { container } = render(
        <DecafEmptyState
          subtitle="component.list.search.subtitle"
          searchValue={payload}
        />
      );

      expectInertEmptyState(container, payload);
    }
  );
});
