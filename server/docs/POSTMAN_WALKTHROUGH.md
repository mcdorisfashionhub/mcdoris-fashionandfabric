# Postman guided tour: see how the whole shop works

This is a hands-on tour. Do `docs/LOCAL_SETUP.md` first (database, `.env.local`, owner account, `npm run dev`). Then follow the steps below. Each step says what to click and what you should see.

**In `.env.local` for the tour:** `PAYMENT_PROVIDER=mock`, `EMAIL_PROVIDER=console`, `MESSAGING_PROVIDER=console`, `TRANSLATION_PROVIDER=mock`, and a `CRON_SECRET` of 16+ characters. Use a throw-away database, not a real one.

---

## Part 0. Set up Postman (5 minutes, once)

1. Postman > **Import** > pick `docs/postman/McDoris-backend.postman_collection.json`.
2. Click the collection name > **Variables** tab. In the **Current value** column fill in:
   - `ownerEmail` and `ownerPassword`: the ones you used with `npm run seed:owner`
   - `cronSecret`: the same value as `CRON_SECRET` in `.env.local`
   Leave every other variable empty: the requests fill them in by themselves (product id, order number, tokens...). Press **Save**.
3. Open the **Console** (bottom-left of Postman, or View > Show Postman Console). Keep it open: it shows every request and response exactly as the frontend would see them.
4. Keep the **terminal running `npm run dev` visible**. Every email, text message and confirmation link the shop sends is printed there.

## Part 1. The fast way: run everything and watch it go green

1. Hover the collection > **...** > **Run collection**.
2. Keep all folders ticked and the order as is. Set **Delay** to 50 ms. Press **Run**.
3. Every request shows green (passed) or red (failed) checks. All green means the shop works end to end on your machine. About 160 requests, 2 minutes.
4. Red? Click it. The message says what it expected and what it got. The table at the end of `LOCAL_SETUP.md` covers the usual causes.

The run leaves test data behind (a "Test Ankara" product, orders, a booking, a blog post). That is why you use a throw-away database. You can run it again: names change each time.

## Part 2. The slow way: one request at a time (this is how you learn it)

Open a folder and send the requests **in order**, top to bottom. Click **Send**, then look at three things: the **status** (200/201 = good, 4xx = refused on purpose), the **Body** (the JSON the frontend will receive), and the **Test Results** tab (the checks).

Always start with folder **1. Setup**: *Health check*, then *Get CSRF token*. The CSRF token is the safety pass that every write request needs; the collection attaches it for you.

### Tour A: a customer buys something (folders 2 and 3)
1. **2. Admin sign-in**: *Admin login* > *Create category* > *Create product* > *Create coupon* > *Switch loyalty points on*. You have just set up a shop as the owner.
2. **3. Guest purchase**, in order. Watch these:
   - *Public: list products*: the product list the frontend shows. Prices are in **cents** (`4550` = $45.50).
   - *Add to cart*, *Change quantity*, *Apply coupon*: the cart lives in a cookie. The browser never sends a price.
   - *Shipping options* then *Quote totals*: subtotal, discount, shipping, tax, total, all worked out by the server.
   - *Place order (guest)*: you get an order number and a payment link. The terminal prints nothing yet because it is unpaid.
   - *Order status BEFORE payment*: `pending_payment`.
   - *Pretend to pay*: stands in for Clover. Now look at the **terminal**: the order confirmation email is printed.
   - *Order status AFTER payment*: `paid`. *Cart is empty after payment*.
3. Try breaking it: edit *Quote totals* and add `"totalCents": 1` to the body. It is refused. The server never trusts the browser's numbers.

### Tour B: an account, points and a wishlist (folders 4 and 5)
Send folder **4** in order: register, merge the guest cart, address book, wishlist, a signed-in order, then *Loyalty balance* shows points earned. Folder **5** spends 500 of them on an order and shows the points being taken at once and refused when too many are requested.

