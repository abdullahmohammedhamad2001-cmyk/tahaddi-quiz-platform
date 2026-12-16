// Renders every demo page once on the server side to catch crashes.
import { renderToString } from "react-dom/server";
import { App, routes } from "./app";
import { navigate } from "./router";
import "./phases";

let failed = 0;
for (const r of routes) {
  navigate(r.path);
  try {
    const html = renderToString(<App />);
    console.log("ok  ", r.path, html.length);
  } catch (e) {
    failed++;
    console.log("FAIL", r.path, (e as Error).stack?.split("\n").slice(0, 4).join("\n"));
  }
}
if (failed) process.exit(1);
