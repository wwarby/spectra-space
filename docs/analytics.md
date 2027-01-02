# Usage analytics

The app sends nothing (its only network request is the updater). The website loads the shared usage-analytics script (`https://i.unreasonablypopular.com/s.js`, `data-site="spectraspace-site"`, from the private repo `wwarby/usage-analytics`) on every page. It stores nothing on the device unless a visitor opts out on `privacy.html`, and sends nothing with Global Privacy Control on, on localhost or from automation. Location, browser, OS, device class and the visitor key are added by the Worker, never sent by the page.

| Event | When it fires | Properties |
| --- | --- | --- |
| `page_view` | Each page load | path, title, width class `w`, referrer host, UTM |
| `page_leave` | Page hidden or closed | visible ms, scroll bucket |
| `outbound_click` | Any link to another site, including the DMG download and GitHub links | host |
| `form_submit` | Support form sent on to GitHub (`data-analytics-form="support"`) | form=`support`, outcome=`submitted` |
| `not_found` | 404 page (`<meta name="analytics-page" content="not_found">`) | path |
| `store_click` | Not used: SpectraSpace isn't in an app store | |

The opt-out and opt-in buttons on `privacy.html` use `data-analytics-opt-out` and `data-analytics-opt-in`. Query with `scripts/query.mjs recent spectraspace-site 20` in `wwarby/usage-analytics`.
