import hashlib, json, re
from pathlib import Path
# Exact pending DC24V contextual-card review. Preserve the historical inventory;
# require both the whole candidate hash and extracted card hash, then restore
# the exact current-main bytes before all existing historical checks.
contextual_card_review = json.loads((Path(__file__).resolve().parent.parent/'.github/article-components/contextual-card-review.json').read_text(encoding='utf-8'))
if set(contextual_card_review)!={'articles/dc24v-power-troubleshooting-basic.html','en/articles/dc24v-power-troubleshooting-basic.html'}:
 raise ValueError('Unexpected contextual-card review scope')
def reverse_contextual_card(page, source):
 if page not in contextual_card_review:return source
 proof=contextual_card_review[page]
 head=b'<link rel="stylesheet" href="/assets/css/contextual-tool-card.css">\n<script type="module" src="/assets/js/contextual-tool-links.mjs"></script>\n'
 cards=re.findall(rb'\n<div role="group" class="dc-ctx-tool".*?</div></div>\n',source,re.S)
 if hashlib.sha256(source).hexdigest()!=proof['after'] or source.count(head)!=1 or len(cards)!=1 or hashlib.sha256(cards[0]).hexdigest()!=proof['card']:
  raise ValueError('Unexpected contextual-card review delta: '+page)
 prior=source.replace(head,b'',1).replace(cards[0],b'',1)
 if hashlib.sha256(prior).hexdigest()!=proof['before']:
  raise ValueError('Contextual card must restore exact current-main article: '+page)
 return prior

