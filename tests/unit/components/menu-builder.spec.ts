/**
 * @file Unit tests for the route-to-menu builder.
 * @description Covers C18 of the routes-page-shell spec: labels, absolute URLs,
 * exclusions, separator defaults, metadata copying, URL deduplication and
 * non-mutating asynchronous route filtering.
 */
import {
  builMenu,
  filterRoutes,
  type IDcfRouteOptions,
} from "../../../src/lib/components/menu/menu.builder.js";

describe("menu.builder", () => {
  it("labels items from menu label or route path and promotes children of routes without menu", async () => {
    const routes: IDcfRouteOptions[] = [
      { path: "dashboard", menu: { label: "Dashboard" } },
      { path: "reports", menu: {} },
      {
        path: "settings",
        children: [
          { path: "profile", menu: { label: "Profile" } },
          { path: "security", menu: {} },
        ],
      },
    ];

    const items = await builMenu(routes);

    expect(items).toEqual([
      { label: "Dashboard", url: "/dashboard" },
      { label: "reports", url: "/reports" },
      { label: "Profile", url: "/settings/profile" },
      { label: "security", url: "/settings/security" },
    ]);
  });

  it("joins absolute urls across ancestors and drops wildcard redirect and parameterized routes", async () => {
    const routes: IDcfRouteOptions[] = [
      {
        path: "admin",
        children: [
          {
            path: "users",
            menu: { label: "Users" },
            children: [
              { path: "list", menu: { label: "All" } },
              { path: ":id", menu: { label: "Detail" } },
            ],
          },
        ],
      },
      { path: "**", menu: { label: "Wildcard" } },
      { path: "legacy", redirectTo: "/dashboard", menu: { label: "Legacy" } },
      { path: "catalogue/:slug", menu: { label: "Slug" } },
      { path: "orders/:operation", menu: { label: "Operation" } },
    ];

    const items = await builMenu(routes);

    expect(items).toEqual([
      {
        label: "Users",
        separator: true,
        children: [{ label: "All", url: "/admin/users/list" }],
      },
    ]);
  });

  it("defaults menu routes with menu children to a separator and respects separator false", async () => {
    const routes: IDcfRouteOptions[] = [
      {
        path: "catalogue",
        menu: { label: "Catalogue", icon: "ti-box" },
        children: [{ path: "products", menu: { label: "Products" } }],
      },
      {
        path: "account",
        menu: { label: "Account", separator: false },
        children: [{ path: "billing", menu: { label: "Billing" } }],
      },
    ];

    const items = await builMenu(routes);

    expect(items).toEqual([
      {
        label: "Catalogue",
        icon: "ti-box",
        separator: true,
        children: [{ label: "Products", url: "/catalogue/products" }],
      },
      {
        label: "Account",
        children: [{ label: "Billing", url: "/account/billing" }],
      },
    ]);
  });

  it("copies menu icon color activeWhen and footer and dedupes urls first declared wins", async () => {
    const routes: IDcfRouteOptions[] = [
      {
        path: "shop",
        menu: {
          label: "Shop",
          icon: "ti-shopping-cart",
          color: "primary",
          activeWhen: ["shop", "store"],
          footer: true,
        },
      },
      { path: "shop", menu: { label: "Duplicate" } },
      { path: "help", menu: { label: "Help", separator: true } },
      { path: "about", menu: { label: "About", separator: true } },
    ];

    const items = await builMenu(routes);

    expect(items).toEqual([
      {
        label: "Shop",
        url: "/shop",
        icon: "ti-shopping-cart",
        color: "primary",
        activeWhen: ["shop", "store"],
        footer: true,
      },
      { label: "Help", separator: true },
      { label: "About", separator: true },
    ]);
  });

  it("filters denied route subtrees without mutating the input and awaits async filters", async () => {
    const routes: IDcfRouteOptions[] = [
      {
        path: "dashboard",
        menu: { label: "Dashboard" },
        children: [
          { path: "overview", menu: { label: "Overview" } },
          { path: "secret", menu: { label: "Secret" } },
        ],
      },
      {
        path: "admin",
        menu: { label: "Admin" },
        children: [{ path: "users", menu: { label: "Users" } }],
      },
    ];
    const snapshot = JSON.parse(JSON.stringify(routes));

    const visited: string[] = [];
    const filtered = await filterRoutes(routes, async (route) => {
      visited.push(route.path ?? "");
      await Promise.resolve();
      return route.path !== "admin" && route.path !== "secret";
    });

    expect(visited).toEqual(
      expect.arrayContaining(["dashboard", "overview", "secret", "admin"])
    );
    expect(visited).not.toContain("users");
    expect(filtered).toEqual([
      {
        path: "dashboard",
        menu: { label: "Dashboard" },
        children: [{ path: "overview", menu: { label: "Overview" } }],
      },
    ]);
    expect(routes).toEqual(snapshot);
    expect(filtered[0]).not.toBe(routes[0]);
    expect(filtered[0].children![0]).not.toBe(routes[0].children![0]);
  });
});
