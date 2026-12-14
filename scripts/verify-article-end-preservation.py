import pathlib,json,re,hashlib,datetime
from lxml import html
from urllib.parse import urljoin,urlsplit,unquote
import argparse,sys
if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8')
cli=argparse.ArgumentParser(description='Read-only independent article-ending preservation verifier. Requires lxml.')
cli.add_argument('--oracle',required=True,type=pathlib.Path)
cli.add_argument('--candidate',required=True,type=pathlib.Path)
cli.add_argument('--assets-source',type=pathlib.Path,help='Optional source assets used by the isolated review server')
cli.add_argument('--output',required=True,type=pathlib.Path)
args=cli.parse_args();C=args.candidate.resolve()
def reverse_column_reader_additions(source, kind):
 pairs=json.loads((__import__("pathlib").Path(__file__).resolve().parent.parent/'.github/article-components/column-reader-controls-reversible.json').read_text(encoding='utf-8'))[kind]
 for old,new in reversed(pairs):
  if source.count(new)!=1:raise ValueError('Unexpected approved column reader additions: '+kind)
  source=source.replace(new,old,1)
 return source

def asset_path(path):
 target=C/path
 if target.is_file() or not args.assets_source:return target
 if not str(path).startswith('assets/'):raise ValueError('Only assets may use source fallback')
 base=args.assets_source.resolve();fallback=(base/path).resolve()
 if not fallback.is_relative_to(base):raise ValueError('Asset escapes source')
 return fallback
