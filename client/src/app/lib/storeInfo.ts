import { CONTACT_PHONE } from "./settings";

// Store details shown on the Visit Us page.
// The phone number comes from settings.ts, the same one as the top strip.
export const STORE = {
  name: "McDoris Fashion & Fabrics",
  addressLines: ["7635 New Hampshire Ave", "Takoma Park, MD 20912"],
  phone: CONTACT_PHONE,
  hours: [
    { days: "Monday – Friday", time: "10:00 AM – 6:00 PM" },
    { days: "Saturday", time: "10:00 AM – 5:00 PM" },
    { days: "Sunday", time: "Closed" },
  ],
  timezoneNote: "All times are Eastern Time (Maryland, USA).",
};