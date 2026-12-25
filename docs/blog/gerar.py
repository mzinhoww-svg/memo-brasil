"""Transforma docs/blog/artigos/*.md em docs/blog/artigos.json, pronto para inserir em public.blog_artigos (ver docs/blog/README.md)."""
from pathlib import Path
AQUI = Path(__file__).parent
# Artigos do Sorank que já estão no ar desde 25/12/2026.
NO_AR = {'melhores-cameras-colaborativas-para-eventos','melhores-cameras-colaborativas-para-casamento','revela-ou-eternuar-para-fotos-de-casamento','melhores-formas-de-reunir-fotos-de-casamento','camera-colaborativa-ou-fotografo-para-casamento'}
import re,html,glob,json
O='https://fotosdocasamento.online'
def inl(t):
    t=html.escape(t,quote=False)
    t=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',t)
    def a(m):
        u=m[2]
        ext=u.startswith('http')
        return f'<a href="{u if ext else O+u}"'+(' target="_blank" rel="noopener noreferrer"' if ext else '')+f'>{m[1]}</a>'
    return re.sub(r'\[(.+?)\]\((.+?)\)',a,t)
def conv(md):
    out=[]
    for b in re.split(r'\n\s*\n',md.strip()):
        L=b.strip().split('\n')
        while L:
            l=L[0]
            m=re.match(r'(#{2,3}) (.+)',l)
            if m: out.append(f'<h{len(m[1])}>{inl(m[2])}</h{len(m[1])}>'); L=L[1:]; continue
            if l.startswith('|'):
                rows=[[c.strip() for c in x.strip().strip('|').split('|')] for x in L]
                assert len({len(r) for r in rows})==1,rows
                out.append('<table><thead><tr>'+''.join(f'<th>{inl(c)}</th>' for c in rows[0])+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{inl(c)}</td>' for c in r)+'</tr>' for r in rows[1:])+'</tbody></table>'); break
            if l.startswith('- '):
                out.append('<ul>'+''.join(f'<li>{inl(x[2:])}</li>' for x in L)+'</ul>'); break
            if re.match(r'\d+\. ',l):
                n=re.match(r'\d+',l)[0]
                assert all(re.match(r'\d+\. ',x) for x in L),L
                out.append(f'<ol start="{n}">'.replace(' start="1"','')+''.join('<li>'+inl(re.sub(r'^\d+\. ','',x))+'</li>' for x in L)+'</ol>'); break
            out.append('<p>'+inl(' '.join(L))+'</p>'); break
    return '\n'.join(out)
arts=[]
for f in sorted(glob.glob(str(AQUI/'artigos/[0-9]*.md'))):
    head,body=open(f).read().split('\n\n',1)
    h=dict(l.split(': ',1) for l in head.split('\n'))
    img,alt=h['img'].split('|')
    assert len(h['desc'])<=160,(f,len(h['desc'])); 
    arts.append(dict(id='revela-'+h['slug'],slug=h['slug'],title=h['titulo'],d=h['desc'],h=conv(body),img=f'{O}/revela/demo/landing-{img}-960.webp',alt=alt[0].upper()+alt[1:]+' (cena de exemplo)',at=h['data']+'T08:00:00-03:00'))
slugs={a['slug']:a['at'] for a in arts}
for a in arts:
    for s in re.findall(O+r'/blog/([a-z0-9-]+)',a['h']):
        if s in slugs: assert slugs[s]<a['at'],(a['slug'],s)
        else: assert s in NO_AR,s
(AQUI/'artigos.json').write_text(json.dumps(arts,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
for a in arts: print(a['at'],a['slug'],len(a['title']))
