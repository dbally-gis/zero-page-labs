#!/usr/bin/env python3
"""Tests for the generated experiment cards, share metadata and their checks."""
import json
import shutil
import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / 'execution'))

import site_content  # noqa: E402
import verify_site  # noqa: E402


def experiment(slug: str, added: str, **extra) -> dict:
    return {'slug': slug, 'title': slug.title(), 'category': 'CATEGORY', 'added': added, 'status': 'live',
            'summary': f'About {slug}.', 'tagline': f'{slug} in a line.', 'cta': 'Open',
            'cover': {'src': f'/assets/{slug}.png', 'alt': f'{slug} cover', 'width': 960, 'height': 640, 'label': f'Open {slug}'},
            'links': [], **extra}


def make_root(root: Path, experiments: list[dict]) -> None:
    (root / 'data').mkdir()
    (root / 'assets').mkdir()
    (root / 'data/experiments.json').write_text(json.dumps({'first_number': 4, 'experiments': experiments}))
    (root / 'data/site.json').write_text(json.dumps({'origin': 'https://example.test', 'analytics': {'goatcounter': ''}, 'pages': []}))
    for item in experiments:
        (root / 'experiments' / item['slug']).mkdir(parents=True)
        (root / 'experiments' / item['slug'] / 'index.html').write_text('<title>T</title>')
        (root / 'assets' / f"{item['slug']}.png").write_bytes(b'cover')


class ExperimentListTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.addCleanup(self.temp.cleanup)

    def load(self, experiments: list[dict]) -> list[dict]:
        make_root(self.root, experiments)
        return site_content.load_experiments(self.root)

    def test_numbers_follow_list_order(self):
        loaded = self.load([experiment('a', '2026-11-07'), experiment('b', '2026-11-09', featured=True)])
        self.assertEqual([item['number'] for item in loaded], [4, 5])

    def test_out_of_date_order_is_rejected(self):
        with self.assertRaisesRegex(site_content.ContentError, 'oldest first'):
            self.load([experiment('a', '2026-11-09', featured=True), experiment('b', '2026-11-07')])

    def test_missing_field_is_rejected(self):
        broken = experiment('a', '2026-11-07', featured=True)
        del broken['tagline']
        with self.assertRaisesRegex(site_content.ContentError, 'tagline'):
            self.load([broken])

    def test_unknown_status_is_rejected(self):
        with self.assertRaisesRegex(site_content.ContentError, 'status'):
            self.load([experiment('a', '2026-11-07', featured=True, status='abandoned')])

    def test_missing_page_is_rejected(self):
        make_root(self.root, [experiment('a', '2026-11-07', featured=True)])
        (self.root / 'experiments/a/index.html').unlink()
        with self.assertRaisesRegex(site_content.ContentError, 'does not exist'):
            site_content.load_experiments(self.root)

    def test_no_featured_experiment_is_rejected(self):
        with self.assertRaisesRegex(site_content.ContentError, 'featured'):
            self.load([experiment('a', '2026-11-07')])

    def test_published_experiment_missing_from_the_list_is_rejected(self):
        make_root(self.root, [experiment('a', '2026-11-07', featured=True)])
        (self.root / 'experiments/forgotten').mkdir()
        (self.root / 'experiments/forgotten/index.html').write_text('<title>F</title>')
        with self.assertRaisesRegex(site_content.ContentError, 'forgotten'):
            site_content.load_experiments(self.root)

    def test_listing_shows_every_experiment_newest_first(self):
        loaded = self.load([experiment('a', '2026-11-07'), experiment('b', '2026-11-09', featured=True)])
        html = site_content.cards_html(loaded)
        self.assertLess(html.index('experiment-tile-number">05<'), html.index('experiment-tile-number">04<'))
        self.assertEqual(html.count('<article class="experiment-tile">'), 2)

    def test_tile_is_one_link_with_tagline_and_links_outside_it(self):
        loaded = self.load([experiment('a', '2026-11-07', featured=True, status='prototype',
                                       links=[{'label': 'Get STL', 'href': '/x.stl', 'download': True}])])
        html = site_content.tile_html(loaded[0])
        link = html[html.index('<a class="experiment-tile-link"'):html.index('</a>') + 4]
        self.assertEqual(link.count('<a '), 1)
        self.assertIn('experiment-tile-tagline', link)
        self.assertIn('04</span> · PROTOTYPE · <time datetime="2026-11-07">NOV 7, 2026</time>', link)
        self.assertNotIn('/x.stl', link)
        self.assertIn('href="/x.stl" download>Get STL</a>', html)

    def test_card_shows_status_and_date(self):
        loaded = self.load([experiment('a', '2026-11-07', featured=True, status='prototype', status_note='INVITE-ONLY DEMO')])
        html = site_content.card_html(loaded[0])
        self.assertIn('experiment-meta-prototype', html)
        self.assertIn('PROTOTYPE · INVITE-ONLY DEMO · ADDED <time datetime="2026-11-07">NOV 7, 2026</time>', html)

    def test_card_text_is_escaped(self):
        loaded = self.load([experiment('a', '2026-11-07', featured=True, summary='Tom & <b>Jerry</b>')])
        self.assertIn('Tom &amp; &lt;b&gt;Jerry&lt;/b&gt;', site_content.card_html(loaded[0]))

    def test_home_features_some_and_links_the_rest(self):
        loaded = self.load([experiment('a', '2026-11-07'), experiment('b', '2026-11-08'), experiment('c', '2026-11-09', featured=True)])
        html = site_content.home_html(loaded)
        self.assertEqual(html.count('<article class="experiment-card">'), 1)
        self.assertEqual(html.count('<li>'), 2)
        for slug in 'abc':
            self.assertIn(f'href="/experiments/{slug}/"', html)
        self.assertIn('See all three experiments', html)

    def test_download_link_keeps_its_attribute(self):
        loaded = self.load([experiment('a', '2026-11-07', featured=True, links=[{'label': 'Get STL', 'href': '/x.stl', 'download': True}])])
        self.assertIn('href="/x.stl" download>Get STL</a>', site_content.card_html(loaded[0]))


