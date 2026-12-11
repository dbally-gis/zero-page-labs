# Cat play research: claims left out

These claims were left out of `claims.json` because no fetchable page held a verbatim quote that a script could match. Checked 2026-12-11.

| Claim | Why it was left out | Lead for later |
|---|---|---|
| Hall, Bradshaw & Robinson 2002 timings: three sessions with the same toy produced almost complete habituation. After a 5-minute break, a contrasting-colour toy brought back play more intense than the first session. After 25-45 minute breaks, play in the fourth session was weaker than in the first. | ScienceDirect, the Bristol portal and the Southampton ePrints page all refused scripted fetches (403/401). A mirror PDF (gwern.net/doc/cat/psychology/2002-hall.pdf) has the abstract, but its text layer is glyph-encoded (`/C79/C98...`), so a quote search fails. I decoded the glyphs by hand to read these numbers. They are probably correct but are not machine-verifiable. | Verify against the abstract at doi.org/10.1016/S0168-1591(02)00153-3 in a browser. The habituation and rebound effects themselves are covered in `claims.json` through secondary sources. |
| Hall 2002 subjects: 13 neutered lab cats aged 5-8 years, plus a hunting-experienced group (experiment 3). | Same source problem as above. | Same. |
| Hall & Bradshaw 1998 abstract (hunger and object play): exact effect sizes and toy sizes. | ScienceDirect returned 403. Semantic Scholar has the abstract removed at the publisher's request. Scilit is behind a bot wall. Only secondary summaries were reachable (Delgado & Hecht 2019, iCatCare); those are in `claims.json`. | Browser check of doi.org/10.1016/S0168-1591(97)00136-6. |
| Toys moving toward the cat versus away, tested experimentally. | No controlled study found. "Away" rests on Leyhausen's 1979 observations (via Delgado & Hecht) and on expert advice. | Treat this as a design assumption, not a finding. |
| AAFP/ISFM 2013 Environmental Needs Guidelines on predatory play. | PMC (PMC11383066) served a reCAPTCHA page, SAGE returned 403, and the catvets.com page has no guideline text. | Browser check. PMC pages work sometimes but are unreliable for scripted re-fetch, so none of the claims use pmc.ncbi.nlm.nih.gov URLs. |
| Strickler & Shull 2014 primary abstract (toys and behaviour problems in indoor cats). | Not found in Europe PMC, and ScienceDirect blocks scripts. The 22% toy-rotation figure is cited through the Henning 2022 review. | Browser check of doi.org/10.1016/j.jveb.2014.06.005. |
| Cats' near point (minimum focusing distance in cm). | No source found. The accommodation figure (3-4 D) is in `claims.json`. | None. |
| Wikipedia "Cat play and toys" (hunger reduces fear of larger toys). | Wikipedia returned 429 to scripted fetches. It is also a secondary source. | Not needed. |

## Source-access notes for the verifier script

- PubMed (pubmed.ncbi.nlm.nih.gov) returns a cookie wall (HTTP 203) to scripts. Abstracts are taken from the Europe PMC REST API instead (`ebi.ac.uk/europepmc/webservices/rest/search?...format=json`). That URL returns the abstract inside JSON, and it can be slow, so give it a timeout of 40 seconds or more.
- Two URLs are PDFs, both with extractable text checked using pypdf: Delgado & Hecht 2019 (gwern.net mirror of an Elsevier paper) and the Henning et al. 2022 review (Cambridge publisher PDF). The verifier must extract PDF text and collapse whitespace before matching.
- Several quotes contain curly apostrophes or quotes (’ ‘ “ ”) copied exactly from the page. Don't normalise them to straight quotes.
- Cell.com, ScienceDirect, phys.org, ouci.dntb.gov.ua and the Exeter ORE repository all block scripts.
