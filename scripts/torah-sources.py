# Builds src/data/torahSources.js: Genesis to Joshua by source, after S. R. Driver, An Introduction to the
# Literature of the Old Testament (1891). Run from the repo root: python3 scripts/torah-sources.py
# Each book lists P, E, J, D (Deuteronomy; in Joshua, Driver's Deuteronomic editor D2), JE (non-Priestly material Driver leaves undivided) and ? (his compiler's verses, and the
# places he leaves open). A verse not listed is `rest`. Halves: a/b (or a/b/c) at the BSB chunks in `splits`.
import json

BOOKS = {
 'genesis': dict(n=50, rest='J', withE=20,
  P="""1:1-2:4a; 5:1-28; 5:30-32; 6:9-22; 7:6; 7:11; 7:13-16a; 7:18-21; 7:24; 8:1-2a; 8:3b-5; 8:13a; 8:14-19; 9:1-17;
   9:28-29; 10:1-7; 10:20; 10:22-23; 10:31-32; 11:10-27; 11:31-32; 12:4b-5; 13:6; 13:11b-12a; 16:1a; 16:3; 16:15-16;
   17:1-27; 19:29; 21:1b; 21:2b-5; 23:1-20; 25:7-11a; 25:12-17; 25:19-20; 25:26b; 26:34-35; 27:46-28:9; 29:24; 29:29;
   31:18b; 33:18a; 34:1-2a; 34:4; 34:6; 34:8-10; 34:13-18; 34:20-24; 34:27-29; 35:9-13; 35:15; 35:22b-29; 36:1;
   36:6-8; 36:29-43; 37:1-2a; 41:46a; 46:6-27; 47:5-6a; 47:7-11; 47:27b-28; 48:3-6; 49:1a; 49:28b-33; 50:12-13""",
  E="""20:1-17; 21:6-21; 21:22-32a; 22:1-14; 22:19; 28:11-12; 28:17-18; 28:20-22; 29:1; 29:15-23; 29:25-28; 29:30;
   30:1-3a; 30:6; 30:8; 30:17-20a; 30:20c-23; 31:2; 31:4-18a; 31:19-45; 31:47; 31:51-32:2; 32:13b-21; 32:23;
   33:18b-20; 35:1-8; 35:16-20; 37:2b-11; 37:22-24; 37:29-30; 37:36; 40:1-23; 41:1-45; 41:47-57; 42:1-37;
   45:1-46:5; 47:12; 48:1-2; 48:8-22; 50:15-26""",
  J="", JE="",
  Q="7:7-9; 8:7; 14:1-15:21; 20:18; 21:32b; 21:34; 26:15; 26:18; 34:25; 36:2-5; 36:9-28; 37:28; 41:46b; 48:7",
  splits={'2:4':5,'12:4':8,'13:11':9,'13:12':8,'16:1':6,'21:1':5,'21:2':6,'25:11':7,'25:26':9,'31:18':3,'33:18':9,
   '34:2':8,'35:22':13,'37:2':3,'41:46':7,'47:6':8,'47:27':6,'49:1':3,'49:28':10,'7:16':9,'8:2':5,'8:3':5,'8:13':11,
   '21:32':3,'30:3':8,'30:20':[6,14],'32:13':4}),
 'exodus': dict(n=40, rest='?',
  P="""1:1-5; 1:7; 1:13-14; 2:23b-25; 6:2-7:13; 7:19-20a; 7:21b-22; 8:5-7; 8:15b-19; 9:8-12; 11:9-10; 12:1-20; 12:28;
   12:37a; 12:40-41; 12:43-51; 13:1-2; 13:20; 14:1-4; 14:8-9; 14:15-18; 14:21a; 14:21c-23; 14:26-27a; 14:28-29;
   16:1-3; 16:6-24; 16:31-36; 17:1a; 19:1-2a; 24:15-18a; 25:1-31:18a; 34:29-35; 35:1-40:38""",
  J="""1:6; 1:8-12; 2:15-23a; 3:7-8; 3:16-20; 4:1-16; 4:19-20a; 4:22-6:1; 7:14-18; 7:23; 7:25-8:4; 8:8-15a;
   8:20-9:7; 9:13-21; 9:23b; 9:24b-34; 10:1-7; 10:13b; 10:14b-19; 10:28-29; 11:4-8; 12:29-30; 13:21-22; 14:5-7;
   14:10a; 14:11-14; 14:19b-20; 14:21b; 14:24-25; 14:27b; 14:30-31; 15:22-27; 16:4-5; 16:25-30; 17:1b-2; 17:7;
   19:20-25; 24:1-2; 24:9-11; 33:12-34:28""",
  E="""1:15-2:14; 3:1-6; 3:9-15; 3:21-22; 4:17-18; 4:20b-21; 7:20b-21a; 7:24; 9:22-23a; 9:24a; 9:35; 10:8-13a; 10:14a;
   10:20-27; 11:1-3; 12:31-36; 12:37b-39; 12:42a; 13:17-19; 14:10b; 14:19a; 15:1-18; 15:20-21; 17:3-6; 17:8-18:27;
   19:2b-19; 20:1-23:33; 24:3-8; 24:12-14; 24:18b; 31:18b-32:8; 32:15-33:11""",
  JE="12:21-27; 13:3-16",
  Q="12:42b; 15:19; 32:9-14",
  splits={'2:23':5,'4:20':9,'7:20':6,'7:21':11,'8:15':6,'9:23':5,'9:24':5,'10:13':6,'10:14':8,'12:37':4,'12:42':7,
   '14:10':10,'14:19':9,'14:21':[5,16],'14:27':5,'17:1':12,'19:2':5,'24:18':3,'31:18':10}),
 'numbers': dict(n=36, rest='?',
  P="""1:1-10:28; 13:1-17a; 13:21; 13:25-26a; 13:32a; 14:1-2; 14:5-7; 14:10; 14:26-30; 14:34-38; 15:1-41; 16:1a;
   16:2b-11; 16:16-24; 16:27a; 16:32b; 16:35-19:22; 20:1a; 20:2; 20:3b-4; 20:6-13; 20:22-29; 21:4a; 21:10-11; 22:1;
   25:6-31:54; 32:18-19; 32:28-32; 33:1-36:13""",
  E="12:1-16; 22:2-21; 22:36-41", J="22:22-35a",
  JE="""10:29-11:35; 13:17b-20; 13:22-24; 13:26b-31; 13:32b-33; 14:3-4; 14:8-9; 14:11-25; 14:31-33; 14:39-45;
   16:1b-2a; 16:12-15; 16:25-26; 16:27b-32a; 16:33-34; 20:1b; 20:3a; 20:5; 20:14-21; 21:1-3; 21:4b-9; 21:12-35;
   23:1-24:25; 25:1-5; 32:1-17; 32:20-27; 32:34-42""",
  Q="22:35b; 32:33",
  splits={'13:17':6,'13:26':10,'13:32':10,'16:1':7,'16:2':3,'16:27':6,'16:32':7,'20:1':2,'20:3':4,'21:4':3,
   '22:35':12}),
 'leviticus': dict(n=27, rest='?', P="1:1-27:34", E="", J="", JE="", Q="", D="", splits={}),
 'deuteronomy': dict(n=34, rest='?',
  P="1:3; 32:48-52; 34:1a; 34:5b; 34:7a; 34:8-9",
  JE="27:5-7a; 31:14-23; 32:1-44; 34:1b-5a; 34:6; 34:7b; 34:10",
  D="1:1-2; 1:4-27:4; 27:7b-13; 28:1-31:13; 31:24-30; 32:45-47; 34:11-12",
  E="", J="", Q="27:14-26; 33:1-29",
  splits={'27:7':4,'34:1':7,'34:5':7,'34:7':5}),
 'joshua': dict(n=24, rest='?',
  P="""4:13; 4:19; 5:10-12; 7:1; 9:15b; 9:17-21; 13:15-32; 14:1-5; 15:1-13; 15:20-44; 15:48-62; 16:4-8; 17:1a;
   17:3-4; 17:7; 17:9a; 17:9c-10a; 18:1; 18:11-28; 19:1-8; 19:10-46; 19:48; 19:51; 20:1-3; 20:6a; 20:7-9; 21:1-42""",
  JE="""2:1-9; 2:12-24; 3:1; 3:5; 3:10-17; 4:1-11a; 4:15-18; 4:20; 5:2-3; 5:8-9; 5:13-6:27; 7:2-8:29; 9:3-9a;
   9:11-15a; 9:16; 9:22-23; 9:26-27a; 10:1-7; 10:9-11; 10:12b-14a; 10:15-24; 10:26-27; 11:1-9; 13:13; 14:6-15;
   15:14-19; 15:45-47; 15:63; 16:1-3; 16:9-10; 17:1b-2; 17:5; 17:8; 17:9b; 17:10b-18; 18:2-6; 18:8-10; 19:9; 19:47;
   19:49-50""",
  E="24:1-11a; 24:11c-12; 24:14-30; 24:32-33", J="",
  D="""1:1-18; 2:10-11; 3:2-4; 3:6-9; 4:11b-12; 4:14; 4:21-24; 5:1; 5:4-7; 8:30-35; 9:1-2; 9:9b-10; 9:24-25; 9:27b;
   10:8; 10:12a; 10:14b; 10:25; 10:28-43; 11:10-12:24; 13:1-12; 13:14; 13:33; 18:7; 20:4-5; 20:6b; 21:43-45;
   22:1-6; 23:1-16; 24:11b; 24:13; 24:31""",
  Q="17:6; 22:7-34",
  splits={'4:11':4,'9:9':9,'9:15':6,'9:27':11,'10:12':9,'10:14':9,'17:1':6,'17:9':[5,10],'17:10':7,'20:6':8,
   '24:11':[9,16]}),
}


