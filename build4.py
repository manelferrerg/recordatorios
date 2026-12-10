import json,re,sys
exec(open('build2.py').read().split("FAMOF=")[0].split("src=")[0])  # imports
src=json.load(open(sys.argv[1]))
b=open('build2.py').read()
exec('\n'.join(l for l in b.splitlines() if l.startswith(('def lk','    s=','    return','PUBLIC=','DENY=','FAMOF='))))
PRIVU=re.compile(r'icloud\.com|dropbox\.com|notion\.(so|com)|meet\.google|docs\.google|drive\.google|trello\.com|claude\.ai|chatgpt\.com|perplexity\.ai|share\.google|wa\.me|whatsapp|mailto:|github\.io',re.I)
TOK=re.compile(r'([?&])(jwt[^=&]*|[^=&]*token[^=&]*|[^=&]*guid[^=&]*|session[^=&]*|auth[^=&]*|sig|signature|key|apikey|code)=[^&#\s]*',re.I)
def detok(u):
    u=TOK.sub(r'\1',u)
    u=re.sub(r'[?&]+(?=&|#|$)','',u); u=re.sub(r'\?&+','?',u); u=re.sub(r'&&+','&',u)
    return u
out=[];skip=0;priv={}
for r in src['items']:
    if r.get('done'): continue
    if lk(r['list']) not in PUBLIC: f=FAMOF.get(lk(r['list']),'00'); priv[f]=priv.get(f,0)+1; continue
    t=(r['title'] or '').strip(); p=(r.get('parent') or '').strip()
    if not t or DENY.search(t) or (p and DENY.search(p)) or r.get('mt') or PRIVU.search(t): skip+=1; continue
    t=re.sub(r'https?://\S+',lambda m:detok(m.group(0)),t)
    o={k:r[k] for k in ('title','list','due','time','priority') if r.get(k) not in (None,'','0',0)}
    o['title']=t
    if p: o['parent']=p
    if r.get('top'): o['top']=1
    import re as _r
    m=_r.search(r'https?://[^\s<>"\']+',(r.get('url') or '')+' '+(r.get('notes') or ''))
    if m and not DENY.search(m.group(0)) and not _r.search(r'icloud\.com|dropbox\.com|notion\.(so|com)|meet\.google|docs\.google|drive\.google|trello\.com|claude\.ai|chatgpt\.com|perplexity\.ai|share\.google|wa\.me|whatsapp|mailto:|github\.io',m.group(0)): o['url']=detok(m.group(0).rstrip(').,;'))
    out.append(o)
json.dump({'generado':'2026-12-10','fuente':'tu Mac (EventKit)','total':src['total'],'privadas':priv,'filtrados':skip,'items':out},open('publico4.json','w'),ensure_ascii=False)
print(len(out),'with parent',sum('parent' in o for o in out),'priv',priv,'skip',skip)
