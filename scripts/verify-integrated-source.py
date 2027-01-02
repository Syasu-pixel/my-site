import json,re,sys,hashlib,collections,csv,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent;PKG=ROOT/'.github/article-components'
sys.path.insert(0,str(PKG/'sidebar'));from html_spans import Parser,text
def read(p):return p.read_bytes().decode('utf-8')
def digest(s):return hashlib.sha256(s.encode()).hexdigest()
def column_reader_pairs(kind):
 return json.loads(read(PKG/'column-reader-controls-reversible.json'))[kind]

def apply_column_reader_reversal(source, kind, pairs):
 for old,new in reversed(pairs):
  if source.count(new)!=1:raise ValueError('Unexpected approved column reader additions: '+kind)
  source=source.replace(new,old,1)
 return source

def reverse_column_reader_additions(source, kind):
 return apply_column_reader_reversal(source,kind,column_reader_pairs(kind))

def b02_admin_mapping_pair(pairs):
 # #2169 adds five routes to one prior reviewed six-route map; neither
 # the independent mobile vote proof nor the older six-route proof is relaxed.
 if len(pairs)!=2:raise ValueError('Unexpected column admin reversal pair count')
 prior,current=pairs[0]
 if digest(current)!='24ee2e06e857254a0e78d9fc19986a3ad2feab64d86ffdb2d3349d8cdcaec841':
  raise ValueError('B02 column admin map differs from approved mapping')
 prefix='    const approvedColumnFeedback=Object.freeze('
 lines=current.splitlines(keepends=True)
 anchors=[i for i,line in enumerate(lines) if line.startswith(prefix)]
 if len(anchors)!=1:raise ValueError('Expected one B02 column admin map')
 i=anchors[0];line=lines[i]
 if not line.endswith(');\n'):raise ValueError('Unexpected B02 column admin map framing')
 entries=json.loads(line[len(prefix):-3])
 added=('column-why-bundled-extension-cord-heats','column-why-doorknob-static-in-winter',
        'column-why-led-bulbs-use-fewer-watts','column-why-outlet-slots-differ','column-why-washing-machine-needs-earth')
 if len(entries)!=11 or tuple(entries)[-5:]!=added:raise ValueError('B02 admin paths differ from exact approved group')
 for slug in added:del entries[slug]
 lines[i]=prefix+json.dumps(entries,ensure_ascii=False,separators=(',',':'))+');\n'
 previous=''.join(lines)
 if digest(previous)!='bdc568eeb2c50f077f1d9674ea3370d98862e110a278e918569350e81a4fdfc5':
  raise ValueError('B02 mapping reversal does not restore the prior six-column mapping')
 return previous,current

def reverse_modelike_navigation(page, source):
 # Restore only the two Modelike anchors next to the existing affiliate links.
 # Both the complete new and original page must match before the older checks.
 hashes={
  'admin/cases.html':('0d5d7245137aea19b1cdddb5f61de7fc610296096c4f3fc633b2f694a775a299', '9e50a796e588e8b7896850139998459e9cc4b8a5c7056ebf78823bbaa60b1aa9'),
  'admin/index.html':('8527bb9462427c03cf761f5c74a848207f2a09954d1c17e7910a5695ef74e6f3', '2272d71d896ecaebfe46ad1b1b2aac410d77c037dc66d5896f6772467299ca77'),
 }
 if page not in hashes:return source
 old,new=hashes[page]
 marker='<a href="./modelike.html">モデライク</a>'.encode('utf-8')
 adjacent='<a href="./affiliate.html">アフィリエイト</a>'.encode('utf-8')+marker
 if hashlib.sha256(source).hexdigest()!=new or source.count(marker)!=2 or source.count(adjacent)!=2:
  raise ValueError('Unexpected Modelike navigation: '+page)
 restored=source.replace(marker,b'')
 if hashlib.sha256(restored).hexdigest()!=old:
  raise ValueError('Modelike navigation must restore the exact prior page: '+page)
 return restored

def reverse_software_audit_navigation(page, source):
 # #2270: two exact new navigation links. Restore previous reviewed bytes
 # before all existing historical proofs; do not change the inventory.
 hashes={
  'admin/index.html':('cc1fad29cbe426eab9f2e2534127fff967e7967f231457c9a11e55260d253428','8527bb9462427c03cf761f5c74a848207f2a09954d1c17e7910a5695ef74e6f3'),
  'admin/cases.html':('0b82cf4cca6d448a37373b35d546908f1fd15f9ff6b894a4712e901ffb7c4fef','0d5d7245137aea19b1cdddb5f61de7fc610296096c4f3fc633b2f694a775a299'),
 }
 if page not in hashes:return source
 old,new=hashes[page]
 marker='<a href="./software-audit.html">ソフト監査</a>'.encode('utf-8')
 adjacent='<a href="./members.html">会員管理</a>'.encode('utf-8')+marker
 if hashlib.sha256(source).hexdigest()!=new or source.count(marker)!=2 or source.count(adjacent)!=2:
  raise ValueError('Unexpected software audit admin navigation: '+page)
 restored=source.replace(marker,b'')
 if hashlib.sha256(restored).hexdigest()!=old:
  raise ValueError('Software audit navigation must restore exact prior source: '+page)
 return restored

def reverse_member_admin_navigation(source):
 # Preserve the immutable B11 checks; reverse only the exact reviewed
 # membership link pair and mobile layout before the historical proof.
 prior_sha='1da9bca0ac94a5007ad56bf6b5e790fd02a291bf8b8140989ded2bfd22658b9a'
 candidate_sha='cc1fad29cbe426eab9f2e2534127fff967e7967f231457c9a11e55260d253428'
 marker='<a href="./members.html">会員管理</a>'
 old_css='.mobile-admin-nav{display:flex;position:sticky;top:64px;z-index:9}'
 new_css='.mobile-admin-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));position:sticky;top:64px;z-index:9}.mobile-admin-nav a{text-align:center;min-width:0}'
 if marker not in source and new_css not in source:return source
 if digest(source)!=candidate_sha or source.count(marker)!=2 or source.count(new_css)!=1:
  raise ValueError('Unexpected member admin navigation source')
 restored=source.replace(marker,'').replace(new_css,old_css,1)
 if digest(restored)!=prior_sha:raise ValueError('Member admin navigation must restore the exact prior source')
 return restored

