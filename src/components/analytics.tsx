/**
 * Google tag (Google Analytics). Set the site variable GA_MEASUREMENT_ID to the
 * id Google gives: a Google tag id like GTM-XXXXXXX or a measurement id like
 * G-XXXXXXXXXX. Empty = nothing is loaded. Rendered inside <head>, once per page,
 * exactly as Google's "Install manually" snippet.
 */
export function Analytics() {
  const id = process.env.GA_MEASUREMENT_ID?.trim().toUpperCase();
  if (!id || !/^(G|GTM)-[A-Z0-9]+$/.test(id)) return null;
  const src = id.startsWith("GTM-")
    ? `https://www.googletagmanager.com/gtm.js?id=${id}`
    : `https://www.googletagmanager.com/gtag/js?id=${id}`;
  const init = id.startsWith("GTM-")
    ? "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());"
    : `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`;
  return (
    <>
      <script async src={src} />
      <script dangerouslySetInnerHTML={{ __html: init }} />
    </>
  );
}
