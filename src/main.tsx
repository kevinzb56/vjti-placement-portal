import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import { loadData } from "./ink/data"
import "./ink/ink.css"

// The pages read the data as they are imported, so it has to arrive first.
loadData()
  .then(() => import("./ink/InkSite"))
  .then(({ default: InkSite }) => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <InkSite />
      </StrictMode>,
    )
  })
