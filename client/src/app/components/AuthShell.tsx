"use client";

import { useEffect, useState } from "react";


type Props = {
  title: string;
  subtitle?: string;
  image?: string;
  page: string; // "login" or "signup": which picture to load
  children: React.ReactNode;
};

export default function AuthShell({ title, subtitle, image, page, children }: Props) {
  const [url, setUrl] = useState<string | null>(image ?? null);

  // Load the picture the client set in the admin (Site images)
  useEffect(() => {
    let cancelled = false;

    fetch("/api/site-images")
      .then((res) => res.json())
      .then((data) => {
                const value = data?.[page] ?? data?.login;
        const found = typeof value === "string" ? value : value?.url;
        if (!cancelled && typeof found === "string" && found) setUrl(found);
      })
      .catch(() => {
        // no picture: the page still works
      });

    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <main className="min-h-screen md:grid md:grid-cols-2">
      {/* Left: picture banner on phones, then the form */}
      <div className="flex flex-col">
        {url && (
          <div className="h-44 w-full overflow-hidden bg-gray-200 md:hidden">
            <img src={url} alt="" className="h-full w-full object-cover" />
          </div>
        )}

        <div className="flex flex-1 flex-col justify-center px-6 py-10 md:px-16">
          <div className="mx-auto w-full max-w-md">
            <h1 className="mt-0 text-3xl">{title}</h1>
            {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>

      {/* Right: picture panel on bigger screens */}
      <div className="hidden bg-gray-100 md:block">
        {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      </div>
    </main>
  );
}