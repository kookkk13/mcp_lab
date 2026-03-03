"use client";

import { useEffect } from "react";

const normalizedBasePath = (() => {
  const configured = process.env.NEXT_PUBLIC_BASE_PATH;
  if (!configured || configured === "/") return "/nsx";
  return configured.replace(/\/+$/, "");
})();

function needsPrefix(url: string): boolean {
  return url.startsWith("/api/") && !url.startsWith(`${normalizedBasePath}/api/`);
}

export default function BasePathFetchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const originalFetch = window.fetch.bind(window);

    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      if (typeof input === "string") {
        if (needsPrefix(input)) return originalFetch(`${normalizedBasePath}${input}`, init);
        return originalFetch(input, init);
      }

      if (input instanceof URL) {
        const asString = input.toString();
        if (needsPrefix(input.pathname)) {
          const rewritten = new URL(asString, window.location.origin);
          rewritten.pathname = `${normalizedBasePath}${input.pathname}`;
          return originalFetch(rewritten, init);
        }
        return originalFetch(input, init);
      }

      const requestUrl = input.url;
      const requestPath = requestUrl.startsWith("http")
        ? new URL(requestUrl).pathname
        : requestUrl;

      if (needsPrefix(requestPath)) {
        const rewrittenUrl = requestUrl.startsWith("http")
          ? (() => {
              const url = new URL(requestUrl);
              url.pathname = `${normalizedBasePath}${url.pathname}`;
              return url.toString();
            })()
          : `${normalizedBasePath}${requestUrl}`;

        const request = new Request(rewrittenUrl, input);
        return originalFetch(request, init);
      }

      return originalFetch(input, init);
    }) as typeof window.fetch;

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return children;
}
