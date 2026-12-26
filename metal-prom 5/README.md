# METAL PROM ERP

OOO METAL PROM TASHKENT • Uzbek, Russian and English • Asia/Tashkent

The application uses Next.js App Router, TypeScript, Tailwind, a shadcn-style Button with Radix Slot and CVA, Lucide, Recharts, React Hook Form, Zod and Decimal.js. The hosted deployment uses Supabase Auth, PostgreSQL, Storage and Realtime. The local edition runs the same business rules and core SQL against embedded PostgreSQL through PGlite. No prices, revenue, sample personnel or test accounts are installed.

## Run locally

Use Node.js 24 and npm. From the directory containing package.json run

```sh
npm ci
npm run local
```

Open [the local application](http://127.0.0.1:3000). Use **Ro‘yxatdan o‘tish** to register with an email and a password of at least 10 characters. Enter your name and confirm the company name. The first user of each company is its owner. No default password exists. The globe switches languages. The moon toggles dark mode.

For the optimized local build run

```sh
npm run build
npm run local -- --production
```

Keep the Supabase variables unset when building for local use. Local mode uses a single Node process, salted scrypt passwords, 12-hour HTTP-only cookie sessions, database-backed attachments and revision checks about every 1.6 seconds. Data lives in `.data/pg` under the project unless ERP_DATA specifies another directory. Stop the process before copying or restoring this folder. Use only one process per database. Keep this mode on the loopback interface. Local sign-up does not establish email ownership. Email confirmation, password recovery, TOTP and hosted integrations require the Supabase deployment. Browser preferences and pending invitation context may use web storage. Company records are stored in PostgreSQL.

## First production cycle

1. Go to **Xodimlar** and select **Xodim taklif qilish**. Enter the employee email and role. Copy the one-use link and share it privately. The recipient registers with the exact email in a separate browser profile. Invitations expire in seven days. Each account belongs to one company.
2. Open **Ruxsatlar**. Grant shared ledger access if the employee needs to see other people's transactions. Employees can post and read their own transactions by default. Pricing administration includes cost visibility. Grant both profit and ledger access to see complete profit reports. Only owners can manage company settings and grant permissions.
3. Review **Mahsulotlar**, **RAL ranglar** and **Qalinliklar**. Enter the real stock width and add a price in **Narxlar** for each product, RAL, thickness and unit. Enter unit cost, payment prices and a discount ceiling. Blank or zero selling prices are unavailable. Cash and bank are the retail price modes. Prices are in UZS. The RAL swatches are approximate.
4. Add a roll under **Metall rulonlar** with measured length, weight and width, total acquisition cost, supplier and warehouse location. Post any supplier payment once under the appropriate inventory purchase category. Stock entry and payment are separate events.
5. Use **Kalkulyator** with the same combination. Quantity is a piece count. Weight is total kilograms, including for tonne pricing. Add each line to the basket before creating a multi-line order. Enter delivery and percentage discount per line. A single line can be ordered directly. Save a quotation or open its PDF preview. Select Save as PDF in the browser print dialog.
6. Under **Buyurtmalar**, confirm the order to reserve matching roll length. **Stanoklar** lets an operator select a machine and an order line, start and pause the job, then finish a batch against a reserved roll. Enter good output and additional waste in meters. Repeat for each partial batch and roll. Stop an incorrectly started job without deducting stock. Complete or stop active jobs before cancellation. Cancellation releases unused reservations. Recorded production remains consumed. Cancelling a paid order assumes the recorded refund has actually been made from the selected account.
7. Mark a completed order delivered. Record each advance or later receipt using the order payment action. It writes one linked ledger entry. Do not also enter a manual sale. The order balance appears automatically in **Qarzdorlik**. Use manual debt entries only for independent balances.
8. Use **Davomat** and **Maoshlar** for time and pay. Earned pay combines current monthly base, days attended times daily pay, operator output times meter rate and bonuses. Set unused components to zero. Advances and salary payments post expenses once. Changing an employee's base rates affects computed estimates for prior months. Posted payments remain immutable.
9. Choose any report period, enable comparison and set a second range. Monetary tables can be searched, exported to CSV or XLSX and printed. The dashboard lists current inventory, balances and exchange rate separately from period activity. The service worker caches public artwork only. Installation requires a compatible browser, and the ERP needs a network connection to its server.

## Accounting rules and boundaries

- UZS is the reporting currency. For a USD cash flow supply the applicable UZS per USD rate. Base amounts are rounded to two decimals. Internal transfers use two entries and are excluded from income, expenses and profit. Balances sum historical postings. There is no automatic FX revaluation.
- Order revenue and frozen standard cost are recognized at delivery. Manual sales recognize revenue on the transaction date and require cost in UZS. Customer advances, collections, investments, borrowings, principal repayments and transfers do not create operating profit. Coil and raw material purchases do not also enter operating expenses. Separate interest from loan principal. Enter applicable taxes explicitly. Other inflows are cash-only.
- Gross profit equals recognized revenue less standard cost. Net profit deducts posted operating costs and taxes. The calculator's product margin excludes the delivery charge. Reports include billed delivery in order revenue. Rounding is half-up at subtotal, discount and cost line level. Physical valuation uses remaining coil length times actual acquisition cost per meter plus accessory stock cost.
- Financial corrections on standalone postings are compensating entries dated today. The original remains visible. Linked payments are protected from standalone reversal. Order cancellation supports an explicit full refund. Corrections of erroneous linked payroll or debt settlements beyond these actions need a controlled accounting adjustment.
- This is a management subledger. It does not implement a statutory general ledger, tax filing, depreciation, wage withholding, closing entries, manufacturing variance journals or a full bill of materials. Every order line currently reserves coil length. Accessory counts are tracked independently. Review standard costs, delivery recognition, currency treatment and taxes with the company's accountant before entering live books. See the underlying [inventory](https://www.ifrs.org/issued-standards/list-of-standards/ias-2-inventories/) and [revenue](https://www.ifrs.org/issued-standards/list-of-standards/ifrs-15-revenue-from-contracts-with-customers/) guidance.

## Imports

The import dialog offers a template and an expandable list of valid workspace IDs. Use UTF-8 CSV with headers or the first sheet of an XLSX workbook. Use plain values, dates as YYYY-MM-DD, times as HH:mm:ss and decimal points. Maximum 1,000 rows and 3 MB per batch. A rejected row rolls back the entire import.

- The ledger header is `date,time,flow,category,account,amount,rate,cost,note,partner`. Use income or expense, a category code from the dialog and an account ID such as cashUZS. Use positive amounts. Supply UZS cost for retail, cashSale and bankSale. USD imports should specify the historical exchange rate. Records with matching date, time, account, category, direction, amount, note and partner are rejected as duplicates. If two legitimate transactions coincide, distinguish them with a reference in the note.
- The price header is `product,color,thickness,unit,cost,cash,bank,wholesale,maxDiscount`. The first three values are IDs. Units are m, m², pcs, kg and t. The price table exports this format. Duplicate combinations within a batch are rejected. Existing combinations are updated with a history record. Verify the preview row count before saving.
- Attachments accept PNG, JPEG, WebP and PDF receipts up to 2 MiB. Use image formats for profile and product photos.

## Hosted Supabase setup

1. Create a dedicated Supabase project. Apply all SQL files from **supabase/migrations** in numeric order to a new database using the SQL editor with a privileged migration role. Run all three in one transaction on initial setup. Alternatively use a linked Supabase CLI project and `supabase db push`. Keep the existing Supabase auth and storage schemas. Check that the erp bucket is private and companies belongs to supabase_realtime.
2. Enable email and password authentication and require email confirmation. Set the site URL and allowed redirects for the HTTPS application origin, including the invitation URL query. Configure outbound SMTP, email templates and rate limits. Enable TOTP for optional second-factor enrollment in Profile. Test verification and password reset with separate mailboxes. See [password authentication](https://supabase.com/docs/guides/auth/passwords) and [MFA](https://supabase.com/docs/guides/auth/auth-mfa).
3. Copy .env.example to .env.local for development or use the host's secret manager. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY before building. Set SUPABASE_SERVICE_ROLE_KEY on the server only. Keep ERP_LOCAL unset or 0. Never prefix the service credential, Telegram token or cron secret with NEXT_PUBLIC. Rotate any leaked credentials.
4. The browser signs in via Supabase Auth. Each API operation checks the authenticated user, company and permission server-side. Direct access to business entries is denied. Realtime listens to the company's revision, then refreshes the permitted view. A 15-second poll covers missed events. Receipts are served using short-lived signed URLs after authorization. See [row security](https://supabase.com/docs/guides/database/postgres/row-level-security) and [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes).
5. For deployment use a Next.js Node host with Node 24, install via `npm ci`, build via `npm run build` and start behind HTTPS with `npx next start -H 0.0.0.0` inside the container or use the platform's Next.js runtime. Do not expose local mode. Vercel can import this folder as the project root. Configure environment variables before building. Serve a single public origin, restrict request sizes and apply gateway rate limits. Use separate credentials and storage for staging. Test the full acceptance checklist before switching company operations over.

## Notifications

Set TELEGRAM_BOT_TOKEN and a long random CRON_SECRET in the hosted environment. Owners must verify and authorize each recipient before adding numeric chat IDs under Settings. The bot must be able to message those chats. Schedule an authenticated GET to /api/cron every five minutes with the Authorization header set to Bearer followed by a space and the secret. Configure the scheduler to redact credentials. Summaries use the chosen Tashkent time and include postings through execution. Event alerts look back one hour. Low inventory and overdue reminders repeat once per day while the condition persists. The deliveries table tracks claims per chat. Review failures and reconcile missing alerts after interruptions. See the [Telegram Bot API](https://core.telegram.org/bots/api#sendmessage). No messages are sent during automated tests.

## Backups and recovery

Enable provider backups and, where available, point-in-time recovery. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) do not contain the storage object bytes. The separate export script covers application tables and private bucket files.

- Install matching PostgreSQL client tools and configure PGSERVICE with a protected connection profile. Set BACKUP_DIR to an encrypted off-host volume. Inject the project URL and service credential into the scheduled job. Schedule `cd /srv/metal-prom && sh scripts/backup.sh` daily using cron or the platform scheduler. Run in a quiet window, monitor the complete marker and test restores regularly. Protect the backups like production data.
- For disaster recovery restore the provider database including Auth into an isolated environment. Confirm user IDs match memberships. Inspect the backup using `pg_restore --list`. For an application-only recovery use a fresh Supabase target containing the matching Auth identities, run the migrations and restore the application table data with `pg_restore --data-only --no-owner --no-privileges --exit-on-error --single-transaction --dbname=TARGET database.dump`. Avoid restoring on top of live records. Restore missing bucket files to an empty bucket with `node scripts/files.mjs restore /path/to/backup` using target credentials. Verify row counts, attachments, permissions, balances and orders before cutover. The application-only export does not back up Auth credentials.
- The export utility and Telegram scheduler are supplied for configuration. No hosted backup, restore or notification job has been executed.

## Verification and operating limits

Run `npm run check`, `npm test` and `npm run build`. The tests cover all five measurement units, decimal rounding, statement classification, Postgres isolation, atomic imports, concurrent writes, permissions, prices, order reservation, partial production, cancellations, payroll, reversals and login persistence. SQL policy tests use PGlite with minimal Supabase role and schema contracts.

To repeat the browser workflow, install Chrome and run the following in separate shells in this directory. Use a disposable database. The browser test creates accounts and transactions.

```sh
ERP_DATA=./.data/browser PORT=3160 npm run local -- --production
```

```sh
mkdir -p .data/screens
TEST_SCREEN_DIR=.data/screens npm run test:browser
```

The Chrome test uses separate owner and employee profiles and a phone viewport. Check hosted verification emails, subscription delivery, TOTP, signed URLs, recipient authorization and recovery in staging as well. The online Supabase project, mail delivery, external bot and backup recovery require their own live validation.

Company records use typed JSONB entries with tenant-scoped primary keys, audit changes, indexes and an atomic revision-checked commit. The API currently reads a company snapshot and sends a permission-filtered snapshot after changes. This design needs pagination, incremental queries and load tests before large multi-year datasets or high write concurrency. Validate host response-size limits with representative real volumes. Owner actions, active role changes and financial reversals are audited. Database administrators retain infrastructure-level powers. Review the security model independently before live deployment.
