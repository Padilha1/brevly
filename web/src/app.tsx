import { createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from "@tanstack/react-router";

import { HomePage } from "./pages/home-page";
import { NotFoundPage } from "./pages/not-found-page";
import { RedirectPage } from "./pages/redirect-page";

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: NotFoundPage
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage
});

const redirectRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/$shortCode",
  component: RedirectPage
});

const routeTree = rootRoute.addChildren([indexRoute, redirectRoute]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export function App() {
  return <RouterProvider router={router} />;
}
