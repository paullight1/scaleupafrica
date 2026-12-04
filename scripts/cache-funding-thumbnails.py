"""Build small, same-origin thumbnails from a published funding inventory.

Run with a private JSON export containing id, url, source_url and optional image_url.
Only the id-to-asset map and decoded WebP thumbnails go into the frontend.
Requires Python 3 and Pillow. Network failures preserve existing thumbnails.
"""
import argparse
import hashlib
import io
import ipaddress
import json
import socket
import uuid
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlencode, urljoin, urlsplit, unquote
from urllib.request import HTTPRedirectHandler, Request, build_opener

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1] / 'Frontend'
ASSETS = ROOT / 'public/funding-thumbnails'
INDEX = ROOT / 'src/lib/funding/thumbnail-index.json'
Image.MAX_IMAGE_PIXELS = 25_000_000


def public_url(url):
    parts = urlsplit(url)
    if parts.scheme != 'https' or not parts.hostname or parts.username or parts.password or parts.port not in (None, 443):
        raise ValueError('Expected a public HTTPS URL')
    hosts = socket.getaddrinfo(parts.hostname, 443, type=socket.SOCK_STREAM)
    if not hosts or any(not ipaddress.ip_address(host[4][0]).is_global for host in hosts):
        raise ValueError('Private address')
    return url


class Redirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return super().redirect_request(req, fp, code, msg, headers, public_url(newurl))


def fetch(url, limit):
    req = Request(public_url(url), headers={'User-Agent': 'Cresciva funding thumbnail reader/1.0'})
    with build_opener(Redirects()).open(req, timeout=7) as response:
        return response.geturl(), response.read(limit + 1)


class Images(HTMLParser):
    def __init__(self):
        super().__init__()
        self.featured = []
        self.icons = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta' and (a.get('property') or a.get('name')) in ('og:image', 'og:image:secure_url', 'twitter:image', 'twitter:image:src'):
            self.featured.append(a.get('content'))
        if tag == 'img' and 'wp-post-image' in (a.get('class') or '').split():
            self.featured.append(a.get('data-src') or a.get('src'))
        if tag == 'link' and set((a.get('rel') or '').lower().split()) & {'icon', 'apple-touch-icon'}:
            self.icons.append(a.get('href'))


def save_image(url):
    _, data = fetch(url, 6_000_000)
    if len(data) > 6_000_000:
        raise ValueError('Image too large')
    with Image.open(io.BytesIO(data)) as image:
        if min(image.size) < 16:
            raise ValueError('Image too small')
        image.thumbnail((400, 300))
        image = ImageOps.exif_transpose(image).convert('RGBA')
        output = io.BytesIO()
        image.save(output, 'WEBP', quality=77)
    data = output.getvalue()
    name = hashlib.sha256(data).hexdigest()[:24] + '.webp'
    (ASSETS / name).write_bytes(data)
    return name


# These discovery publishers expose featured media through the public WordPress API.
WP_PUBLISHERS = {'www2.fundsforngos.org', 'www.opportunitiesforafricans.com', 'opportunitydesk.org', 'www.terravivagrants.org'}


def featured_media(rows):
    from collections import defaultdict
    groups = defaultdict(list)
    for row in rows:
        page = urlsplit(row.get('url') or '')
        slug = unquote(page.path.rstrip('/').split('/')[-1])
        if page.hostname in WP_PUBLISHERS and slug:
            groups[page.hostname].append((row, slug))
    for domain, items in groups.items():
        for i in range(0, len(items), 10):
            batch = items[i:i + 10]
            params = urlencode({'slug': ','.join(slug for _, slug in batch), '_embed': 'wp:featuredmedia', 'per_page': 10})
            try:
                _, payload = fetch(f'https://{domain}/wp-json/wp/v2/posts?{params}', 4_000_000)
                posts = json.loads(payload)
                for post in posts:
                    media = post.get('_embedded', {}).get('wp:featuredmedia', [])
                    if not media or not media[0].get('mime_type', '').startswith('image/'):
                        continue
                    asset = media[0]
                    image = asset.get('media_details', {}).get('sizes', {}).get('medium', {}).get('source_url') or asset.get('source_url')
                    for row, slug in batch:
                        if slug == unquote(post['slug']) and image and not row.get('image_url'):
                            row['image_url'] = public_url(image)
            except (OSError, ValueError, AttributeError, TypeError):
                continue


def thumbnail(row):
    uid = str(uuid.UUID(row['id']))
    icons = []
    attempted = set()

    def try_images(urls):
        for url in urls:
            if not url or url in attempted:
                continue
            attempted.add(url)
            try:
                return save_image(url)
            except (OSError, ValueError, Image.DecompressionBombError):
                continue

    image = try_images([row.get('image_url')])
    if image:
        return uid, image
    for source in dict.fromkeys([row.get('source_url'), row.get('url')]):
        if not source:
            continue
        try:
            page_url, html = fetch(source, 1_000_000)
            parser = Images()
            parser.feed(html.decode('utf-8', 'replace'))
            image = try_images(urljoin(page_url, path) for path in parser.featured if path)
            if image:
                return uid, image
            icons.extend(urljoin(page_url, path) for path in parser.icons if path)
        except (OSError, ValueError):
            continue
    return uid, try_images(icons)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('inventory', type=Path)
    rows = json.loads(args.parse_args().inventory.read_text())
    ASSETS.mkdir(parents=True, exist_ok=True)
    index = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    pending = [row for row in rows if row['id'] not in index or row.get('image_url') or index[row['id']].startswith('https://')]
    featured_media(pending)
    for row in pending:
        # A publisher may allow embedding its featured image but decline a server-side copy.
        if row.get('image_url') and row['id'] not in index:
            index[row['id']] = public_url(row['image_url'])
    with ThreadPoolExecutor(max_workers=6) as pool:
        for uid, image in pool.map(thumbnail, pending):
            if image:
                index[uid] = image
    INDEX.write_text(json.dumps(index, indent=2, sort_keys=True) + '\n')
    print(f'{sum(row["id"] in index for row in rows)} of {len(rows)} listings have a thumbnail reference')
