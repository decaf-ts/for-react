import React from "react";
import { render } from "@testing-library/react";
import {
  RgxServices,
  RgxServicesProvider,
  useRgxMediaService,
  useRgxMenuService,
  useRgxRouterService,
  useRgxServices,
  useRgxTranslateService,
} from "../../../src/lib/services/RgxContext";
import {
  defaultMediaService,
  RgxMediaService,
} from "../../../src/lib/services/RgxMediaService";
import {
  defaultMenuService,
  RgxMenuService,
} from "../../../src/lib/services/RgxMenuService";
import {
  defaultRouterService,
  RgxRouterService,
} from "../../../src/lib/services/RgxRouterService";
import {
  defaultTranslateService,
  RgxTranslateService,
} from "../../../src/lib/services/RgxTranslateService";

interface Captured {
  services: RgxServices;
  media: RgxMediaService;
  menu: RgxMenuService;
  translate: RgxTranslateService;
  router: RgxRouterService;
}

let captured: Captured | undefined;

function Probe(): null {
  const services = useRgxServices();
  const media = useRgxMediaService();
  const menu = useRgxMenuService();
  const translate = useRgxTranslateService();
  const router = useRgxRouterService();
  captured = { services, media, menu, translate, router };
  return null;
}

describe("RgxServicesProvider", () => {
  beforeEach(() => {
    captured = undefined;
  });

  it("provides media and menu overrides and falls back to the default singletons", () => {
    const media = new RgxMediaService();
    const menu = new RgxMenuService();
    const translate = new RgxTranslateService("pt", "pt");
    const router = new RgxRouterService();

    render(
      <RgxServicesProvider
        mediaService={media}
        menuService={menu}
        translateService={translate}
        routerService={router}
      >
        <Probe />
      </RgxServicesProvider>
    );

    expect(captured?.media).toBe(media);
    expect(captured?.menu).toBe(menu);
    expect(captured?.translate).toBe(translate);
    expect(captured?.router).toBe(router);
    expect(captured?.services.media).toBe(media);
    expect(captured?.services.menu).toBe(menu);

    captured = undefined;
    render(
      <RgxServicesProvider>
        <Probe />
      </RgxServicesProvider>
    );

    expect(captured?.media).toBe(defaultMediaService);
    expect(captured?.menu).toBe(defaultMenuService);
    expect(captured?.translate).toBe(defaultTranslateService);
    expect(captured?.router).toBe(defaultRouterService);

    media.dispose();
  });
});
