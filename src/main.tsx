import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import InkSite from "./ink/InkSite"
import "./ink/ink.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <InkSite />
  </StrictMode>,
)
