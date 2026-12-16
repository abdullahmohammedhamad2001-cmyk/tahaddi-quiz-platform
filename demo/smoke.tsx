// Renders every demo page once on the server side to catch crashes.
import { renderToString } from "react-dom/server";
import { App, routes } from "./app";
import { navigate } from "./router";
import "./phases";

// pages with query strings that change what renders
const extra = [
  "/dashboard/competitions/view?id=c-draft",
  "/dashboard/competitions/view?id=c-done",
  "/host/c-draft",
  "/host/c-done",
  "/display/c-draft",
  "/display/c-done",
  "/host/nope",
  "/dashboard/competitions/report?id=c-done",
  "/dashboard/competitions/report?id=c-draft",
  "/dashboard/leaderboard?sort=rate",
  "/dashboard/sections/history?id=s23",
 "/dashboard/questions?type=general&category=poets", "/dashboard/questions?page=3", "/dashboard/questions?q=نيوتن", "/dashboard/questions/edit?id=q1"];

let failed = 0;
for (const path of [...routes.map((r) => r.path).filter((p) => !p.includes(":")), ...extra]) {
  const r = { path };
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
