import { createRoot } from "react-dom/client";
import { App, routes } from "./app";
import { startRouter } from "./router";
import "./phases";

startRouter(routes.map((r) => r.path));
createRoot(document.getElementById("root")!).render(<App />);