class HeadTests(unittest.TestCase):
    SPEC = {'name': 'thing', 'alt': 'A "quoted" thing'}

    def test_missing_tags_are_added(self):
        page = '<head><title>Thing — Labs</title><meta name="description" content="About it."></head>'
        tags = site_content.head_tags(page, '/thing/', self.SPEC, 'https://example.test')
        self.assertIn('<link rel="canonical" href="https://example.test/thing/">', tags)
        self.assertIn('<meta property="og:title" content="Thing — Labs">', tags)
        self.assertIn('<meta property="og:description" content="About it.">', tags)
        self.assertIn('<meta property="og:image" content="https://example.test/assets/share/thing.png">', tags)
        self.assertIn('content="A &quot;quoted&quot; thing"', tags)
        self.assertIn('<meta name="twitter:card" content="summary_large_image">', tags)

    def test_existing_tags_are_not_duplicated(self):
        page = '<head><title>T</title><meta name="description" content="D"><link rel="canonical" href="x"><meta property="og:title" content="Mine"></head>'
        tags = site_content.head_tags(page, '/thing/', self.SPEC, 'https://example.test')
        self.assertNotIn('og:title', tags)
        self.assertNotIn('canonical', tags)
        self.assertIn('og:description', tags)

    def test_quote_in_a_title_cannot_break_the_attribute(self):
        page = '<head><title>The "Big" one &amp; more</title><meta name="description" content="D"></head>'
        tags = site_content.head_tags(page, '/thing/', self.SPEC, 'https://example.test')
        self.assertIn('<meta property="og:title" content="The &quot;Big&quot; one &amp; more">', tags)

    def test_single_quoted_existing_tag_is_recognised(self):
        page = "<head><title>T</title><meta name='description' content=\"D\"><meta property='og:title' content='Mine'></head>"
        tags = site_content.head_tags(page, '/thing/', self.SPEC, 'https://example.test')
        self.assertNotIn('og:title', tags)
        self.assertIn('<meta property="og:description" content="D">', tags)

    def test_counter_is_absent_until_configured(self):
        self.assertEqual(site_content.counter_tag({'analytics': {'goatcounter': ''}}), '')
        self.assertEqual(site_content.counter_tag({}), '')

    def test_counter_uses_the_configured_site(self):
        tag = site_content.counter_tag({'analytics': {'goatcounter': 'zeropagelabs'}})
        self.assertIn('data-goatcounter="https://zeropagelabs.goatcounter.com/count"', tag)

    def test_counter_rejects_anything_but_a_site_code(self):
        for bad in ('https://evil.test/x.js', 'abc\n', 'Has.Dot', 7):
            with self.subTest(bad=bad), self.assertRaises(site_content.ContentError):
                site_content.counter_tag({'analytics': {'goatcounter': bad}})