### Tour C: booking an appointment (folder 6)
*List services* > *Free times* > *Book it* (copy nothing, the collection picks a free slot) > *Book the SAME time again*: refused (no double booking). The time then disappears from the free list, and *Cancel booking* frees it again. The booking emails appear in the terminal.

### Tour D: the content side (folders 7 and 9)
FAQs and the hiring banner (switch it on and off), the About page, the contact form, and reviews (written, held for approval, approved by the admin, then visible and the star average updated). Folder **9** is the blog and the newsletter. For the real two-step newsletter sign-up:
1. Send *Subscribe to the newsletter*. In the **terminal** find the email and copy the long `token=...` value from the link.
2. In the collection **Variables** tab set `newsletterToken` to that value, then send *Confirm (OPTIONAL...)*. You receive the welcome code (e.g. `WELCOME-K7M2P9`).
3. Send *Admin: write a newsletter*, *send me a test copy*, then *send to all subscribers* and *Run the newsletter job now*: the newsletter email is printed in the terminal for your confirmed subscriber.

### Tour E: running the shop as an admin (folders 8, 10, 11, 12)
- **8**: pack, ship (with a tracking number: the customer is emailed) and partly refund an order.
- **10**: the dashboard (work waiting, low stock, sales), sales by day or month, best sellers, the accountant's orders spreadsheet and the audit log of who did what. In Postman use **Send and Download** on the CSV requests to save the file.
- **11**: product import from a spreadsheet. Download the template, run the dry run (nothing is saved), then the real import. The "file with mistakes" request shows the exact row and column of every problem.
- **12**: Spanish suggestions. With `mock` the draft is the English text with `[ES]` in front. With a real DeepL key it is real Spanish.

### Tour F: two-step sign-in (folder 13)
Self-contained. It makes its own staff member, switches on two-step sign-in, signs in with a 6-digit code it works out itself, shows that the same code cannot be used twice, uses a recovery code, and ends signed in as the owner again. Read the request names as a story.

### Tour G: the safety checks (folder 15 and the checks in other folders)
Everything in **15. Security checks** should be **refused** (a green check means "it was refused as it should be"): writing without the CSRF pass, setting your own price, a made-up order total, registering as the owner, using customer or admin pages while signed out.

## Part 3. Use it to build the frontend

- The **Console** shows the exact JSON the frontend sends and receives for each request: copy from there.
- `docs/API_REFERENCE.md`: every field, type, limit and "required" for each request. `docs/API_CONTRACT.md`: every response and the business rules.
- Money is always whole cents. Text that can be in two languages is `{ "en": "...", "es": "..." }`. Add `?lang=es` to public requests to get Spanish.
- Errors always look like `{ "error": { "code", "message", "fields" } }`: show `fields` next to the matching form inputs.

## Part 4. Handy tricks

| I want to... | Do this |
|---|---|
| Start again from nothing | Drop the test database (or point `MONGODB_URI` to a new one), run `npm run seed:owner` again, restart `npm run dev`. |
| Stay signed in as someone else | Postman keeps cookies per site. Open **Cookies** (under Send) and delete them to sign out everything. |
| See an unfinished order | Send *Place order* but skip *Pretend to pay*. The order stays unpaid and is released after 30 minutes (or run *Release unpaid orders* in folder 14). |
| Run only one folder | Run collection > untick the other folders. Remember folders depend on earlier ones: 3 needs 2, 7 needs 2 and 4, 9 to 13 need 2. |
| Test with a second customer | Change the `customerEmail` variable, or just run folder 4 again (it makes a new customer each run). |
| "CSRF_FAILED" | Send *Get CSRF token* again (folder 1). |
| "UNAUTHENTICATED" on an admin request | Send *Admin login* again (sessions last 8 hours). |
| A 429 error | You hit a rate limit. Wait 15 minutes or use a fresh database. |

## What is not testable yet
Real card payments (Clover details are still needed), live USPS shipping prices, and real emails, texts and WhatsApp (these print in the terminal until the provider keys are added). Everything else on this tour is real behaviour against a real MongoDB.