def parse(spec):
  out=[]
  for p in spec.replace('\n',' ').split(';'):
    p=p.strip()
    if not p: continue
    a,_,b=p.partition('-')
    def ref(s,c0=None):
      if ':' in s: c,vs=s.split(':'); c=int(c)
      else: c,vs=c0,s
      h=vs[-1] if vs[-1] in 'abc' else None
      return c,int(vs.rstrip('abc')),h
    f=ref(a); t=ref(b,f[0]) if b else f
    out.append((f,t))
  return out
def key(c,v,h): return c*10000+v*10+(' abc'.index(h) if h else 0)
def inside(u,rng):
  (fc,fv,fh),(tc,tv,th)=rng
  lo=key(fc,fv,None if fh in (None,'a') else fh); hi=key(tc,tv,th or 'c')
  return lo<=key(*u)<=hi
def cuts(x): return [] if x is None else (x if isinstance(x,list) else [x])

out=[]; report=[]
for slug,b in BOOKS.items():
  counts={c:len(json.load(open(f'public/data/{slug}-{c:02d}.json'))['verses']) for c in range(1,b['n']+1)}
  rng={s:parse(b.get(s,'')) for s in ('Q','P','E','J','JE','D')}
  lab=lambda s: '?' if s=='Q' else s
  # every listed range must fall inside the book, and no unit may be listed twice
  seq=[]; twice=[]
  for c in range(1,b['n']+1):
    for v in range(1,counts[c]+1):
      n=len(cuts(b['splits'].get(f'{c}:{v}')))
      for h in ([*'abc'[:n+1]] if n else [None]):
        u=(c,v,h); hits=[s for s in rng if any(inside(u,r) for r in rng[s])]
        if len(hits)>1: twice.append((u,hits))
        seq.append((u,hits[0] if hits else b['rest']))
  for s,rs in rng.items():
    for (f,t) in rs:
      assert f[0] in counts and t[0] in counts and f[1]<=counts[f[0]] and t[1]<=counts[t[0]], (slug,s,f,t)
  parts=[]; cur=None
  for u,s in seq:
    if cur and cur[0]==s: cur[2]=u
    else: cur=[s,u,u]; parts.append(cur)
  fmt=lambda u: f'{u[0]}:{u[1]}{u[2] or ""}'
  spec='; '.join(f'{lab(s)} {fmt(a)}'+(f'-{fmt(z)}' if z!=a else '') for s,a,z in parts)
  from collections import Counter
  report.append((slug,len(parts),dict(Counter(s for _,s in seq)),twice))
  out.append({'book':slug,'ranges':[[c,1,counts[c]] for c in range(1,b['n']+1)],'splits':b['splits'],
              **({'withE':b['withE']} if 'withE' in b else {}),'parts':spec})

js = """// Genesis to Joshua by source, for Read's Sources layer. Generated by scripts/torah-sources.py; edit there.
// After S. R. Driver, An Introduction to the Literature of the Old Testament (1891): P from his lists (pp. 9-10 and
// 150), the rest from his tables (Genesis pp. 12-16, Exodus pp. 21-29, Numbers pp. 57-62, Deuteronomy p. 67,
// Joshua pp. 98-106). D in Joshua is his Deuteronomic editor (D2). JE marks non-Priestly material he leaves
// undivided; ? his compiler's verses and the places he leaves open. A few verses divide in three.
// The passages in data/wovenPassages.js take precedence where they overlap.
export const TORAH_SOURCES = """ + json.dumps(out, indent=1) + ";\n"
open('src/data/torahSources.js','w').write(js)
for r in report: print(r)
