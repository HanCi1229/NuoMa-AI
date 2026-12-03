import json, math
from PIL import Image

def lum(rgb):
 c=[x/255 for x in rgb]
 c=[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]
 return sum(x*y for x,y in zip(c,[.2126,.7152,.0722]))
results=[]
for wall,boxes in json.load(open('qa/contrast-boxes.json')).items():
 im=Image.open('qa/contrast-'+wall+'.png').convert('RGB')
 for i,b in enumerate(boxes):
  region=im.crop((int(b['x']),int(b['y']),math.ceil(b['x']+b['w']),math.ceil(b['y']+b['h'])))
  maxlum=max(lum(p) for p in region.getdata())
  fg=lum((243,245,242));ratio=(fg+.05)/(maxlum+.05)
  results.append({'wall':wall,'text':['clock','date','caption'][i],'minimum_contrast_over_entire_bounds':round(ratio,2),'target':3 if i==0 else 4.5})
# Conservative bound: panel background with 94% opacity composited over pure white.
back=tuple(round(c*.94+255*.06) for c in (25,34,36))
results.append({'text':'secondary text on worst-case panel background','ratio':round((lum((186,198,195))+.05)/(lum(back)+.05),2),'target':4.5})
json.dump(results,open('qa/contrast-results.json','w'),indent=2,ensure_ascii=False)
print(json.dumps(results,indent=2,ensure_ascii=False))
