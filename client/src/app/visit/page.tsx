import { STORE } from "../lib/storeInfo";

export const metadata = { title: "Visit Us" };

export default function VisitPage() {
  const address = STORE.addressLines.join(", ");
  const digits = STORE.phone.replace(/\D/g, "");
  const tel = digits.length === 10 ? `+1${digits}` : `+${digits}`;
  const query = encodeURIComponent(`${STORE.name}, ${address}`);

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${query}`;
  const embedUrl = `https://www.google.com/maps?q=${query}&output=embed`;

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-4xl">Visit Us</h1>
      <p className="mt-4 max-w-2xl leading-7 text-gray-700">
        Visit us for beautiful fabrics, stylish accessories, and everything
        fashion. We look forward to seeing you!
      </p>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {/* Address */}
        <section className="rounded-lg border border-line p-6">
          <p className="font-heading text-2xl text-black">Address</p>
          <address className="mt-4 not-italic leading-7 text-gray-700">
            {STORE.name}
            {STORE.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>

          <p className="mt-4 text-gray-700">
            Phone:{" "}
            <a href={`tel:${tel}`} className="text-brand hover:underline">
              {STORE.phone}
            </a>
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Get directions
            </a>
            <a
              href={`tel:${tel}`}
              className="rounded-lg border border-brand px-5 py-3 text-sm font-semibold text-brand hover:bg-gray-50"
            >
              Call us
            </a>
          </div>
        </section>

        {/* Opening hours */}
        <section className="rounded-lg border border-line p-6">
          <p className="font-heading text-2xl text-black">Opening hours</p>
          <ul className="mt-4">
            {STORE.hours.map((row) => (
              <li
                key={row.days}
                className="flex items-center justify-between border-b border-line py-3 last:border-b-0"
              >
                <span className="text-gray-700">{row.days}</span>
                <span
                  className={
                    row.time === "Closed"
                      ? "font-semibold text-red-600"
                      : "font-semibold text-black"
                  }
                >
                  {row.time}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted">{STORE.timezoneNote}</p>
        </section>
      </div>

      {/* Map */}
      <div className="mt-8 overflow-hidden rounded-lg border border-line">
        <iframe
          title={`Map showing ${STORE.name}`}
          src={embedUrl}
          width="100%"
          height="380"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block border-0"
        />
      </div>
    </main>
  );
}