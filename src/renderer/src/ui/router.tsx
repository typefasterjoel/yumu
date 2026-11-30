import { history } from "@renderer/ui/history"
import { createRouter } from "@tanstack/react-router"
import { routeTree } from "./routeTree.gen"

export const router = createRouter({ routeTree, history })

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