class RealSiteTests(unittest.TestCase):
    """The repository's own content must build into a site that passes its checks."""

    @classmethod
    def setUpClass(cls) -> None:
        import build_site
        build_site.build()
        cls.output = REPO / 'dist'

    def test_built_site_has_no_content_errors(self):
        self.assertEqual(verify_site.content_errors(self.output), [])

    def test_stale_share_card_is_reported(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            for name in ('data', 'experiments', 'assets', 'tournament'):
                shutil.copytree(REPO / name, root / name)
            data = json.loads((root / 'data/experiments.json').read_text())
            data['experiments'][0]['tagline'] = 'A different line.'
            (root / 'data/experiments.json').write_text(json.dumps(data))
            errors = verify_site.content_errors(self.output, root)
            self.assertTrue(any('Share card is stale: retro-glitch' in error for error in errors), errors)

    def test_experiment_missing_from_home_is_reported(self):
        with TemporaryDirectory() as temp:
            output = Path(temp) / 'dist'
            shutil.copytree(self.output, output)
            home = output / 'index.html'
            home.write_text(home.read_text().replace('href="/experiments/maritime/"', 'href="/nowhere/"'))
            errors = verify_site.content_errors(output)
            self.assertIn('Home page does not link /experiments/maritime/', errors)

    def test_page_without_share_image_is_reported(self):
        with TemporaryDirectory() as temp:
            output = Path(temp) / 'dist'
            shutil.copytree(self.output, output)
            (output / 'assets/share/home.png').unlink()
            errors = verify_site.content_errors(output)
            self.assertTrue(any('Share image missing' in error and 'home' in error for error in errors), errors)

    def test_swapped_share_image_is_reported(self):
        with TemporaryDirectory() as temp:
            output = Path(temp) / 'dist'
            shutil.copytree(self.output, output)
            shutil.copyfile(output / 'assets/share/bellona.png', output / 'assets/share/maritime.png')
            errors = verify_site.content_errors(output)
            self.assertIn('Share image differs from the recorded one: maritime', errors)

    def test_no_counter_ships_while_none_is_configured(self):
        self.assertEqual(site_content.load_site(REPO)['analytics']['goatcounter'], '')
        for page in self.output.rglob('*.html'):
            self.assertNotIn('goatcounter', page.read_text(), page)

    def test_stray_counter_script_is_reported(self):
        with TemporaryDirectory() as temp:
            output = Path(temp) / 'dist'
            shutil.copytree(self.output, output)
            page = output / '404.html'
            page.write_text(page.read_text().replace('</head>', '<script data-goatcounter="x"></script></head>'))
            errors = verify_site.content_errors(output)
            self.assertIn('Visitor counter does not match data/site.json: 404.html', errors)

    def test_generated_bundles_are_not_edited_in_source(self):
        # Share tags are added to dist only; the attested bundle sources must stay as built.
        for bundle in ('lexical', 'rack-lab'):
            self.assertNotIn('og:image', (REPO / 'experiments' / bundle / 'index.html').read_text())
            self.assertIn('og:image', (self.output / 'experiments' / bundle / 'index.html').read_text())


if __name__ == '__main__':
    unittest.main()


def ld(tag: str) -> dict:
    """The JSON inside a JSON-LD script tag."""
    assert tag.startswith('<script type="application/ld+json">') and tag.endswith('</script>'), tag[:80]
    return json.loads(tag[len('<script type="application/ld+json">'):-len('</script>')])


class StructuredDataTests(unittest.TestCase):
    ORIGIN = 'https://example.test'
    ITEMS = [
        {'slug': 'game', 'title': 'A Game', 'href': '/experiments/game/', 'added': '2026-12-01', 'schema': {'type': 'VideoGame', 'genre': ['Archery']}},
        {'slug': 'lesson', 'title': 'A Lesson', 'href': '/experiments/lesson/', 'added': '2026-12-02', 'schema': {'type': 'LearningResource', 'about': 'Watches'}},
        {'slug': 'plain', 'title': 'Plain', 'href': '/experiments/plain/', 'added': '2026-12-03'},
    ]

    def test_home_names_the_site_and_its_maker(self):
        data = ld(site_content.structured_data('/', 'About.', self.ORIGIN, self.ITEMS))
        kinds = {node['@type']: node for node in data['@graph']}
        self.assertEqual(kinds['WebSite']['url'], 'https://example.test/')
        self.assertEqual(kinds['Organization']['founder']['name'], 'Daniel Bally')

    def test_experiments_index_lists_every_experiment_newest_first(self):
        data = ld(site_content.structured_data('/experiments/', 'All.', self.ORIGIN, self.ITEMS))
        urls = [e['url'] for e in data['mainEntity']['itemListElement']]
        self.assertEqual(urls, ['https://example.test/experiments/plain/', 'https://example.test/experiments/lesson/', 'https://example.test/experiments/game/'])

    def test_a_game_is_a_free_browser_game(self):
        data = ld(site_content.structured_data('/experiments/game/', 'Shoot.', self.ORIGIN, self.ITEMS))
        self.assertEqual((data['@type'], data['name'], data['description']), ('VideoGame', 'A Game', 'Shoot.'))
        self.assertEqual(data['offers']['price'], '0')
        self.assertEqual(data['gamePlatform'], 'Web browser')
        self.assertEqual(data['genre'], ['Archery'])
        self.assertEqual(data['image'], 'https://example.test/assets/share/game.png')

    def test_a_game_can_name_the_collection_it_belongs_to(self):
        items = [{**self.ITEMS[0], 'schema': {'type': 'VideoGame', 'isPartOf': {'name': 'The Set', 'path': '/set/'}}}]
        data = ld(site_content.structured_data('/experiments/game/', 'Shoot.', self.ORIGIN, items))
        self.assertEqual(data['isPartOf'], {'@type': 'CollectionPage', 'name': 'The Set', 'url': 'https://example.test/set/'})
        self.assertNotIn('isPartOf', ld(site_content.structured_data('/experiments/game/', 'Shoot.', self.ORIGIN, self.ITEMS)))

    def test_a_learning_resource_is_not_offered_for_sale(self):
        data = ld(site_content.structured_data('/experiments/lesson/', 'Learn.', self.ORIGIN, self.ITEMS))
        self.assertEqual(data['@type'], 'LearningResource')
        self.assertNotIn('offers', data)
        self.assertEqual(data['about'], 'Watches')

    def test_pages_without_a_declared_type_get_none(self):
        self.assertEqual(site_content.structured_data('/experiments/plain/', 'P.', self.ORIGIN, self.ITEMS), '')
        self.assertEqual(site_content.structured_data('/thumbwords/', 'T.', self.ORIGIN, self.ITEMS), '')

    def test_a_closing_tag_in_text_cannot_end_the_script(self):
        tag = site_content.structured_data('/experiments/game/', 'Bad </script><b>', self.ORIGIN, self.ITEMS)
        self.assertEqual(tag.count('</script>'), 1)
        self.assertEqual(ld(tag)['description'], 'Bad </script><b>')

    def test_an_unknown_type_is_rejected(self):
        with TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_root(root, [experiment('a', '2026-11-07', featured=True, schema={'type': 'Movie'})])
            with self.assertRaises(site_content.ContentError):
                site_content.load_experiments(root)


class RealSiteSearchTests(unittest.TestCase):
    """The published pages: every experiment says what it is, and titles and descriptions fit search results."""

    def test_every_experiment_declares_a_type(self):
        items = json.loads((REPO / 'data/experiments.json').read_text())['experiments']
        missing = [e['slug'] for e in items if e.get('schema', {}).get('type') not in site_content.SCHEMA_TYPES]
        self.assertEqual(missing, [])

    def test_notes_fit_search_results_and_say_what_they_are(self):
        import re
        for page in sorted((REPO / 'notes').rglob('index.html')):
            html = page.read_text()
            title = re.search(r'<title>(.*?)</title>', html, re.S).group(1)
            description = re.search(r'<meta name="description" content="(.*?)"', html).group(1)
            self.assertLessEqual(len(title), 80, page)
            self.assertTrue(title.endswith('Zero Page Labs'), page)
            self.assertLessEqual(len(description), 160, page)
            if page.parent.name != 'notes':
                data = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S).group(1))
                self.assertEqual(data['@type'], 'BlogPosting')
                self.assertTrue((REPO / data['image'].split('zeropagelabs.com/')[1]).is_file(), data['image'])

    def test_titles_and_descriptions_fit_search_results(self):
        import re
        items = json.loads((REPO / 'data/experiments.json').read_text())['experiments']
        for item in items:
            page = (REPO / item.get('path', f"/experiments/{item['slug']}/").strip('/') / 'index.html').read_text()
            title = re.search(r'<title>(.*?)</title>', page, re.S).group(1)
            description = re.search(r'<meta name="description" content="(.*?)"', page).group(1)
            self.assertLessEqual(len(title), 80, item['slug'])
            self.assertTrue(title.endswith('Zero Page Labs'), item['slug'])
            self.assertLessEqual(len(description), 160, item['slug'])
            self.assertNotIn('keywords', page.split('</head>')[0].lower(), f"{item['slug']}: no keyword stuffing")


