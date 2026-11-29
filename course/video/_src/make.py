# -*- coding: utf-8 -*-
import html, os, subprocess, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from scenes import SCENES
E=html.escape
OUT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))
FR=os.path.join(OUT,'_src','frames'); os.makedirs(FR,exist_ok=True)
CSS='''*{box-sizing:border-box}body{margin:0;width:1920px;height:1080px;background:radial-gradient(1400px 700px at 80% -10%,#2a2170,#0f1120);color:#eceefb;font-family:'Heebo','Noto Sans Hebrew',Arial,sans-serif;direction:rtl;position:relative;overflow:hidden}
.n{position:absolute;top:50px;left:70px;color:#8a90b5;font-size:30px;direction:ltr}.brand{position:absolute;top:50px;right:90px;font-size:32px;font-weight:700;color:#a99bff}
.main{position:absolute;top:150px;right:110px;left:110px}h1{font-size:92px;margin:0 0 10px;line-height:1.15}.sub{font-size:44px;color:#ff9a62;margin:0 0 50px}
.it{font-size:50px;line-height:1.5;margin:18px 0;padding:14px 28px;background:#1b1f3a;border-radius:20px;border-right:10px solid #6c4cf1}
.term{direction:ltr;text-align:left;background:#0c0e1a;border-radius:20px;padding:30px 40px;font:44px/1.7 ui-monospace,Menlo,Consolas,'DejaVu Sans Mono',monospace;border:2px solid #2b2f4a}
.term div{unicode-bidi:plaintext;text-align:start;white-space:pre-wrap}.cmd::before{content:'$ ';color:#6ee7a8}.user{background:#262a4a;border-radius:10px;padding:2px 14px}.user::before{content:'> ';color:#ffd166}.claude::before{content:'● ';color:#ff9a62}.out{color:#a9afd6}
.cap{position:absolute;bottom:0;left:0;right:0;background:rgba(8,9,20,.88);padding:26px 120px 32px;font-size:38px;line-height:1.5;text-align:center;min-height:170px}
.bar{position:absolute;bottom:0;height:8px;background:linear-gradient(90deg,#ff7a3d,#6c4cf1);right:0}'''
def page(i,sc,k,total_dur_frac):
    title,sub,items,narr=sc
    shown=items[:k]
    bl=[x for x in shown if x[0]=='b']; tm=[x for x in shown if x[0]!='b']
    body=''.join(f'<div class="it">{E(t)}</div>' for _,t in bl if True)
    # מעורב: נקודות מוצגות כפריטים, פקודות בתוך חלון טרמינל
    parts=''
    cur=[]
    for kind,t in shown:
        if kind=='b':
            if cur: parts+='<div class="term">'+''.join(cur)+'</div>'; cur=[]
            parts+=f'<div class="it">{E(t)}</div>'
        else: cur.append(f'<div class="{kind}">{E(t)}</div>')
    if cur: parts+='<div class="term">'+''.join(cur)+'</div>'
    return f'''<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;700;800&display=swap" rel="stylesheet"><style>{CSS}</style>
<div class="brand">בונים עם Claude</div><div class="n">{i+1}/{len(SCENES)}</div>
<div class="main"><h1>{E(title)}</h1><div class="sub">{E(sub)}</div>{parts}</div>
<div class="cap">{E(narr)}</div><div class="bar" style="width:{total_dur_frac*100:.2f}%"></div>'''
if __name__=='__main__':
    CPS=11.5  # תווים לשנייה בקריינות
    durs=[max(6.0,len(s[3])/CPS+1.5) for s in SCENES]; tot=sum(durs)
    segs=[]; t=0; srt=[]
    def ts(x):
        h=int(x//3600);m=int(x%3600//60);s=x%60;return f"{h:02d}:{m:02d}:{int(s):02d},{int((s%1)*1000):03d}"
    jobs=[]
    for i,sc in enumerate(SCENES):
        n=len(sc[2]); st=durs[i]/n
        for k in range(1,n+1):
            h=os.path.join(FR,f's{i:02d}_{k}.html'); open(h,'w',encoding='utf-8').write(page(i,sc,k,(t+st*k)/tot))
            f=h[:-5]+'.png'; segs.append((f,st)); jobs.append((h,f))
        srt.append((t,t+durs[i],sc[3])); t+=durs[i]
    json.dump(jobs,open(os.path.join(FR,'jobs.json'),'w'))
    subprocess.check_call(['node',os.path.join(os.path.dirname(__file__),'shoot.js'),os.path.join(FR,'jobs.json')])
    with open(os.path.join(FR,'list.txt'),'w') as f:
        for fn,d in segs: f.write(f"file '{fn}'\nduration {d:.3f}\n")
        f.write(f"file '{segs[-1][0]}'\n")
    with open(os.path.join(OUT,'subtitles.srt'),'w',encoding='utf-8') as f:
        for n,(a,bb,tx) in enumerate(srt,1): f.write(f"{n}\n{ts(a)} --> {ts(bb)}\n{tx}\n\n")
    with open(os.path.join(OUT,'narration.txt'),'w',encoding='utf-8') as f:
        for n,(a,bb,tx) in enumerate(srt,1): f.write(f"[סצנה {n} · {a:.0f}-{bb:.0f} שנ׳]\n{tx}\n\n")
    subprocess.check_call(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',os.path.join(FR,'list.txt'),'-vf','fps=24,format=yuv420p','-c:v','libx264','-crf','23','-preset','medium','-movflags','+faststart',os.path.join(OUT,'claude-code-from-zero.mp4')])
    print('total sec',round(tot))
