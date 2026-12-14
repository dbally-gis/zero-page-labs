"""Release checks for migrated app help and unchanged app-data disclosures."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
APPS = ('orbits', 'ham-radio', 'airwaves', 'thumbwords', 'chroma-run')

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.urls.append(dict(attrs).get('href', ''))

class SupportPages(unittest.TestCase):
    def test_app_pages_link_to_their_counterpart(self):
        for app in APPS:
            for kind, other in [('support', 'privacy'), ('privacy', 'support')]:
                with self.subTest(app=app, kind=kind):
                    text = (ROOT / app / kind / 'index.html').read_text()
                    links = Links(); links.feed(text)
                    self.assertIn(f'/{app}/{other}/', links.urls)
                    self.assertIn(f'https://zeropagelabs.com/{app}/{kind}/', text)
                    address = 'support@zeropagelabs.com' if app in ('thumbwords', 'chroma-run') else 'support@globeandatlas.com'
                    self.assertIn(address, text)
                    self.assertTrue(any(url.startswith('mailto:' + address) for url in links.urls))
                    other_address = 'support@globeandatlas.com' if app in ('thumbwords', 'chroma-run') else 'support@zeropagelabs.com'
                    self.assertNotIn(other_address, text)
                    self.assertNotIn('globeandatlas.substack.com/p/', text)
                    self.assertNotIn('hosted by Substack', text)
    def test_indices_cover_five_apps(self):
        for kind in ('support', 'privacy'):
            text = (ROOT / kind / 'index.html').read_text()
            for app in APPS:
                self.assertIn(f'href="/{app}/support/"', text)
                self.assertIn(f'href="/{app}/privacy/"', text)
    def test_website_notice_is_distinct_from_app_practices(self):
        for app in APPS:
            text = (ROOT / app / 'privacy/index.html').read_text()
            self.assertIn('/privacy.html', text)
            self.assertIn('Google Analytics', text)
        expectations = {
            'orbits': ('The Space Devs', 'Pending Watch transfers', 'Microsoft Planetary Computer'),
            'ham-radio': ('SatNOGS DB', 'AMSAT', 'temporary camera location fix'),
            'airwaves': ('iPhone and iPad', 'does not track you in the background', 'USGS 3DEP'),
            'thumbwords': ('eight retro keypad', 'Wrong Number', 'motion effects', 'Earlier subscription entitlements', 'does not restore puzzle progress'),
            'chroma-run': ('Full Coloring Book', 'makes no other network requests'),
        }
        for app, needles in expectations.items():
            text = (ROOT / app / 'privacy/index.html').read_text()
            for needle in needles:
                self.assertIn(needle, text)
    def test_thumbwords_release(self):
        for page in ('thumbwords/index.html', 'thumbwords/support/index.html'):
            text = (ROOT / page).read_text()
            self.assertIn('1.1.6', text)
            for game in ('Wrong Number', 'Think &amp; Flip', 'Textfall', 'Sprint', 'Key Ladder', 'Hidden Phrase', 'Number Hunt', 'Codebreaker'):
                self.assertIn(game, text)

    def test_home_exposes_support(self):
        self.assertIn('href="/support/"', (ROOT / 'index.html').read_text())

if __name__ == '__main__':
    unittest.main()