def reverse_column_admin_with_b13(source):
 pairs=column_reader_pairs('b13AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B13 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='8eaef38675fa32d50cea893e84be1212ad6f6f320b8cf68d6fddc6ade5e72d28' or digest(after)!='d806f9ff5ae30e0425bb274fd6313017a491978a684beee18b30992dd85bcae8':raise ValueError('Unreviewed B13 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='1da9bca0ac94a5007ad56bf6b5e790fd02a291bf8b8140989ded2bfd22658b9a':raise ValueError('Unexpected B13 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='6c2adf888eee8b00fb5d934c6f72b1b8c1f64ceb6529a326ec35e5ccce835a50':raise ValueError('B13 candidate must restore complete B12 admin')
 return restored

def reverse_column_admin_with_b12(source):
 pairs=column_reader_pairs('b12AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B12 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='68c376f52f205f03ace8c8331220b75c57e8a1426d1b85bd99729ecab636ec12' or digest(after)!='8eaef38675fa32d50cea893e84be1212ad6f6f320b8cf68d6fddc6ade5e72d28':raise ValueError('Unreviewed B12 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='6c2adf888eee8b00fb5d934c6f72b1b8c1f64ceb6529a326ec35e5ccce835a50':raise ValueError('Unexpected B12 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='f8d658c4d9716a5c89bea5b9014dfaeae53bf95201294fec4f212fcbd1e70eb6':raise ValueError('B12 candidate must restore complete B11 admin')
 return restored

def reverse_column_admin_with_b11(source):
 pairs=column_reader_pairs('b11AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B11 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='7c3be9597e0714f9e3cbacfae3413f4ab413bbd55593143cb620cc5bf9d22669' or digest(after)!='68c376f52f205f03ace8c8331220b75c57e8a1426d1b85bd99729ecab636ec12':raise ValueError('Unreviewed B11 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='f8d658c4d9716a5c89bea5b9014dfaeae53bf95201294fec4f212fcbd1e70eb6':raise ValueError('Unexpected B11 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='3e4b31a14211af870f1a49e81d4f172ef6e58552ea81efa51a101d7fb6206a43':raise ValueError('B11 candidate must restore complete B10 admin')
 return restored

def reverse_column_admin_with_b10(source):
 pairs=column_reader_pairs('b10AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B10 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='9e19afbdf4d68e017bd8fc210d7f6bc1c0386de0c52d1805ce7e4cdc2128b86d' or digest(after)!='7c3be9597e0714f9e3cbacfae3413f4ab413bbd55593143cb620cc5bf9d22669':raise ValueError('Unreviewed B10 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='3e4b31a14211af870f1a49e81d4f172ef6e58552ea81efa51a101d7fb6206a43':raise ValueError('Unexpected B10 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='15bc420f187dc343a537673046f3da94956f2804bb29c96ba13c7dfa159c6f79':raise ValueError('B10 candidate must restore complete B09 admin')
 return restored

def reverse_column_admin_with_b09(source):
 pairs=column_reader_pairs('b09AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B09 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='54dcc09ce07f10eb65d7514b2c2987a5be0480f843e13207e12d13b8e55cefa4' or digest(after)!='9e19afbdf4d68e017bd8fc210d7f6bc1c0386de0c52d1805ce7e4cdc2128b86d':raise ValueError('Unreviewed B09 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='15bc420f187dc343a537673046f3da94956f2804bb29c96ba13c7dfa159c6f79':raise ValueError('Unexpected B09 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='f4609fe0a1b55c2099951ec5b8977ba7189ef7cfce3a787edd9daaf8efbd1a8e':raise ValueError('B09 candidate must restore complete B08 admin')
 return restored

def reverse_column_admin_with_b08(source):
 pairs=column_reader_pairs('b08AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B08 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='96b82ae8c51a8b3f157d70cf81f79e830029f474e26203742437ea432977b271' or digest(after)!='54dcc09ce07f10eb65d7514b2c2987a5be0480f843e13207e12d13b8e55cefa4':raise ValueError('Unreviewed B08 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='f4609fe0a1b55c2099951ec5b8977ba7189ef7cfce3a787edd9daaf8efbd1a8e':raise ValueError('Unexpected B08 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='98c6caabb267e5984b6dbcf53979fa45d5ee4954cd399ea7f5397162ab22b145':raise ValueError('B08 candidate must restore complete B07 admin')
 return restored

def reverse_column_admin_with_b07(source):
 pairs=column_reader_pairs('b07AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B07 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='23bf9758520df53995c5cc47ba5274428c15b4dcf6e9e26e13f5fd9439609336' or digest(after)!='96b82ae8c51a8b3f157d70cf81f79e830029f474e26203742437ea432977b271':raise ValueError('Unreviewed B07 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='fffa15167699368c67881984c05933c9c4fad1a421a1cc0f50c98a62638d1f8d':raise ValueError('Unexpected B07 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='ef823ab85edddc23ad0b0f04825f58d3113425b9ab4431b07b55ae9102289f1c':raise ValueError('B07 candidate must restore complete B06 admin')
 return restored

def reverse_column_admin_with_b06(source):
 pairs=column_reader_pairs('b06AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B06 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='45afc137cdcb17e754518742dc0783691bef32886f290966de46a7d3841c8e19' or digest(after)!='23bf9758520df53995c5cc47ba5274428c15b4dcf6e9e26e13f5fd9439609336':raise ValueError('Unreviewed B06 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='ef823ab85edddc23ad0b0f04825f58d3113425b9ab4431b07b55ae9102289f1c':raise ValueError('Unexpected B06 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='6f52061f5b0cea671bd0ac31f5728d5764501354e85b611e1c21907b8f351113':raise ValueError('B06 candidate must restore complete B05 admin')
 return restored

def reverse_column_admin_with_b05(source):
 pairs=column_reader_pairs('b05AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B05 candidate admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='a1b52c045913cdee917510ec5570d5161d22edd47dd54a17011f3690f2ac1a02' or digest(after)!='45afc137cdcb17e754518742dc0783691bef32886f290966de46a7d3841c8e19':raise ValueError('Unreviewed B05 candidate mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='6f52061f5b0cea671bd0ac31f5728d5764501354e85b611e1c21907b8f351113':raise ValueError('Unexpected B05 candidate admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='a24bf144ad804fd6ca7fae54fa14c0b940db2c1e732bc4d13d33d4ce5c5e1a69':raise ValueError('B05 candidate must restore complete B04 admin')
 return restored

def reverse_column_admin_with_b04(source):
 pairs=column_reader_pairs('b04AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B04 admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='11759a1446ed255777e9daf7ee4e17a3b51017c51e49866eaf68677235f9a08f' or digest(after)!='a1b52c045913cdee917510ec5570d5161d22edd47dd54a17011f3690f2ac1a02':raise ValueError('Unreviewed B04 mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='a24bf144ad804fd6ca7fae54fa14c0b940db2c1e732bc4d13d33d4ce5c5e1a69':raise ValueError('Unexpected B04 admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='00970e3967ee9c2b7d3a8d60d9d869499a645f1c1532416f032d28f059d63ee3':raise ValueError('B04 must restore the prior complete admin source')
 return restored

def reverse_column_admin_with_b03(source):
 pairs=column_reader_pairs('b03AdminPairs')
 if len(pairs)!=1:raise ValueError('Expected exactly one B03 admin mapping pair')
 before,after=pairs[0]
 if digest(before)!='2344f4bc56eba5fa4107b753546fb4abe9607630f5f06d7ec8ab8fca5cd8411e' or digest(after)!='11759a1446ed255777e9daf7ee4e17a3b51017c51e49866eaf68677235f9a08f':raise ValueError('Unreviewed B03 mapping')
 if after not in source:return source
 if source.count(after)!=1 or digest(source)!='00970e3967ee9c2b7d3a8d60d9d869499a645f1c1532416f032d28f059d63ee3':raise ValueError('Unexpected B03 admin source')
 restored=source.replace(after,before,1)
 if digest(restored)!='afd30e49a4a362dee3187f39c311db3f7388a12a6292f7ca119e64be971b47be':raise ValueError('B03 must restore the prior complete admin source')
 return restored

def reverse_column_admin_with_b02(source):
 pairs=column_reader_pairs('adminPairs')
 older,latest=b02_admin_mapping_pair(pairs)
 # With or without B02, enforce the prior whole-page mobile SHA before
 # removing the mobile markup. A B02 source must match both whole-page hashes.
 if latest in source:
  if source.count(latest)!=1 or digest(source)!='afd30e49a4a362dee3187f39c311db3f7388a12a6292f7ca119e64be971b47be':
   raise ValueError('B02 admin vote source differs from reviewed mapping-only change')
  source=source.replace(latest,older,1)
  if digest(source)!='41b33e855d5c858332df90fb68ad4408443a04d3c4b14115241d9095362cee2a':
   raise ValueError('B02 admin reversal does not restore prior mobile vote source')
 source=reverse_admin_latest_vote(source)
 return apply_column_reader_reversal(source,'adminPairs',[(pairs[0][0],older),pairs[1]])

def reverse_admin_latest_vote(source):
 # #2165 is a display-only transition. Validate exact reviewed bytes in both
 # directions, then still require the older independent inventory below.
 proof=json.loads(read(PKG/'admin-latest-vote-reversible.json'))
 if proof['path']!='admin/index.html' or digest(source)!=proof['headSha256']:
  raise ValueError('Latest admin vote source differs from the reviewed change')
 for old,new in reversed(proof['pairs']):
  if not new or source.count(new)!=1:
   raise ValueError('Unexpected latest admin vote markup')
  source=source.replace(new,old,1)
 if digest(source)!=proof['baseSha256']:
  raise ValueError('Latest admin vote reversal does not restore the prior source')
 return source

def verify_admin_mobile_navigation(page, source, prior_blob):
 # Restore only the exact adopted admin links for the immutable page check.
 # Normalize the exact inbox menu and loader. Restore every original byte before hashing below.
 inbox_loader=b'<script type="module" src="./inquiries.mjs"></script>'
 inbox_link='<a href="./inquiries.html">お問い合わせ受信</a>'.encode('utf-8')
 if inbox_loader in source or inbox_link in source:
  if source.count(inbox_loader)!=1 or source.count(inbox_link)!=2 or inbox_loader+b'</body>' not in source:
   raise ValueError('Inquiry inbox menu or final loader missing or repeated: '+page)
  source=source.replace(inbox_loader+b'</body>',b'</body>',1)
  if page=='admin/cases.html':
   source=source.replace(inbox_link,'<a class="active" href="./cases.html">案件管理</a>'.encode('utf-8'),1)
   source=source.replace(inbox_link,'<a class="active" aria-current="page" href="./cases.html">案件管理</a>'.encode('utf-8'),1)
  else:
   source=source.replace(inbox_link,'<a href="./cases.html">案件管理</a>'.encode('utf-8'),2)
 # The sixth tab appears on both desktop and mobile.
 pages={'admin/index.html':'./','admin/cases.html':'./cases.html'}
 # PR #2118 adopted one versioned Comments badge loader, only after the health loader.
 # Normalize that exact final addition; still require the original Git blob below.
 badge=b'<script src="./comments-pending-badge.js?v=20261203" defer></script>'
 health=b'<script src="./health-unread.js" defer></script>'
 closing=b'</body>\n</html>'+(b'\n' if page=='admin/index.html' else b'')
 if source.count(badge)==1 and source.endswith(health+badge+closing):
  source=source[:-len(badge+closing)]+closing
 if page=='admin/index.html':
  approved=b'const approvedEnglishFeedback={"en-input-output-basic":{"path":"/en/articles/input-output-basic.html","title":"PLC Inputs and Outputs: What Is the Difference?"},"en-npn-pnp-basic":{"path":"/en/articles/npn-pnp-basic.html","title":"PNP vs NPN Sensor Outputs"},"en-photoelectric-sensor-basic":{"path":"/en/articles/photoelectric-sensor-basic.html","title":"Photoelectric Sensors: Types, Modes and Field Checks"},"en-plc-input-troubleshooting-basic":{"path":"/en/articles/plc-input-troubleshooting-basic.html","title":"PLC Input Troubleshooting: From the Sensor to the Monitor"},"en-proximity-sensor-basic":{"path":"/en/articles/proximity-sensor-basic.html","title":"Inductive Proximity Sensors: Targets, Mounting and PLC Signals"}};\n    for(const [slug,entry] of Object.entries(approvedEnglishFeedback))articleNames[slug]=entry.title;\n    const articleHref=(slug)=>{const s=String(slug??\'\');return Object.hasOwn(approvedEnglishFeedback,s)?approvedEnglishFeedback[s].path:/^[a-z0-9-]+$/.test(s)&&s!==\'tester\'?(\'../articles/\'+s+\'.html\'):\'\';};'
  # PR #2153 adopts this exact route correction, with no change to the immutable baseline.
  corrected=b"const articleHref=(slug)=>{\n      const s=String(slug??'');\n      if(Object.hasOwn(approvedEnglishFeedback,s))return approvedEnglishFeedback[s].path;\n      // The shared English vote card saves en-{filename}; don't fall through to Japanese.\n      if(s.startsWith('en-')){\n        const articleSlug=s.slice(3);\n        return /^[a-z0-9][a-z0-9-]{0,116}$/.test(articleSlug)?('/en/articles/'+articleSlug+'.html'):'';\n      }\n      return /^[a-z0-9-]+$/.test(s)&&s!=='tester'?('../articles/'+s+'.html'):'';\n    };"
  previous=b"const articleHref=(slug)=>{const s=String(slug??'');return Object.hasOwn(approvedEnglishFeedback,s)?approvedEnglishFeedback[s].path:/^[a-z0-9-]+$/.test(s)&&s!=='tester'?('../articles/'+s+'.html'):'';};"
  if source.count(corrected)==1:source=source.replace(corrected,previous,1)
  if source.count(approved)!=1:raise ValueError('Approved English feedback links missing or repeated')
  source=source.replace(approved,b"const articleHref=(slug)=>{const s=String(slug??'');return /^[a-z0-9-]+$/.test(s)&&s!=='tester'?('../articles/'+s+'.html'):'';};",1)
 active=pages[page]
 links=(('./','記事評価'),('./cases.html','案件管理'),('./search.html','検索分析'),('./articles.html','記事管理'),('./health.html','サイト異常'),('./comments.html','コメント管理'))
 def nav(entries,current_attrs):
  return ('<nav class="mobile-admin-nav" aria-label="スマホ管理メニュー">'+
          ''.join('<a'+(current_attrs if href==active else '')+' href="'+href+'">'+label+'</a>' for href,label in entries)+'</nav>').encode('utf-8')
 current=nav(links,' class="active" aria-current="page"')
 prior=nav(links[:3],' class="active"')
 if source.count(current)!=1:raise ValueError('Approved admin mobile nav missing or repeated: '+page)
 original=source.replace(current,prior,1)
 desktop=('        <a href="./health.html">サイト異常</a><a href="./comments.html">コメント管理</a>').encode('utf-8')
 if original.count(desktop)!=1:raise ValueError('Approved desktop comments link missing or repeated: '+page)
 original=original.replace(desktop,('        <a href="./health.html">サイト異常</a>').encode('utf-8'),1)
 restored=hashlib.sha1(b'blob '+str(len(original)).encode()+b'\0'+original).hexdigest()
 if restored!=prior_blob:raise ValueError('Unapproved non-navigation admin change: '+page)
def raw(s,n):return s[n.start:n.end]
def inner(s,n):return s[n.open_end:s.rfind('</'+n.tag,n.start,n.end)]
def end_grid(n):return (n.has('related-grid') or n.has('internal-grid') and n.ancestor(lambda a:a.attrs.get('id') in ['related','related-career'])) and not n.ancestor(lambda a:a.tag=='aside')
def outer_content(s):
 nodes=Parser(s).nodes;ranges=[]
 for n in nodes:
  if n.tag=='header' or n.tag=='aside' or end_grid(n) or n.attrs.get('id')=='articleFeedbackCard':ranges.append((n.start,n.end))
  elif n.tag=='style' and n.attrs.get('data-ui-proposal')=='header':ranges.append((n.start,n.end))
  elif n.tag=='script' and (n.attrs.get('data-ui-proposal')=='header' or n.attrs.get('id')=='dc-toc-data' or n.attrs.get('data-integration-added') in ['search','english-feedback'] or n.attrs.get('data-site-analytics')=='metricool' or n.attrs.get('src') in ['/assets/js/article-toc-v2.js','/assets/js/article-integration-compat.js']):ranges.append((n.start,n.end))
  elif n.tag=='link' and n.attrs.get('href') in ['/assets/css/article-toc-v2.css','/assets/css/article-end-related.css','/assets/css/article-end-feedback.css','/assets/css/article-integration-compat.css']:ranges.append((n.start,n.end))
 ranges=[r for r in ranges if not any(q[0]<=r[0] and q[1]>=r[1] and q!=r for q in ranges)]
 for a,b in sorted(ranges,reverse=True):s=s[:a]+s[b:]
 s=re.sub(r' id="dc-section-\d+"','',s)
 return re.sub(r'>\s+<','><',s).strip()
def seo(s):
 result=[]
 for n in Parser(s).nodes:
  if n.tag=='title':result.append(('title',inner(s,n)))
  elif n.tag=='meta':result.append(('meta',n.attrs))
  elif n.tag=='link' and (n.attrs.get('rel')=='canonical' or 'hreflang' in n.attrs):result.append(('link',n.attrs))
  elif n.tag=='script' and n.attrs.get('type')=='application/ld+json':result.append(('structured-data',inner(s,n)))
 return result
def scripts(s):return [raw(s,n) for n in Parser(s).nodes if n.tag=='script']
def body_links(s):
 return [n.attrs.get('href') for n in Parser(s).nodes if n.tag=='a' and not n.ancestor(lambda a:a.tag in ['header','aside'])]
build=Path(sys.argv[1] if len(sys.argv)>1 else '../integration-build').resolve();config=json.loads(read(PKG/'integration.json'));rows=[]
specs={p['path']:p for f in ['pages.json','additional-pages.json','all-pages.json'] if (PKG/'sidebar'/f).exists() for p in json.loads(read(PKG/'sidebar'/f))['pages']}
targets=config.get('targets',config['representatives']);english_feedback=set(config['englishFeedbackRoutes'])

# Keep the publication copy byte-identical to the reviewed candidate. This
# verifier independently removes only the exact inert component once, when
# both the sitemap and published-shell inventories explicitly allow it.
comment_scope={e.text.strip().removeprefix('https://denkicontrol.com/') for e in ET.parse(ROOT/'sitemap.xml').findall('.//{*}loc') if e.text and re.fullmatch(r'https://denkicontrol\.com/articles/[a-z0-9-]+\.html',e.text.strip())}
comment_registered={p['output'] for p in json.loads(read(ROOT/'.github/site-shells/manifest.json'))['pages']}
comment_offline={p['path'] for p in json.loads(read(ROOT/'assets/data/site-health-unpublished.json'))['unpublished']}
if not comment_scope or comment_scope-comment_registered or comment_scope-set(targets) or comment_scope&comment_offline:
 raise ValueError('Unsafe independent comment scope')
english_scope=json.loads(read(PKG/'comment-english-scope.json'))
all_live_paths={e.text.strip().removeprefix('https://denkicontrol.com/') for e in ET.parse(ROOT/'sitemap.xml').findall('.//{*}loc') if e.text}
if not isinstance(english_scope,list) or len(english_scope)!=10 or english_scope!=sorted(set(english_scope)) or any(not re.fullmatch(r'en/articles/[a-z0-9-]{1,120}\.html',path) for path in english_scope) or set(english_scope)-(all_live_paths & comment_registered & set(targets)) or set(english_scope)&comment_offline:
 raise ValueError('Unsafe approved English comment scope')
english_public_scope=json.loads(read(PKG/'comment-english-public-scope.json'))
if not isinstance(english_public_scope,list) or len(english_public_scope)!=101 or english_public_scope!=sorted(set(english_public_scope)) or any(not re.fullmatch(r'en/articles/[a-z0-9-]{1,120}\.html',path) for path in english_public_scope) or set(english_public_scope)-(all_live_paths & comment_registered & set(targets)) or set(english_public_scope)&(comment_offline|set(english_scope)):
 raise ValueError('Unsafe approved public English comment scope')
comment_scope|=set(english_scope)|set(english_public_scope)
comment_templates={}
comment_marker=re.compile(r'data-(?:dc-article-comments-off|article-comments-slot|article-comments-template)|/assets/article-comments/',re.I)
comment_allowed_tags={'aside','template','section','input','button','h2','h3','div','p','label','textarea','form','a','header','span','small'}
comment_allowed_attrs={'class','data-article-comments-slot','data-article-comments-template','data-comments','id','aria-labelledby','aria-describedby','hidden','type','maxlength','name','required','role','data-public','data-pending','data-mode','data-cancel','method','href'}
comment_presentation_attrs={'span':{'data-comment-count','data-comment-length','aria-hidden'},'section':{'data-own-section'},'label':{'for'},'input':{'placeholder'},'textarea':{'rows','placeholder'}}
for language,suffix,policy in [('ja','','/privacy-policy/#article-comments'),('en','-en','/en/privacy-policy/#article-comments')]:
 comment_markup=read(PKG/('end/comments-readiness'+suffix+'.html'))
 comment_templates[language]=comment_markup+'<link rel="stylesheet" href="/assets/article-comments/comments.css">\n<script type="module" src="/assets/article-comments/entry'+suffix+'.mjs"></script>\n'
 comment_nodes=Parser(comment_markup).nodes
 if (not comment_markup.startswith('<aside hidden data-article-comments-slot><template data-article-comments-template>')
     or not comment_markup.endswith('</section></template></aside>\n')
     or sum(n.tag=='form' and n.attrs.get('method')=='post' and bool(n.ancestor(lambda a:a.tag=='template')) for n in comment_nodes)!=1
     or any(n.tag not in comment_allowed_tags or set(n.attrs)-comment_allowed_attrs-comment_presentation_attrs.get(n.tag,set()) for n in comment_nodes)
     or any(n.tag in {'form','input','textarea','button'} and not n.ancestor(lambda a:a.tag=='template') for n in comment_nodes)
     or [n.attrs.get('href') for n in comment_nodes if n.tag=='a']!=[policy]):
  raise ValueError('Comment controls must remain in a hidden template with only the reviewed policy link')
def strip_checked_comments(page, old, new):
 if comment_marker.search(old):raise ValueError('Unexpected comment component in source: '+page)
 if page not in comment_scope:
  if comment_marker.search(new):raise ValueError('Comment component escaped eligible article scope: '+page)
  return new
 comment_template=comment_templates['en' if page.startswith('en/') else 'ja']
 if page in english_public_scope:
  legacy='src="/assets/article-comments/entry-en.mjs"'; public='src="/assets/article-comments/entry-en-public.mjs"'
  if comment_template.count(legacy)!=1:raise ValueError('Unexpected English mount loader')
  comment_template=comment_template.replace(legacy,public)
 if new.count(comment_template)!=1:raise ValueError('Missing or duplicate exact comment component: '+page)
 i=new.index(comment_template)
 if not re.match(r'<footer\b[^>]*\bclass=["\x27][^"\x27]*\bsite-footer\b',new[i+len(comment_template):],re.I):
  raise ValueError('Unexpected comment component position: '+page)
 clean=new[:i]+new[i+len(comment_template):]
 if comment_marker.search(clean):raise ValueError('Unexpected extra comment component: '+page)
 return clean

for page in targets:
 old=read(ROOT/page);candidate_html=read(build/'candidate'/page);new=strip_checked_comments(page,old,candidate_html);a=Parser(old).nodes;b=Parser(new).nodes;spec=specs[page]
 oldscripts=scripts(old);newscripts=scripts(new)
 asideold=[n for n in a if n.tag=='aside'];asidenew=[n for n in b if n.tag=='aside']
 retained=[raw(old,asideold[0].children[i]) for i in spec['retainedCardOrder']] if asideold else []
 actual=[raw(new,n) for n in asidenew[0].children] if asidenew else []
 row={'path':page,'outsideComponentsEquivalent':outer_content(old)==outer_content(new),'seoExact':seo(old)==seo(new),'bodyAndFooterHrefOrderExact':body_links(old)==body_links(new),'originalScriptsExact':all(x in newscripts for x in oldscripts),'retainedSidebarCardsExact':retained==actual,'sidebarCountPreserved':len(asideold)==len(asidenew),'footerExact':[raw(old,n) for n in a if n.tag=='footer']==[raw(new,n) for n in b if n.tag=='footer'],'feedbackCount':sum(n.attrs.get('id')=='articleFeedbackCard' for n in b),'sourceSha256':digest(old),'candidateSha256':digest(candidate_html)}
 for key in ['outsideComponentsEquivalent','seoExact','bodyAndFooterHrefOrderExact','originalScriptsExact','retainedSidebarCardsExact','sidebarCountPreserved','footerExact']:
  if not row[key]:raise ValueError(page+': '+key)
 if row['feedbackCount']!=int(not page.startswith('en/') or page in english_feedback):raise ValueError('Feedback language/count')
 if 'plc-drilling-line-design-project-' in page and len(asidenew)!=0:raise ValueError('Design series must not acquire sidebar')
 rows.append(row)
service='services/gxworks2-online-support.html';serviceold=read(ROOT/service);servicenew=read(build/'candidate'/service)
if serviceold!=servicenew:raise ValueError('Service exception modified')
service_nodes=Parser(serviceold).nodes
service_result={'path':service,'state':'excluded-service-exception-preserved','byteIdentical':True,'formCount':sum(n.tag=='form' for n in service_nodes),'formControlCount':sum(n.tag in ['input','select','textarea','button'] for n in service_nodes),'scriptsExact':True,'liveSubmissionTested':False}
(build/'preservation.json').write_text(json.dumps({'articles':rows,'serviceException':service_result},ensure_ascii=False,indent=2),encoding='utf-8')
# Reconcile the whole Git tree, including fixed pages. An untested page never becomes "done" by inference.
approved_english_shells={'en/index.html','en/contact/index.html','en/privacy-policy/index.html','en/categories/circuit-basics.html','en/categories/control-basics.html'}
additional_shell_manifest=json.loads(read(ROOT/'.github/site-shells/additional/manifest.json'))
english_shell_manifest=additional_shell_manifest['pages']
home_share_release=additional_shell_manifest.get('homeSharingRelease20261212')
home_share_assets={'index.html':'assets/share/home-share-ja-20261212.jpg','en/index.html':'assets/share/home-share-en-20261212.jpg'}
def normalize_reviewed_home_share(page, source):
 if not home_share_release or page not in home_share_assets:return source
 if home_share_release.get('approval')!='Sentinel_63be51bbd9248191bbf68fdf70e467b2' or {k:v['asset'] for k,v in home_share_release['pages'].items()}!=home_share_assets:
  raise ValueError('Unexpected approved home share scope')
 head, sep, tail=source.partition(b'</head>')
 if not sep:raise ValueError('Missing home head: '+page)
 for field in (b'property="og:image"',b'name="twitter:image"'):
  prefix=b'<meta '+field+b' content="https://denkicontrol.com/'
  replacement=prefix+home_share_assets[page].encode()+b'">'
  if head.count(replacement)!=1:raise ValueError('Unexpected home share metadata: '+page)
  head=head.replace(replacement,prefix+b'assets/images/hero/hero-top.png">')
 return head+sep+tail
approved_english_sources={p['path']:p['sourceSha256'] for p in english_shell_manifest if p['path'] in approved_english_shells}
if set(approved_english_sources)!=approved_english_shells:raise ValueError('Approved English shell sources missing')
# #2166 pattern: restore only the two reviewed navigation additions on each
# historical admin page. Both original inventory checks below remain mandatory.
def reverse_affiliate_navigation(page, source, proof):
 marker='<a href="./affiliate.html">アフィリエイト</a>'.encode('utf-8')
 if source.count(marker)!=2 or hashlib.sha256(source).hexdigest()!=proof['head']:
  raise ValueError('Unexpected affiliate navigation change: '+page)
 before=source.replace(marker,b'')
 if hashlib.sha256(before).hexdigest()!=proof['base']:
  raise ValueError('Affiliate navigation must restore the exact prior page: '+page)
 return before

affiliate_proof=read(PKG/'admin-affiliate-nav-reversible.json')
if digest(affiliate_proof)!='7e55adaece368567b61c26a67cbe3fc7f4694d071a44095cdf18553d8aeb7a5d':
 raise ValueError('Unreviewed affiliate navigation proof')
affiliate_navigation=json.loads(affiliate_proof)
if set(affiliate_navigation)!={'admin/index.html','admin/cases.html'}:
 raise ValueError('Unexpected affiliate navigation scope')

# Restore only these exact, reversible Step 2-A navigation inserts before
# checking the pre-existing home share, column and historical inventory proofs.
clamp_nav={
 "index.html": [
  "b019944a0d16682e448e355e95202efb470dc20293e0d5f54cf74deae62b72df",
  "dd438d3aeb5fdf58b02f4e91a9e78c51bea5bd18df7d8ed82b0d89377f916d46"
 ],
 "categories/tools-guide.html": [
  "c39acc9e99174d1fa2354cd2ff010c63e5cfe1ae38a6de57d0032506fbb959ab",
  "51a9e5863cdef02466c699d3a998be0566f846e19204daa630bf3e938d726337"
 ],
 "categories/comparison-guide.html": [
  "c8332bc91192979a145ecd200134e423d8ce17fec318f66de6e2d85bf5af36c5",
  "979485f4893790dfd2091acb23352f9cbb0a990b21d479de0dfdd7254c3fa59f"
 ]
}
def restore_clamp_navigation(page, source):
 if page not in clamp_nav:return source
 old,new=clamp_nav[page]
 rows=[r for r in json.loads(read(ROOT/'.github/site-shells/additional/reviewed-navigation-deltas.json'))['changes'] if r['path']==page and r['beforeSourceSha256']==old and r['afterSourceSha256']==new]
 if len(rows)!=1 or hashlib.sha256(source).hexdigest()!=new:raise ValueError('Unexpected clamp navigation: '+page)
 r=rows[0];after=r['after'].encode()
 if source.count(after)!=1:raise ValueError('Ambiguous clamp navigation: '+page)
 prior=source.replace(after,r['before'].encode(),1)
 if hashlib.sha256(prior).hexdigest()!=old:raise ValueError('Changed original navigation: '+page)
 return prior

# Reverse only the new tool article's fixed navigation fragments; existing proofs still run.
torque_nav={'index.html': ('dd438d3aeb5fdf58b02f4e91a9e78c51bea5bd18df7d8ed82b0d89377f916d46', '568dfda2001387875b980c5c0b1895d71d0400661a6a304b1c4bbff17b2e4d33'), 'categories/tools-guide.html': ('51a9e5863cdef02466c699d3a998be0566f846e19204daa630bf3e938d726337', '9d0b23a84f5856ebc8a12a08501ad477e570e00d0169d593fbd5cbc1e02e9916'), 'categories/comparison-guide.html': ('979485f4893790dfd2091acb23352f9cbb0a990b21d479de0dfdd7254c3fa59f', 'cd2d02d0349febed43a6f39035fa633a6856b06a332536c38ab5535044ee4f3f')}
def restore_torque_navigation(page,source):
 if page not in torque_nav:return source
 old,new=torque_nav[page]
 rows=[r for r in json.loads(read(ROOT/'.github/site-shells/additional/reviewed-navigation-deltas.json'))['changes'] if r['path']==page and r['beforeSourceSha256']==old and r['afterSourceSha256']==new]
 if len(rows)!=1 or hashlib.sha256(source).hexdigest()!=new:raise ValueError('Unexpected torque navigation: '+page)
 after=rows[0]['after'].encode()
 if source.count(after)!=1:raise ValueError('Ambiguous torque navigation: '+page)
 prior=source.replace(after,rows[0]['before'].encode(),1)
 if hashlib.sha256(prior).hexdigest()!=old:raise ValueError('Changed original navigation: '+page)
 return prior

# #2260. Check the complete candidate first, then validate the original
# privacy page against its independent historical inventory and comment proof.
def before_member_terms(page, source):
 expected={
  'privacy-policy/index.html':('ja', '5ac7fde9b0ba270eb3c0de56faa00547ba807e3e6e12c51c4b52fd8f2d0bc322', 'ec4acee893743f0e2352f84414ef8a70d8d5c4321945e98348449202aa5f2db0', 'aa518b096eddffe28e32f4915025517ea81dc4546ccab43d5eb35130742c6c3c', '21714346ec76bd328fea7b968c487711389f61b710405a9d5f87e70b7abda1cd', '<p>国・地域の設定は任意です。サイトの初期表示言語と購入先の地域設定に利用し、公開プロフィールには表示しません。ブラウザーで選択した設定は端末内に保存し、マイページで選択した場合や明示的にアカウントへ保存した場合は会員設定として保存します。国・地域は後から変更または未選択に戻すことができます。退会時の削除とバックアップ保存期間は下記のとおりです。</p>'),
  'en/privacy-policy/index.html':('en', '3d231ffb68d02a51c8a51137eaeab25656b099d6bf3da76941543d50d4b6c368', '12a236dcdc0d8b5f23a459eac203736bb57d478b8e91f3cd10e2ece20a833ada', '05ec466c743c568f245d72bfbb4c1f344051650248b497e57a82c4f13230751e', 'd6ab0de8513b388d001c5b885ba140b174a58345fc44fe3c4ff1e5df1d3212f6', '<p>Country or region is an optional preference. We use it to choose the initial display language and regional shopping destinations; it is not shown on public profiles. A browser selection is stored in that browser. A choice made in My Page or explicitly saved to the account is stored as an account setting. You can change the country or region later or return it to an unselected setting. Account closure and backup retention are described below.</p>')
 }
 if page not in expected:return source
 support_expected={'privacy-policy/index.html': ['ja', 'ec4acee893743f0e2352f84414ef8a70d8d5c4321945e98348449202aa5f2db0', '1d8b9e61e8d45a045415db803ee09e2e798e5eaa6e79898b774cc3ffa6b0fc98', '21714346ec76bd328fea7b968c487711389f61b710405a9d5f87e70b7abda1cd', 'f67d185e7403e0d21cd8d9d0dbb4add669bd73c4e1a2b14a4fd3767ac6fba617', '<p>運営への相談は、相談した会員本人と権限のある運営者だけが閲覧でき、一般公開しません。選択した添付ファイルは送信操作までブラウザー内に留まります。送信時に写真（JPEG・PNG・WebP）、PDF、TXTを最大3件まで一時保存します。第三者の機密情報、本人の許可がない個人情報、認証コードやパスワードを添付しないでください。送信済みファイルは送信から30日で閲覧できなくなり、定期処理で削除します。削除に失敗した場合は再試行し、未送信・失敗した一時ファイルも定期的に整理します。添付の保存期限が終了しても相談本文は残ります。安全な運用のため、ファイル形式・サイズ・回数・容量の自動制限や迷惑投稿への送信制限を設けています。</p>'], 'en/privacy-policy/index.html': ['en', '12a236dcdc0d8b5f23a459eac203736bb57d478b8e91f3cd10e2ece20a833ada', 'eedd8b96947d6a95476892eb48dc5b4954bf8f367c9b8df730421ffea7f1f8d2', 'd6ab0de8513b388d001c5b885ba140b174a58345fc44fe3c4ff1e5df1d3212f6', 'c8d23fc07e0f73181a6afe72b14fa02ed5eff30de4f13622fbd392f1d29aedea', '<p>Private consultations are accessible only to the member concerned and authorized operators; they are not published. Selected attachment files stay in the browser until you choose to send. Sending temporarily stores up to three photos (JPEG, PNG or WebP), PDF or TXT files. Do not attach third-party confidential information, personal data without the person’s permission, verification codes or passwords. Sent files become inaccessible 30 days after sending and are deleted by scheduled processing. Failed deletions are retried, and temporary files from incomplete or failed sends are also cleaned up periodically. The consultation message text remains when its attachments expire. For safe operation, automatic file type, size, frequency and storage limits apply, and spam may result in restrictions on sending.</p>']}
 appearance_expected={'privacy-policy/index.html': ['ja', '1d8b9e61e8d45a045415db803ee09e2e798e5eaa6e79898b774cc3ffa6b0fc98', 'f0cf0edb09b824b992670bc8c2cbc5c592a1d7fc6a3bfa0a40855bf8ca851e64', 'f67d185e7403e0d21cd8d9d0dbb4add669bd73c4e1a2b14a4fd3767ac6fba617', 'b952d26f2674c55611a0d75d8e91b63a0eafd7f1173156299b94a40e47f9f1a4', '<p>会員管理や画像の通報対応に必要な範囲で、権限を持つ運営者は専用の非公開管理画面から、会員番号、表示名、利用状態、登録日、本人が選択した国・地域、およびプロフィール画像・カバー画像・背景を確認することがあります。国・地域は本人が選択した任意の設定であり、実際の居住地や接続元の所在地を示すものではありません。これらの閲覧によって会員情報が一般公開されることはありません。</p>'], 'en/privacy-policy/index.html': ['en', 'eedd8b96947d6a95476892eb48dc5b4954bf8f367c9b8df730421ffea7f1f8d2', 'bcd30785a3249f4391f6ce996b196a2516c26113ebd9a7f407bfdc2631450096', 'c8d23fc07e0f73181a6afe72b14fa02ed5eff30de4f13622fbd392f1d29aedea', 'c48f5164fe201042dbdfe635a60ee66d92762158f6406290fec500e2eea8803a', '<p>Where necessary for membership administration or reviewing image reports, authorized operators may view the member number, display name, account status, registration date, self-selected country or region, and profile, cover and background images in a restricted administration view. The country or region is an optional member-selected preference; it does not identify the member’s actual residence or a location inferred from network access. This administrative access does not make these details public.</p>']}
 language,appearance_prior_page,appearance_next_page,appearance_prior_frag,appearance_next_frag,appearance_text=appearance_expected[page]
 appearance_paragraph=appearance_text.encode('utf-8')
 if hashlib.sha256(source).hexdigest()!=appearance_next_page or source.count(appearance_paragraph)!=1:raise ValueError('Unexpected admin-detail policy: '+page)
 source=source.replace(appearance_paragraph,b'',1)
 if hashlib.sha256(source).hexdigest()!=appearance_prior_page:raise ValueError('Admin-detail policy inverse differs from released consultation policy: '+page)
 support_lang,prior_page,next_page,prior_frag,next_frag,support_text=support_expected[page]
 support_paragraph=support_text.encode('utf-8')
 if hashlib.sha256(source).hexdigest()!=next_page:raise ValueError('Unexpected consultation policy: '+page)
 if source.count(support_paragraph)!=1:raise ValueError('Missing or duplicate consultation paragraph: '+page)
 source=source.replace(support_paragraph,b'',1)
 if hashlib.sha256(source).hexdigest()!=prior_page:raise ValueError('Consultation policy inverse differs from released country policy: '+page)
 language,proof,newproof,fragment_proof,new_fragment_proof,country_paragraph=expected[page]
 if hashlib.sha256(source).hexdigest()!=newproof:raise ValueError('Unexpected updated membership policy: '+page)
 paragraph=country_paragraph.encode('utf-8')
 if source.count(paragraph)!=1:raise ValueError('Missing or duplicate country paragraph: '+page)
 historical_source=source.replace(paragraph,b'',1)
 if hashlib.sha256(historical_source).hexdigest()!=proof:raise ValueError('Country paragraph must restore the historical policy: '+page)
 sections=(ROOT/'.github/workers/denkicontrol-members/release'/(language+'.html')).read_bytes()
 if hashlib.sha256(sections).hexdigest()!=appearance_next_frag or sections.count(appearance_paragraph)!=1:raise ValueError('Unexpected admin-detail policy fragment: '+page)
 sections=sections.replace(appearance_paragraph,b'',1)
 if hashlib.sha256(sections).hexdigest()!=appearance_prior_frag:raise ValueError('Admin-detail fragment inverse differs from released consultation fragment: '+page)
 if hashlib.sha256(sections).hexdigest()!=next_frag or sections.count(support_paragraph)!=1:raise ValueError('Unexpected consultation policy fragment: '+page)
 sections=sections.replace(support_paragraph,b'',1)
 if hashlib.sha256(sections).hexdigest()!=prior_frag:raise ValueError('Consultation fragment inverse differs from released country fragment: '+page)
 if hashlib.sha256(sections).hexdigest()!=new_fragment_proof or sections.count(paragraph)!=1 or hashlib.sha256(sections.replace(paragraph,b'',1)).hexdigest()!=fragment_proof:raise ValueError('Unexpected country policy fragment: '+page)
 headings=re.findall(rb'id="(member-[a-z]+)"><h2>([^<]+)</h2>',sections)
 if len(headings)!=4:raise ValueError('Membership headings missing: '+page)
 links=b''.join(b'<li><a href="#'+key+b'">'+label+b'</a></li>' for key,label in headings)
 for part in (sections,links):
  if source.count(part)!=1:raise ValueError('Unexpected membership fragment: '+page)
  source=source.replace(part,b'',1)
 return source

from contextual_card_review import reverse_contextual_card

inventory=json.loads(read(PKG/'site-inventory.json'))['files'];coverage={r['path']:r for r in json.loads(read(build/'coverage.json'))};ledger=[]
for item in inventory:
 page=item['path'];article=bool(re.fullmatch(r'(en/)?articles/[^/]+\.html',page));spec=specs.get(page)
 source_bytes=normalize_reviewed_home_share(page,restore_clamp_navigation(page,restore_torque_navigation(page,reverse_contextual_card(page,(ROOT/page).read_bytes()))))
 source_bytes=before_member_terms(page,source_bytes)
 source_bytes=reverse_modelike_navigation(page,source_bytes)
 source_bytes=reverse_software_audit_navigation(page,source_bytes)
 if page=='admin/index.html':source_bytes=reverse_member_admin_navigation(source_bytes.decode('utf-8')).encode('utf-8')
 if page=='admin/cases.html':
  # Only the exact two links added beside the prior affiliate destinations
  # may be removed; preserve the historical case page and all later proofs.
  member_link='<a href="./members.html">会員管理</a>'.encode('utf-8')
  affiliate_link=b'<a href="./affiliate.html">'
  if source_bytes.count(member_link)!=2 or source_bytes.count(member_link+affiliate_link)!=2:
   raise ValueError('Unexpected case-page member navigation')
  prior=source_bytes.replace(member_link+affiliate_link,affiliate_link)
  if hashlib.sha1(b'blob '+str(len(prior)).encode()+b'\0'+prior).hexdigest()!='f322810a744ee8cfdd3b022ff1f26f4eb14a1afb':
   raise ValueError('Member navigation must restore exact prior case page')
  source_bytes=prior
 if page=='admin/index.html':source_bytes=reverse_column_admin_with_b13(source_bytes.decode('utf-8')).encode('utf-8')
 if page=='admin/index.html':source_bytes=reverse_column_admin_with_b12(source_bytes.decode('utf-8')).encode('utf-8')
 if page=='admin/index.html':source_bytes=reverse_column_admin_with_b11(source_bytes.decode('utf-8')).encode('utf-8')
 if page=='admin/index.html':source_bytes=reverse_column_admin_with_b10(source_bytes.decode('utf-8')).encode('utf-8')
 if page=='admin/index.html':source_bytes=reverse_column_admin_with_b09(source_bytes.decode('utf-8')).encode('utf-8')
 if page=='admin/index.html':source_bytes=reverse_column_admin_with_b08(source_bytes.decode('utf-8')).encode('utf-8')
 if page in affiliate_navigation:source_bytes=reverse_affiliate_navigation(page,source_bytes,affiliate_navigation[page])
 git_blob=hashlib.sha1(b'blob '+str(len(source_bytes)).encode()+b'\0'+source_bytes).hexdigest()
 if git_blob!=item['gitBlob']:
  # Keep the historical inventory immutable. For articles only, verify that
  # removing one exact footer-only profile link restores the recorded Git blob.
  if not article:
   if page=='index.html' and (column_release:=json.loads(read(ROOT/'.github/site-shells/additional/manifest.json')).get('japaneseColumnRelease')):
    proof=column_release.get('reviewedTransition',{}).get('index.html',{})
    if not re.fullmatch(r'Sentinel_[0-9a-f]+',column_release.get('approval','')) or digest(source_bytes.decode('utf-8'))!=proof.get('headSource'):
     raise ValueError('Japanese column home source differs from the exact reviewed scope')
   elif page=='profile/index.html':
    profile_source=source_bytes.decode('utf-8')
    alternates='<link rel="alternate" hreflang="ja" href="https://denkicontrol.com/profile/">\n<link rel="alternate" hreflang="en" href="https://denkicontrol.com/en/profile/">\n'
    prior=profile_source.replace(alternates,'',1).encode('utf-8')
    if profile_source.count(alternates)!=1 or hashlib.sha1(b'blob '+str(len(prior)).encode()+b'\0'+prior).hexdigest()!=item['gitBlob']:
     raise ValueError('Unapproved Japanese profile source change: '+page)
   elif page in ('admin/index.html','admin/cases.html'):
    if page=='admin/index.html':
     admin_source=source_bytes.decode('utf-8')
     source_bytes=reverse_column_admin_with_b02(reverse_column_admin_with_b03(reverse_column_admin_with_b04(reverse_column_admin_with_b05(reverse_column_admin_with_b06(reverse_column_admin_with_b07(admin_source)))))).encode('utf-8')
    verify_admin_mobile_navigation(page,source_bytes,item['gitBlob'])
   elif page in approved_english_shells:
    if page=='en/privacy-policy/index.html':
     approved_clause=b'Comments are available on Japanese-language articles and on public English-language articles that display a comment form.'
     if source_bytes.count(approved_clause)!=1:raise ValueError('English comment policy scope must match the released scope')
    if hashlib.sha256(source_bytes).hexdigest()!=approved_english_sources[page]:
     raise ValueError('Approved English source hash differs: '+page)
   elif page=='contact/index.html':
    html=source_bytes.decode('utf-8')
    if 'id="generalConsultationForm"' not in html or 'contact-confidentiality-notice' not in html or 'id="zip-input"' in html or 'id="consultation-paused-title"' in html:
     raise ValueError('Ordinary contact contract invalid: '+page)
   elif page=='services/gxworks2-online-support.html':
    html=source_bytes.decode('utf-8')
    if '現在更新中です' not in html or 'href="/contact/"' not in html or 'mailto:kds_kurata@hm.aitai.ne.jp' in html or re.search(r'id="(?:generalConsultationForm|consultationForm|zip-input)"',html):
     raise ValueError('Paused service contract invalid: '+page)
   else:raise ValueError('Latest baseline/source mismatch: '+page)
  else:
   html=source_bytes.decode('utf-8')
   en=page.startswith('en/')
   label='About the operator &amp; editorial policy' if en else '運営者・編集方針'
   aria='About this site' if en else 'サイト運営情報'
   nav='<nav class="dc-footer-profile-link" aria-label="'+aria+'"><a href="/profile/">'+label+'</a></nav>'
   footers=re.findall(r'<footer\b[^>]*>[\s\S]*?</footer>',html)
   if len(footers)!=1 or footers[0].count(nav)!=1 or html.count(nav)!=1:
    raise ValueError('Unapproved source change or profile footer link: '+page)
   prior=html.replace(nav,'').encode('utf-8')
   prior_blob=hashlib.sha1(b'blob '+str(len(prior)).encode()+b'\0'+prior).hexdigest()
   if prior_blob!=item['gitBlob']:raise ValueError('Unapproved non-footer source change: '+page)
 if page==service:state='対象外（専用サービス例外・原文保持検査済み）';kind='GX Works2オンライン相談・受付フォーム';strategy='専用構成を保持。記事部品は適用しない'
 elif not article:
  state='対象外'
  if page.startswith('admin/'):kind='管理画面・認証';strategy='記事ではなく管理/ログイン用の専用UIを保持'
  elif page.startswith('ai-editorial-dashboard/'):kind='停止中のAI編集部ダッシュボード';strategy='記事部品を適用せず停止中システムの状態を維持'
  elif '/categories/' in '/'+page:kind='カテゴリ一覧';strategy='一覧のナビゲーション/カードは記事本文用の統合対象外'
  elif 'privacy-policy/' in page:kind='プライバシーポリシー';strategy='法務ページの構造と本文を保持'
  elif page=='profile/index.html':kind='運営者プロフィール・編集方針';strategy='独立した信頼主体ページとして本文と構造化データを保持'
  elif 'contact/' in page:kind='お問い合わせ';strategy='専用フォーム/連絡導線を保持'
  elif page in ['index.html','en/index.html']:kind='トップページ';strategy='記事とは異なるトップの情報構成を保持'
  elif page.startswith('preview/'):kind='既存の別Preview';strategy='公開記事でない別案を今回の統合対象にしない'
  else:kind='共通ヘッダー参照用HTML';strategy='独立した記事ではなく参照断片のため変換しない'
 elif page not in targets:state='未確認（統合・画面未検証）';kind='構造監査のみ・タイプ別適用未確定';strategy='部品を自動適用しない'
 else:
  kind=config.get('typeOverrides',{}).get(page,spec['kind']);exception=any(x in kind for x in ['工具','キャリア','ハブ','設計','右欄なし','トラブル'])
  state='例外として別実装（レビュー適用・画面検査待ち）' if exception else '適用済み（レビューのみ・画面検査待ち）'
  strategy='元の専用構成を保持して部品を適用' if exception else '採用済み共通部品を適用'
 page_nodes=Parser(source_bytes.decode('utf-8')).nodes;heading=next((n for n in page_nodes if n.tag=='h1'),None)
 title=text(inner(source_bytes.decode('utf-8'),heading)) if heading else page
 entry={'path':page,'title':title,'article':article,'state':state,'kind':kind,'strategy':strategy,'productionApplied':False,'gitBlob':item['gitBlob']}
 if article:entry.update(asideCount=coverage[page]['asideCount'],endAdapter=coverage[page]['endAdapter'],knownSelfLinks=coverage[page].get('knownSelfLinks',[]))
 ledger.append(entry)
counts=dict(collections.Counter(r['state'] for r in ledger))
# Preserve the full historical 315/292 sets and add exactly one Japanese route.
def check_exact_article_additions(paths, old_count, old_hash):
 additions={'articles/clamp-meter.html','articles/torque-screwdriver-comparison.html'}
 if any(paths.count(p)!=1 for p in additions) or len(paths)!=len(set(paths)) or len(paths)!=old_count+len(additions) or digest('\n'.join(sorted(p for p in paths if p not in additions)))!=old_hash:
  raise ValueError('Unexpected scope outside the two approved tool articles')
check_exact_article_additions([r['path'] for r in ledger],315,'b4d08a3b833bee4d94ca1866b4ccf5bce6211ac769ad51774b177ac90038c38c')
check_exact_article_additions(targets,292,'d19bb01fcb790bf72abba30691289c7411b9b207116ceaed5c8f167e4560ed97')
if len(ledger)!=317 or sum(r['article'] for r in ledger)!=294 or sum(counts.values())!=317:raise ValueError('Inventory reconciliation failed')
(build/'coverage-ledger.json').write_text(json.dumps({'sourceCommit':config['mainCommit'],'totalHtml':317,'articles':294,'nonArticles':23,'representatives':len(config['representatives']),'integratedTargets':len(targets),'counts':counts,'pages':ledger},ensure_ascii=False,indent=2),encoding='utf-8')
with (build/'coverage-ledger.csv').open('w',encoding='utf-8-sig',newline='') as f:
 fields=['path','article','state','kind','strategy','productionApplied'];writer=csv.DictWriter(f,fieldnames=fields,extrasaction='ignore');writer.writeheader();writer.writerows(ledger)
print(json.dumps({'preservedArticles':len(rows),'serviceByteIdentical':True,'ledgerCounts':counts},ensure_ascii=False))
