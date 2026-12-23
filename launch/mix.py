from pathlib import Path
import numpy as np,soundfile as sf,json,textwrap
root=Path('build/launch')
def read(p):return json.loads(Path(p).read_text())
s=read('launch/script.json')['beats']; k=read(root/'timing.json')
a,r=sf.read(root/'track.wav')
v,_=sf.read('build/ask/track.wav')
j=4
start=round(k[j]['start']*r)
size=round(k[j]['seconds']*r)
a[start:start+size]=v[:size]
k[j]['lines']=read('build/ask/timing.json')[0]['lines']
music=np.zeros(len(a))
def tone(at,f,d,g,decay=3,attack=.012):
 i=round(at*r);t=np.arange(min(round(d*r),len(a)-i))/r
 music[i:i+len(t)]+=g*np.sin(2*np.pi*f*t)*np.minimum(1,t/attack)*np.exp(-decay*t)*np.minimum(1,(d-t)*12)
def note(at,m,g):
 f=440*2**((m-69)/12)
 for x,w in [(1,.8),(1.001,.3),(2,.26),(3.001,.08)]:tone(at,f*x,3.8,g*w,1.3*x,.018)
def stamp(t):
 ms=round(t*1000)
 return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
captions=[]
for j,(b,c) in enumerate(zip(s,k)):
 c['id']=b['id']
 for line in c['lines']:
  text=line['text'].replace('Story Smith','StorySmith')
  strings=textwrap.wrap(text,36,break_long_words=False)
  if len(strings)>2:strings=textwrap.wrap(text,43)
  begin=c['start']+line['at'];end=begin+line['duration']+.1
  captions.append(f'{len(captions)+1}\n{stamp(begin)} --> {stamp(end)}\n'+ '\n'.join(strings))
  line['caption']=strings
 if j in [7,8,9]:
  for off in [0,.068,.136,.204]:
   for hz in [895,1203,1770]:tone(c['start']+.01+off,hz,.46,.033,11,.002)
 if j==6:
  for i in range(3):note(c['start']+i*.62+.82,69+i*3,.033)
 if j in [0,2,3,5,12,13,14,15,17,18]:
  chord={0:[50,57,64],2:[47,54,62],3:[43,50,59],5:[45,52,62],12:[43,50,59],13:[47,54,62],14:[45,52,61],15:[43,50,59],17:[45,52,62],18:[38,57,66,73]}[j]
  for i,m in enumerate(chord):
   note(c['start']+.06+i*.22,m,.033)
   tone(c['start']+.08,440*2**((m-69)/12),c['seconds']+.5,.012,.36,.55)
  note(c['start']+1.65,chord[-1]+12,.015)
 if j==10:tone(c['start']+.08,93,.22,.11,19,.004)
x=a+music
sf.write(root/'mix.wav',x*.93/max(.93,np.max(np.abs(x))),r)
(root/'clock.json').write_text(json.dumps(k))
Path('demo/Three-calls.srt').write_text('\n\n'.join(captions)+'\n')
