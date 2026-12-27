# Search and enquiry measurement

## Current implementation

Analytics is disabled unless `NEXT_PUBLIC_GA_MEASUREMENT_ID` contains a real GA4 web-stream ID (`G-…`). The local environment contains `G-NNEYVF4HMV`. The user's GA4 screenshot supplied on 27 December 2026 confirms that measurement ID for stream `cpm_web`, stream ID `16538198431`, and stream URL `https://cordovaproperty.com`. This confirms the identifier, not live collection or account access. Google-account and hosting credentials are not available to this session.

The production browser check on 26 December 2026 found no GA script, no `gtag`, and no event queue on the contact page. Its deployed JavaScript retained an unresolved `NEXT_PUBLIC_GA_MEASUREMENT_ID` reference. A local production build with the configured ID loaded the expected tag and queued a page view on 27 December. This establishes a current deployment configuration gap; it does not establish when historical tracking stopped.

`next.config.ts` now refuses Vercel Production builds with a missing or malformed GA4 ID. Preview and local builds may still omit it. This guard and the other prepared changes have not been deployed.

When configured, the public site loads the Google tag after hydration, queues an explicit page view for each pathname change, and sends `generate_lead` only when `/api/contact` confirms a database insert with `recorded: true`. Failed requests and honeypot responses do not generate that event. Repeated submit clicks while a request is pending are blocked. Ad-blocker or analytics failures do not change enquiry success.

Explicit event payloads omit contact fields, query strings and fragments. Referrers are reduced to origins on entry. Admin/auth/API routes do not load the component's tag or send its explicit events. This minimal implementation does not preserve UTM campaign parameters or measure telephone/email clicks; those would need a separately validated attribution design.

## Activation steps requiring Google account access

1. Select the confirmed `cpm_web` stream (measurement ID `G-NNEYVF4HMV`, stream ID `16538198431`). The supplied screenshot lists `https://cordovaproperty.com` as its stream URL.
2. Disable Enhanced Measurement for this stream before enabling this implementation. Page views are sent explicitly; history-based page views could duplicate them, and automatic form events are not verified enquiries. Do not also install the same property via Tag Manager.
3. Configure `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-NNEYVF4HMV` in the hosting environment **before building**, with scope **Production**, and rebuild/redeploy. A local `.env.local` file does not configure Vercel. Updating the variable without a new build does not update the client bundle. Apply the site's chosen analytics disclosure/consent configuration before activation; this change does not provide a consent manager.
4. Verify one page view on entry and on internal navigation in Realtime/DebugView. Verify one `generate_lead` for a saved test enquiry, none for rejected requests, and mark `generate_lead` as a key event. Unit tests use a synthetic ID. The local browser test uses the configured ID but intercepts Google requests and mocks enquiry responses; neither test confirms Google ingestion.
5. Set up Search Console. A Domain property uses Google's DNS verification record. Alternatively, for the preferred-host URL-prefix property, set `GOOGLE_SITE_VERIFICATION` to Google's HTML verification token and deploy. This emits a verification meta tag; it does not itself verify ownership.
6. Submit `https://www.cordovaproperty.com/sitemap.xml`, inspect priority service/article URLs, and start a dated baseline. GA4 installation does not connect Search Console automatically.

## Reporting baseline

Weekly: clicks, impressions, CTR and average position by query/page; brand versus non-brand; UAE versus other countries; mobile versus desktop; indexing issues; organic enquiries. Compare only periods with actual collected data. The SEOptimer PDF is a third-party estimate snapshot, not historical measured traffic.

The supplied exact-period Search Console exports now support the 14 October–13 November and 14 November–13 December 2026 comparisons. The latter records 52 clicks and 4,527 impressions. GA4's earlier-period export contains headers only; the later period contains four Direct sessions and zero recorded key events. Do not convert the empty export into zero traffic or treat zero key events as proof of zero enquiries.

Validation evidence and the remaining account-side actions are in `exports/december-2026-report/next-actions/`. Browser enquiry tests intercept the API response and Google requests: they verify application behavior, not live database writes or Google ingestion. The separate API unit test verifies saved/failed insert behavior with a mocked database. No real lead was submitted.

References: [Google event setup](https://developers.google.com/analytics/devguides/collection/ga4/events), [Search Console Performance](https://support.google.com/webmasters/answer/7576553?hl=en).


## User-supplied Realtime verification — 27 December 2026

After reporting that the production measurement variable had been added, the user supplied a Realtime screenshot showing one active user in the last 30 minutes and last 5 minutes. Current activity is evidenced in the selected property; the screenshot does not display its property identifier or event details. This does not establish historical coverage, exact collection start, duplicate-free page views or successful generate_lead ingestion. The December report now includes this post-period update on page 8; historical figures are unchanged. Screenshots are archived in next-actions. Deployment of the other prepared code changes remains unverified.
