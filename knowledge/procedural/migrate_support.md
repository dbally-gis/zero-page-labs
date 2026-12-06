---
generated_by: "OpenAI Codex (exact model variant not exposed)"
timestamp: "2026-11-28T09:34:19-06:00"
---

# App support migration

Canonical app routes use `/{app}/support/` and `/{app}/privacy/`, with app slugs `orbits`, `ham-radio`, `airwaves`, `thumbwords`, `chroma-run`. `/support/` and `/privacy/` index those five apps; `/privacy.html` remains the separate website notice.

Published app disclosures were compared with local release drafts. Published Orbits includes The Space Devs launch schedules. Published Airwaves covers iPad and optional one-time device location; its older support draft incorrectly said device location was never requested. Preserve the live details.

The build allowlist must include each app directory and the two indices. App pages reuse the home share image through data/site.json and appear in sitemap.xml. `python3 -m unittest discover -s execution -p 'test_*.py'` includes migration checks. Build with `python3 execution/build_site.py`, then `python3 execution/verify_site.py --deep`.

Substack's inspected custom-page and post settings expose no external redirect setting. Retain each old page with a prominent moved-page link after the destination is live. This is a link, not an HTTP redirect. Do not delete old privacy content or notify newsletter subscribers.

Email activation: Namecheap free forwarding is receive-only. Set alias `support` on zeropagelabs.com to dbally@gmail.com, verify the saved rule, then test delivery from a different sender. Retain the working Gmail contact on public pages until the forwarder is tested. Replacing the public address does not supply outgoing SMTP or hide Gmail on replies.

## Old-to-new routes

- https://globeandatlas.substack.com/p/globe-and-atlas-orbits-support → https://zeropagelabs.com/orbits/support/
- https://globeandatlas.substack.com/p/globe-and-atlas-orbits-privacy-policy → https://zeropagelabs.com/orbits/privacy/
- https://globeandatlas.substack.com/p/globe-and-atlas-radio-support → https://zeropagelabs.com/ham-radio/support/
- https://globeandatlas.substack.com/p/globe-and-atlas-radio-privacy-policy → https://zeropagelabs.com/ham-radio/privacy/
- https://globeandatlas.substack.com/p/globe-and-atlas-airwaves-support → https://zeropagelabs.com/airwaves/support/
- https://globeandatlas.substack.com/p/globe-and-atlas-airwaves-privacy → https://zeropagelabs.com/airwaves/privacy/
- https://globeandatlas.substack.com/p/thumbwords-support → https://zeropagelabs.com/thumbwords/support/
- https://globeandatlas.substack.com/p/thumbwords-privacy-policy → https://zeropagelabs.com/thumbwords/privacy/
- https://globeandatlas.substack.com/p/chroma-run-support → https://zeropagelabs.com/chroma-run/support/
- https://globeandatlas.substack.com/p/chroma-run-privacy-policy → https://zeropagelabs.com/chroma-run/privacy/

## Learnings — 2026-11-28

Public migration verified for the ten listed routes. Substack regular posts use Continue → Update now with Send via email and the Substack app unchecked. Orbits custom pages use Update → Update now with no delivery option. Prepend the notice via the editor’s native text selection at the first paragraph; retain the existing body and verify the public link afterward.

Daniel confirmed separate email identities: G&A apps (Orbits, Airwaves, Ham Radio) retain dbally@gmail.com; Thumbwords and Chroma Run will use support@zeropagelabs.com after forwarding delivery is tested. Do not do a site-wide email replacement.

## Learnings — 2026-11-28 App Store Connect locks

Observed Support URL disabled on released versions. App Privacy showed “To make changes to the privacy policy, create a new app version”; privacy editor said “Any changes will be released with your next app version.” Creating a Prepare for Submission version unlocked both fields. Saved Privacy Policy URLs are marked Edited until released. Do not report these as public listing changes. Chroma Run Waiting for Review already had correct URLs; preserve its review state.

Staged versions: Orbits 1.5.4, Airwaves 1.2.1, Ham Radio 1.0.1, Thumbwords 1.0.9. No review submission or build upload was performed for this migration.
