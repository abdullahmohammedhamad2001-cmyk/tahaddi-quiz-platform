// A plain inline script (old JavaScript on purpose, it is not compiled) that
// shows a short Arabic notice when the browser is too old for the platform,
// such as Internet Explorer, the old Edge (before 2020) or Chrome before 76.
// Newer browsers that are still old (Edge/Chrome 79+) are handled by the
// build itself: see "browserslist" in package.json and postcss.config.mjs.
export const OLD_BROWSER_NOTICE = `(function () {
  try {
    var w = window;
    var ok = typeof globalThis !== "undefined" && typeof Promise !== "undefined" && !!Promise.allSettled &&
      !!w.fetch && !!w.CSS && !!CSS.supports && CSS.supports("display", "grid") && !!w.IntersectionObserver;
    if (ok) return;
  } catch (e) {}
  function show() {
    if (document.getElementById("tahaddi-old-browser")) return;
    var box = document.createElement("div");
    box.id = "tahaddi-old-browser";
    box.setAttribute("dir", "rtl");
    box.setAttribute("role", "alert");
    box.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#f5b700;color:#0b1026;" +
      "font:700 16px/1.6 Tahoma,Arial,sans-serif;padding:12px 16px;text-align:center;box-shadow:0 2px 10px rgba(0,0,0,.4)";
    box.innerHTML = "متصفحك قديم ولا يشغّل منصة تحدي بشكل صحيح. حدّث المتصفح (Edge أو Chrome) لآخر إصدار ثم افتح الصفحة من جديد." +
      " <button type=\\"button\\" style=\\"margin-right:12px;border:0;border-radius:6px;padding:2px 10px;background:#0b1026;color:#fff;font:inherit;cursor:pointer\\">إخفاء</button>";
    box.getElementsByTagName("button")[0].onclick = function () { box.parentNode.removeChild(box); };
    document.body.appendChild(box);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
  else show();
})();`;
