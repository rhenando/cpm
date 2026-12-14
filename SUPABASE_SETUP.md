# Supabase publishing setup

1. Create a free Supabase project in the region closest to the Vercel deployment.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and run it once.
3. Run `supabase/cms.sql` in the SQL Editor.
4. Run `supabase/add-contact-submissions.sql` so public enquiries are stored and available under `/admin/enquiries`.
   Then run `supabase/website-admin.sql` to enable page drafts, revision history and the website media library. This migration preserves existing published pages.
5. Open **Authentication > Users** and create the single publishing user with a strong password.
6. Register that user as the administrator using the commented bootstrap query at the bottom of `supabase/cms.sql`.
7. Disable new-user sign-ups under **Authentication > Sign In / Providers > Email**.
8. Add the variables from `.env.example` to **Vercel > Project > Settings > Environment Variables** for Production and Preview. Treat the two `NEXT_PUBLIC_*` values as public Config values and `SUPABASE_ADMIN_EMAIL` as a Secret.
9. Redeploy, then visit `/admin`.

If the original schema was installed before scheduling support was added, run `supabase/add-scheduling.sql` once in the SQL Editor. Scheduled publication times are entered in Dubai time (UTC+4).

The public site can read only published, non-scheduled rows. Only the registered administrator can change CMS rows or storage objects. PDFs and images are intentionally public because they are published website assets. Never expose a service-role key or database password to the browser.

The website administration dashboard is at `/admin`; the existing PDF post publisher is at `/admin/posts`. Pages supports existing layouts, new standard pages, private drafts, authenticated previews, publication, revision restore, and restoring original content. Navigation controls the header menu. Team and Properties control directory/listing cards. Site settings controls shared branding, contact details, footer content and social links. Enquiries supports new/contacted/closed/spam status updates.

To edit a page, save a draft, preview the saved version, then publish. Drafts and revisions have administrator-only row-level security. Publication saves the previous published version and clears the draft in one database transaction. Page removal requires typing the page address; navigation links must be updated separately. New page addresses are fixed after creation. This is a custom CMS with fixed page templates, not a WordPress plugin/theme or multi-user role system.

The local `.env.local` public API credentials cannot apply SQL migrations. Apply the migration using the project SQL Editor or an authorized database connection before deploying. Validate with `npm run typecheck`, `npm run lint`, `npm run build` and `node --test scripts/test-website-admin.mjs scripts/test-blog-editor.mjs`.
