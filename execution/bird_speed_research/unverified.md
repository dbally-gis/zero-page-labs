# Bird speed research: unverified or excluded

Items left out of `claims.json` because the page could not be fetched or the quote could not be confirmed. 403 responses and bot challenges were not bypassed.

| Item | Source tried | Reason |
|---|---|---|
| Alerstam 1987, radar-tracked peregrine and goshawk stoops (Ibis 129:267-273). Search snippets say peak 10-second speeds of 31-39 m/s (110-140 km/h) for the peregrine and about 25 m/s on average over four stoops | Wiley DOI 10.1111/j.1474-919x.1987.tb03207.x; openpolar.no record | Wiley is paywalled. openpolar.no returned an Anubis proof-of-work bot challenge. No text was confirmed. This is the key wild-peregrine measurement and is worth getting by hand |
| Hedenström et al. 1999 (J Exp Biol 202:2029), "peregrine falcons are able to reach even higher speeds of approximately 50 m s-1" (180 km/h), citing Alerstam 1987, Tucker et al. 1998 and Peter & Kestenholz 1998 | https://lup.lub.lu.se/search/files/2827911/624192.pdf | Confirmed in pypdf-extracted text, but left out because the PDF uses ligature glyphs and the re-fetch script may not extract PDFs. Use it if the checker handles PDFs |
| Tucker, Cade & Tucker 1998 gyrfalcon paper on the journal site | journals.biologists.com (JEB) | HTTP 403. Used the Scholars@Duke abstract page instead |
| Tucker 1998 "ideal falcons" abstract on PubMed | pubmed.ncbi.nlm.nih.gov/9427673 | PubMed returned a 203 bot-challenge page. Used the Europe PMC REST JSON instead |
| Henningsson et al. 2010 on the Lund research portal | portal.research.lu.se | HTTP 403. Used the lup.lub.lu.se record, which has the full abstract |
| Ken Franklin dive account (Air & Space/Smithsonian, "Falling with the Falcon") | smithsonianmag.com | HTTP 403. Guinness and IEEE Spectrum (audio transcript, no figure in the text) cover the claim |
| White-throated needletail, a non-Wikipedia source saying 170 km/h is unverified | inaturalist.ala.org.au (403); EOL (403) | The only "unverified" wording found is Wikipedia text mirrored on Cornell BirdNET. That counts as a pointer, so it is cited only in a note. The strongest counter-evidence is Henningsson et al. 2010: 31.1 m/s is "the highest measured yet for a swift" |
| Frigatebird 153 km/h, primary source | Web search | No primary measurement found. Recorded as `myth` using the WorldAtlas list as the claim source |
| Golden eagle dive 240-320 km/h, primary source | Web search | No measurement study found. Recorded as `disputed` using the San Diego Zoo factsheet compilation |
| House sparrow measured flight speed | Alerstam 2007 Protocol S1; web search | Not in the radar dataset and no measured source found. Common chaffinch (radar) is the small-passerine stand-in |
| Ostrich running speed; a cyclist reference | Not searched in depth | Optional. Skipped to keep to sourced numbers |
| Usain Bolt 12.42 m/s / 44.72 km/h (Berlin 2009 IAAF/DLV biomechanics report) | Search snippets only | Report PDF not opened. The 12.32 m/s laser figure (PMC10669785) is used instead |

## Note on PDF sources in claims.json

Seven claims (`peregrine-level-radar`, `common-swift-cruise-radar`, `mallard-radar`, `common-eider-radar`, `red-breasted-merganser-radar`, `mute-swan-radar`, `chaffinch-radar`) cite the Alerstam et al. 2007 Protocol S1 PDF at journals.plos.org. Their quotes are table rows as pypdf extracts them, with whitespace collapsed. The PMC mirror of that PDF serves a JavaScript "Preparing to download" page to scripts, so the PLOS URL is used. If the checker can't read PDFs, those seven claims will fail the automated check even though the values are correct.
