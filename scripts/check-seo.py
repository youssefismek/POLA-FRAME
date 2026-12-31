"""Check built SEO pages and editor deep link targets; Python standard library only."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse, parse_qs
import json, re, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
origin='https://www.stilltape.com'
paths=['/','/editor/','/vintage-photo-filter/','/photo-mockups/','/birthday-photo-maker/','/valentine-photo-frame/','/disposable-camera-filter/','/printable-photo-frames/','/privacy/','/terms/']
drafts={'/privacy/','/terms/'}
titles=set();descriptions=set()
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.meta={};self.links=[];self.images=[];self.videos=[];self.sources=[];self.tracks=[];self.canonical=[];self.title='';self.h1=0;self.in_noscript=False;self.title_on=False;self.schema=[];self.json=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='title': self.title_on=True
        if tag=='noscript': self.in_noscript=True
        if tag=='h1' and not self.in_noscript: self.h1+=1
        if tag=='meta': self.meta[a.get('name') or a.get('property')]=a.get('content')
        if tag=='a' and a.get('href'): self.links.append(a['href'])
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a['href'])
        if tag=='img': self.images.append(a)
        if tag=='video': self.videos.append(a)
        if tag=='source': self.sources.append(a)
        if tag=='track': self.tracks.append(a)
        if tag=='script' and a.get('type')=='application/ld+json': self.json=''
    def handle_endtag(self,tag):
        if tag=='noscript': self.in_noscript=False
        if tag=='title': self.title_on=False
        if tag=='script' and self.json is not None:
            self.schema.append(json.loads(self.json));self.json=None
    def handle_data(self,data):
        if self.title_on:self.title+=data
        if self.json is not None:self.json+=data
filters=set(re.findall(r"id: '([^']+)'", (root/'src/data/filters.ts').read_text()))
mockups=set(re.findall(r"(?:id:|scene\()'([^']+)'", (root/'src/data/photoMockups.ts').read_text()))
for path in paths:
    file=dist/(path.strip('/')+'/index.html' if path!='/' else 'index.html')
    html=file.read_text()
    page=Page();page.feed(html)
    if path=='/printable-photo-frames/':
        assert 'print-root' not in html and 'type="module"' not in html,(path,'duplicate editor')
        choices={parse_qs(urlparse(href).query).get('paper',[''])[0] for href in page.links if urlparse(href).path=='/editor/' and parse_qs(urlparse(href).query).get('mode')==['print']}
        assert {'4x6','a4','a3','a2'}<=choices,(path,'paper links')
    assert page.title and page.title not in titles,(path,'title');titles.add(page.title)
    desc=page.meta.get('description')
    assert desc and desc not in descriptions,(path,'description');descriptions.add(desc)
    assert page.canonical==[origin+path],(path,page.canonical)
    assert page.h1==1,(path,'H1 count',page.h1)
    assert ('noindex' in (page.meta.get('robots') or ''))==(path in drafts),(path,'robots')
    if path not in drafts:
        for key in ['og:title','og:description','og:image','og:url','twitter:card']:
            assert page.meta.get(key),(path,key)
        assert page.meta['og:url']==origin+path
        assert (dist/urlparse(page.meta['og:image']).path.lstrip('/')).exists()
    if path in paths[2:8]:assert page.schema,(path,'missing schema')
    for href in page.links:
        u=urlparse(href)
        if u.scheme or not u.path.startswith('/'):continue
        if u.path.endswith('/'):assert u.path in paths,(path,href)
        q=parse_qs(u.query)
        if 'filter' in q:assert q['filter'][0] in filters,(path,href)
        if 'template' in q:assert q['template'][0] in mockups and q.get('mode')==['mockups'],(path,href)
    for img in page.images:
        assert img.get('alt') and img.get('width') and img.get('height'),(path,img)
        assert (dist/img['src'].lstrip('/')).exists(),(path,img['src'])
    if path in paths[2:5]:
        assert len(page.videos)==1,(path,'tutorial video count')
        v=page.videos[0]
        assert 'controls' in v and 'playsinline' in v and 'autoplay' not in v and v.get('preload')=='none',(path,'video settings')
        assert v.get('width')=='1280' and v.get('height')=='720' and v.get('aria-label'),(path,'video size or accessible label')
        assert (dist/v['poster'].lstrip('/')).is_file(),(path,'poster')
        media=[src for src in page.sources if src.get('type')=='video/mp4']
        assert len(media)==1 and (dist/media[0]['src'].lstrip('/')).is_file(),(path,'video source')
        assert len(page.tracks)==1 and page.tracks[0].get('kind')=='captions' and page.tracks[0].get('srclang')=='en',(path,'caption track')
        vtt=(dist/page.tracks[0]['src'].lstrip('/')).read_text()
        assert vtt.startswith('WEBVTT') and '-->' in vtt,(path,'caption contents')
    print('PASS',path)
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
urls={el.text for el in ET.parse(dist/'sitemap.xml').findall('.//s:loc',ns)}
assert urls=={origin+p for p in paths if p not in drafts},urls
assert 'Sitemap: '+origin+'/sitemap.xml' in (dist/'robots.txt').read_text()
print('PASS sitemap, robots, metadata, structured-data JSON, static links, editor preset IDs, tutorial media and captions')
