import Script from "next/script";

/**
 * Google Analytics 4. Set the site variable GA_MEASUREMENT_ID (looks like
 * G-XXXXXXXXXX) to turn it on; empty = nothing is loaded.
 */
export function Analytics() {
  const id = process.env.GA_MEASUREMENT_ID?.trim();
  if (!id || !/^G-[A-Z0-9]+$/i.test(id)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`}
      </Script>
    </>
  );
}