if args.output.resolve()==args.oracle.resolve() or args.output.resolve().is_relative_to(C):raise SystemExit('Output must not overwrite the oracle or candidate tree')
a=json.loads(args.oracle.read_text(encoding='utf-8'));rows=[];errors=[];total=0;nav=0;votes={'ja':0,'en':0};hashes={}
english_feedback=set(json.loads((pathlib.Path(__file__).resolve().parent.parent/'.github/article-components/integration.json').read_text(encoding='utf-8'))['englishFeedbackRoutes'])
approved_batch_three_paths=('en/articles/electromagnetic-contactor-vs-switch.html', 'en/articles/relay-basic.html', 'en/articles/relay-socket-basic.html', 'en/articles/thermal-relay-basic.html', 'en/articles/timer-relay-basic.html')
if not set(approved_batch_three_paths)<=english_feedback:raise ValueError("Approved B03 vote paths missing")
approved_batch_four_paths=('en/articles/pilot-lamp-basic.html', 'en/articles/push-button-switch-basic.html', 'en/articles/selector-switch-basic.html', 'en/articles/self-hold-circuit.html', 'en/articles/terminal-block-jumper-basic.html')
if not set(approved_batch_four_paths)<=english_feedback or set(approved_batch_four_paths)&set(approved_batch_three_paths):raise ValueError("Approved B04 vote scope mismatch")
approved_batch_five_paths=('en/articles/forward-reverse-circuit-basic.html', 'en/articles/gxw3-timer-ton-toff-retentive.html', 'en/articles/pressure-gauge-basic.html', 'en/articles/reed-switch-basic.html', 'en/articles/signal-tower-light-basic.html')
if not set(approved_batch_five_paths)<=english_feedback or set(approved_batch_five_paths)&(set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError("Approved B05 vote scope mismatch")
approved_batch_six_paths=('en/articles/control-panel-cooling-fan-basic.html', 'en/articles/encoder-basic.html', 'en/articles/interlock-basic.html', 'en/articles/pressure-switch-basic.html', 'en/articles/star-delta-start-basic.html')
if not set(approved_batch_six_paths)<=english_feedback or set(approved_batch_six_paths)&(set(approved_batch_five_paths)|set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError("Approved B06 vote scope mismatch")
approved_batch_seven_paths=('en/articles/circuit-protector-basic.html', 'en/articles/control-transformer-basic.html', 'en/articles/current-transformer-basic.html', 'en/articles/earth-leakage-breaker-basic.html', 'en/articles/no-fuse-breaker-basic.html')
if not set(approved_batch_seven_paths)<=english_feedback or set(approved_batch_seven_paths)&(set(approved_batch_six_paths)|set(approved_batch_five_paths)|set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError('Approved B07 vote scope mismatch')
approved_batch_eight_paths=('en/articles/air-cylinder-basic.html', 'en/articles/air-filter-regulator-lubricator-basic.html', 'en/articles/air-valve-basic.html', 'en/articles/speed-controller-basic.html', 'en/articles/vacuum-ejector-basic.html')
if not set(approved_batch_eight_paths)<=english_feedback or set(approved_batch_eight_paths)&(set(approved_batch_seven_paths)|set(approved_batch_six_paths)|set(approved_batch_five_paths)|set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError('Approved B08 vote scope mismatch')
approved_batch_nine_paths=('en/articles/air-regulator-basic.html', 'en/articles/air-tube-fitting-basic.html', 'en/articles/pneumatic-silencer-basic.html', 'en/articles/solenoid-valve-manual-override-basic.html', 'en/articles/vacuum-switch-basic.html')
if not set(approved_batch_nine_paths)<=english_feedback or set(approved_batch_nine_paths)&(set(approved_batch_eight_paths)|set(approved_batch_seven_paths)|set(approved_batch_six_paths)|set(approved_batch_five_paths)|set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError('Approved B09 vote scope mismatch')
approved_batch_ten_paths=('en/articles/analog-output-basic.html', 'en/articles/float-switch-basic.html', 'en/articles/flow-switch-basic.html', 'en/articles/pressure-switch-vs-gauge-basic.html', 'en/articles/temperature-sensor-basic.html')
if not set(approved_batch_ten_paths)<=english_feedback or set(approved_batch_ten_paths)&(set(approved_batch_nine_paths)|set(approved_batch_eight_paths)|set(approved_batch_seven_paths)|set(approved_batch_six_paths)|set(approved_batch_five_paths)|set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError('Approved B10 vote scope mismatch')
approved_batch_eleven_paths=('en/articles/din-rail-basic.html', 'en/articles/power-signal-wiring-separation-basic.html', 'en/articles/terminal-block-basic.html', 'en/articles/wire-number-marker-basic.html', 'en/articles/wiring-duct-basic.html')
if not set(approved_batch_eleven_paths)<=english_feedback or set(approved_batch_eleven_paths)&(set(approved_batch_ten_paths)|set(approved_batch_nine_paths)|set(approved_batch_eight_paths)|set(approved_batch_seven_paths)|set(approved_batch_six_paths)|set(approved_batch_five_paths)|set(approved_batch_four_paths)|set(approved_batch_three_paths)):raise ValueError('Approved B11 vote scope mismatch')
def has(e,k):return k in e.get('class','').split()
def norm(s):return re.sub(r'\s+','',s or '')
def resolve(p,u):return unquote(urlsplit(urljoin('https://denkicontrol.com/'+p,u)).path).lstrip('/')
def check(ok,p,kind,**details):
 if not ok:errors.append({'path':p,'check':kind,**details})
for page in a['pages']:
 p=page['path'];content=(C/p).read_bytes();hashes[p]=hashlib.sha256(content).hexdigest();t=html.fromstring(content)
 # Explicit UTF-8 parsing avoids libxml inferring a legacy encoding for malformed/head-minified pages.
 t=html.fromstring(content.decode('utf-8'))
 grids=[e for e in t.iter() if isinstance(e.tag,str) and has(e,'article-end-related-grid')];check(len(grids)==1,p,'grid-count',actual=len(grids))
 if len(grids)!=1:continue
 g=grids[0];children=[c for c in g if isinstance(c.tag,str)];check(len(children)==len(page['cards']),p,'all-card-count',expected=len(page['cards']),actual=len(children))
 for old,new in zip(page['cards'],children):
  i=old['index'];check(new.tag=='a',p,'card-tag',index=i);check(new.get('href')==old['href'],p,'href-order',index=i,expected=old['href'],actual=new.get('href'))
  check(norm(new.text_content())==norm(old['text']),p,'text-order',index=i,expected=old['text'],actual=' '.join(new.text_content().split()))
  check({k:v for k,v in new.attrib.items() if k!='class'}=={k:v for k,v in old['attributes'].items() if k!='class'},p,'anchor-attributes',index=i)
  if old['kind']=='navigation':
   nav+=1;check(new.get('class')==old['class'],p,'navigation-class',index=i);check(not new.xpath('.//img'),p,'navigation-image-added',index=i);continue
  total+=1;check(has(new,'article-end-related-card'),p,'compact-class',index=i)
  imgs=new.xpath('.//img');media=[x for x in new.iterdescendants() if isinstance(x.tag,str) and has(x,'article-end-related-media')]
  check(len(imgs)==1 and len(media)==1,p,'image-media-count',index=i,images=len(imgs),media=len(media))
  check(not [x for x in new.iterdescendants() if isinstance(x.tag,str) and (has(x,'related-card-thumb') or has(x,'related-card-media'))],p,'legacy-image-wrapper',index=i)
  if len(imgs)==1:
   im=imgs[0];check(resolve(p,im.get('src'))==old['ogpPath'],p,'target-ogp',index=i,expected=old['ogpPath'],actual=im.get('src'))
   check(im.get('loading')=='lazy',p,'lazy-image',index=i)
   check(im.get('alt')==old['ogpTitle'],p,'target-ogp-alt',index=i)
   check(asset_path(old['ogpPath']).is_file(),p,'ogp-candidate-file',index=i)
  titles=new.xpath('.//h3|.//strong');check([x.tag for x in titles]==old['titleTags'],p,'title-tag-types',index=i);check([norm(x.text_content()) for x in titles]==[norm(html.fromstring(x).text_content()) for x in old['titleHtml']],p,'title-tags-text-order',index=i)
 fs=t.xpath('//*[@id="articleFeedbackCard"]');expected=int(page['language']=='ja' or p in english_feedback);votes[page['language']]+=len(fs);check(len(fs)==expected,p,'feedback-count',actual=len(fs),expected=expected)
 block=next((x for x in g.iterancestors() if x.tag=='section' or has(x,'section-card') or has(x,'article-card')),None)
 outside=[{'href':x.get('href'),'text':' '.join(x.text_content().split())} for x in block.xpath('.//a[@href]') if not any(y is g for y in x.iterancestors())] if block is not None else []
 check([{'href':x['href'],'text':norm(x['text'])} for x in outside]==[{'href':x['href'],'text':norm(x['text'])} for x in page['outsideGridArticleLinks']],p,'outside-grid-links')
 if expected and len(fs)==1:
  f=fs[0];check(f.getnext() is block,p,'feedback-immediate-sibling');check(f.getparent() is block.getparent(),p,'feedback-column')
  check(not f.xpath('ancestor::aside'),p,'feedback-outside-aside');check(f.xpath('.//button/@data-feedback-vote')==['helpful','not_helpful'],p,'feedback-votes');check(len(t.xpath('//*[@id="articleFeedbackStatus"]'))==1,p,'feedback-status-unique');check(len(t.xpath('//*[@id="articleFeedbackTitle"]'))==1,p,'feedback-title-unique')
 check(not t.xpath('//body/@data-article-slug'),p,'unexpected-slug-override')
 check(t.xpath('//script[contains(@src,"article-feedback.js") and not(@data-integration-added="english-feedback")]/@src')==page['feedbackScripts'],p,'explicit-feedback-script-preserved')
 cache_key='20261208-en-all'
 check(t.xpath('//script[@data-integration-added="english-feedback"]/@src')==(['/assets/js/article-feedback.js?v='+cache_key] if p in english_feedback else []),p,'localized-feedback-loader-scope')
 check(t.xpath('//script[contains(@src,"site-search.js") and not(@data-integration-added="search")]/@src')==page['searchScripts'],p,'feedback-loader-preserved')
 added=t.xpath('//script[@data-integration-added="search"]/@src')
 check(added==(['/assets/js/site-search.js'] if p=='articles/fa-engineer-skill-map-career.html' and not page['searchScripts'] else []),p,'explicit-missing-search-loader-exception')
 if expected:check(len(t.xpath('//link[contains(@href,"article-end-feedback.css")]'))==1,p,'feedback-css')
 rows.append({'path':p,'cards':len(children),'feedback':len(fs),'candidateSha256':hashes[p]})
assets={}
for target,expectedHash in a['expectedAssetsSha256Lf'].items():
 raw=asset_path(target).read_text(encoding='utf-8')
 if target=='assets/js/article-feedback.js':
  raw=reverse_column_reader_additions(raw,'readerPairs')
  approved_batch_two=''.join("    '/"+p+"',\n" for p in ['en/articles/analog-input-basic.html', 'en/articles/dc24v-power-supply-basic.html', 'en/articles/limit-switch-basic.html', 'en/articles/limit-switch-troubleshooting-basic.html', 'en/articles/no-nc-basic.html'])
  anchor="    '/en/articles/input-output-basic.html',\n"
  approved_batch_three=''.join("    '/"+p+"',\n" for p in approved_batch_three_paths)
  approved_batch_four=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_four_paths)
  approved_batch_five=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_five_paths)
  approved_batch_six=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_six_paths)
  approved_batch_seven=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_seven_paths)
  approved_batch_eight=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_eight_paths)
  approved_batch_nine=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_nine_paths)
  approved_batch_ten=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_ten_paths)
  approved_batch_eleven=''.join("    '/"+p+"',"+chr(10) for p in approved_batch_eleven_paths)
  exact_extension=approved_batch_eleven+approved_batch_ten+approved_batch_nine+approved_batch_eight+approved_batch_seven+approved_batch_six+approved_batch_five+approved_batch_four+approved_batch_three+approved_batch_two+anchor
  check(raw.count(exact_extension)==1,target,'approved-english-vote-scope')
  previous=set(json.loads((pathlib.Path(__file__).resolve().parent.parent/'.github/article-components/integration.json').read_text(encoding='utf-8'))['englishRefreshB01'])
  b12_layout_routes=set(['en/articles/control-panel-grounding-basic.html', 'en/articles/noise-filter-basic.html', 'en/articles/panel-heater-basic.html', 'en/articles/shielded-cable-basic.html', 'en/articles/surge-protection-basic.html'])
  check(b12_layout_routes<=previous and len(b12_layout_routes)==5,target,'b12-layout-routes')
  previous-=b12_layout_routes
  b13_layout_routes=set(["en/articles/air-breaker-basic.html","en/articles/dc24v-power-troubleshooting-basic.html","en/articles/fuse-holder-basic.html","en/articles/motor-breaker-basic.html","en/articles/ssr-basic.html"])
  check(b13_layout_routes<=previous and len(b13_layout_routes)==5 and not (b12_layout_routes & b13_layout_routes),target,'b13-layout-routes')
  previous-=b13_layout_routes
  b14_layout_routes=set(["en/articles/control-panel-label-basic.html","en/articles/control-panel-light-basic.html","en/articles/control-panel-outlet-basic.html","en/articles/control-panel-wire-color-basic.html","en/articles/lamp-indicator-circuit-basic.html"])
  check(b14_layout_routes<=previous and len(b14_layout_routes)==5,target,'b14-layout-routes')
  previous-=b14_layout_routes
  b15_layout_routes=set(["en/articles/alarm-hold-circuit-basic.html", "en/articles/flicker-circuit-basic.html", "en/articles/one-shot-circuit-basic.html", "en/articles/reset-circuit-basic.html", "en/articles/timer-circuit-basic.html"])
  check(b15_layout_routes<=previous and len(b15_layout_routes)==5,target,"b15-layout-routes")
  previous-=b15_layout_routes
  b16_layout_routes=set(["en/articles/counter-circuit-basic.html", "en/articles/jog-operation-circuit-basic.html", "en/articles/manual-auto-selector-circuit-basic.html", "en/articles/start-stop-circuit-basic.html", "en/articles/upper-lower-limit-circuit-basic.html"])
  check(b16_layout_routes<=previous and len(b16_layout_routes)==5,target,"b16-layout-routes")
  previous-=b16_layout_routes
  b17_layout_routes=set(["en/articles/a-contact-b-contact-basic.html", "en/articles/ladder-reading.html", "en/articles/plc-basic.html", "en/articles/plc-io-unit-basic.html", "en/articles/sensor-basic.html"])
  check(b17_layout_routes<=previous and len(b17_layout_routes)==5,target,"b17-layout-routes")
  previous-=b17_layout_routes
  b18_layout_routes=set(["en/articles/dc-motor-control-basic.html", "en/articles/iai-robocylinder-basic.html", "en/articles/inverter-basic.html", "en/articles/magnetic-switch-basic.html", "en/articles/servo-motor-basic.html"])
  check(b18_layout_routes<=previous and len(b18_layout_routes)==5,target,"b18-layout-routes")
  previous-=b18_layout_routes
  b19_layout_routes=set(["en/articles/alternate-operation-circuit-basic.html", "en/articles/buzzer-circuit-basic.html", "en/articles/delayed-start-circuit-basic.html", "en/articles/home-return-circuit-basic.html", "en/articles/while-pressed-circuit-basic.html"])
  check(b19_layout_routes<=previous and len(b19_layout_routes)==5,target,"b19-layout-routes")
  previous-=b19_layout_routes
  b20_layout_routes=set(["en/articles/gxw3-comparison-instruction-basic.html", "en/articles/gxw3-counter-up-down-reset.html", "en/articles/gxw3-mov-instruction-basic.html", "en/articles/gxw3-one-shot-rise-fall-detection.html", "en/articles/gxw3-out-set-rst-coil-usage.html"])
  check(b20_layout_routes<=previous and len(b20_layout_routes)==5,target,"b20-layout-routes")
  previous-=b20_layout_routes
  b21_layout_routes=set(["en/articles/emergency-stop-switch-basic.html", "en/articles/light-curtain-basic.html", "en/articles/safety-door-switch-interlock-basic.html", "en/articles/safety-relay-control-basic.html", "en/articles/sto-basic.html"])
  check(b21_layout_routes<=previous and len(b21_layout_routes)==5,target,"b21-layout-routes")
  previous-=b21_layout_routes
  added=sorted(english_feedback-previous)
  old_tail="    '/en/articles/proximity-sensor-basic.html'"
  new_tail=old_tail+',\n'+',\n'.join("    '/"+p+"'" for p in added)
  check(len(added)==56 and raw.count(new_tail)==1,target,'approved-public-english-vote-extension')
  raw=raw.replace(new_tail,old_tail,1).replace(exact_extension,anchor,1)
 assets[target]=hashlib.sha256(raw.encode()).hexdigest()==expectedHash;check(assets[target],target,'accepted-asset-content')
expected=a['expectedCounts']
check(len(rows)==expected['pages'],'candidate','total-pages')
check(total==expected['articleCards'],'candidate','total-article-cards')
check(nav==expected['navigationCards'],'candidate','total-navigation-cards')
check(votes=={**expected['feedback'],'en':len(english_feedback)},'candidate','total-feedback')
actualPaths={p.relative_to(C).as_posix() for folder in ['articles','en/articles'] for p in (C/folder).glob('*.html')}
check(actualPaths=={p['path'] for p in a['pages']},'candidate','article-path-set')
stable=all(hashlib.sha256((C/p).read_bytes()).hexdigest()==h for p,h in hashes.items());check(stable,'candidate','input-stable-during-check')
result={'checkedAtUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'baseline':a['baseline'],'candidate':str(C),'pages':len(rows),'articleCards':total,'navigationCards':nav,'feedback':votes,'acceptedAssetsMatch':assets,'stableInput':stable,'errors':errors,'pageHashes':rows,'scope':'Independent static comparison only; browser/runtime and backend E2E not covered'}
args.output.parent.mkdir(parents=True,exist_ok=True)
args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in result.items() if k!='pageHashes'},ensure_ascii=False,indent=2))

raise SystemExit(1 if errors else 0)