class CompanionPageTests(unittest.TestCase):
    """A series' companion folder has no gallery card but keeps its share card and structured data through data/site.json."""

    def test_companion_pages_keep_structured_data(self):
        site = site_content.load_site(REPO)
        experiments = site_content.load_experiments(REPO)
        companions = json.loads((REPO / "data/experiments.json").read_text()).get('companion_folders', [])
        self.assertIn('mechanical-watch', companions)
        pages = {p['path']: p for p in site['pages']}
        for name in companions:
            tag = site_content.structured_data(f'/experiments/{name}/', 'D.', site['origin'], experiments + site_content.schema_pages(site))
            self.assertIn(f'"@type": "{pages[f"/experiments/{name}/"]["schema"]["type"]}"', tag, name)
            self.assertIn(f'{site["origin"]}/assets/share/{name}.png', tag)

    def test_companion_pages_stay_out_of_the_experiments_list(self):
        site = site_content.load_site(REPO)
        experiments = site_content.load_experiments(REPO)
        for path in ('/', '/experiments/'):
            items = site_content.structured_items(path, experiments, site)
            self.assertNotIn('/experiments/mechanical-watch/', [item['href'] for item in items], path)
        tag = site_content.structured_data('/experiments/', 'All.', site['origin'], site_content.structured_items('/experiments/', experiments, site))
        self.assertNotIn('/experiments/mechanical-watch/"', tag)

    def test_a_collection_keeps_the_numbers_of_the_pieces_it_gathers(self):
        experiments = {item['slug']: item for item in site_content.load_experiments(REPO)}
        self.assertEqual(experiments['tournament']['href'], '/tournament/')
        self.assertEqual(experiments['tournament']['number'], 18)
        self.assertEqual(experiments['splat-yourself']['number'], 21, 'numbers after a collection do not move')
        for slug in ('westminster-tilt', 'ring-run', 'quintain'):
            self.assertNotIn(slug, experiments)
        self.assertEqual(experiments['tournament']['number_label'], '18–20')
        self.assertEqual(experiments['splat-yourself']['number_label'], '21')

    def test_collection_paths_are_checked(self):
        with TemporaryDirectory() as temp:
            root = Path(temp)
            for name in ('data', 'experiments', 'assets', 'tournament', 'thumbwords'):
                shutil.copytree(REPO / name, root / name)
            data = json.loads((root / 'data/experiments.json').read_text())
            entry = next(item for item in data['experiments'] if item['slug'] == 'tournament')
            for bad in ({'numbers': True}, {'path': '/../tournament/'}, {'path': '/thumbwords/'}):
                trial = json.loads(json.dumps(data))
                next(item for item in trial['experiments'] if item['slug'] == 'tournament').update(bad)
                (root / 'data/experiments.json').write_text(json.dumps(trial))
                with self.assertRaises(site_content.ContentError, msg=str(bad)):
                    site_content.load_experiments(root)
            (root / 'data/experiments.json').write_text(json.dumps(data))
            self.assertEqual(entry['path'], '/tournament/')

