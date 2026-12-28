import cv2,numpy as np,os
O='/home/claude/halisi-spaces/public/img/tools/';os.makedirs(O,exist_ok=True);r=[]
for n in('pen','pencil','square','ruler','template','compass'):
    i=cv2.imread(f'/tmp/bl/tools/{n}.png',-1);h,w=i.shape[:2];a=i[...,3].astype(float)/255;lum=i[...,:3].mean(2)
    a=np.clip((a-.05)/.95,0,1);y,x=np.mgrid[0:h,0:w];e=np.minimum.reduce([x,y,w-1-x,h-1-y])/(.09*h);a*=np.clip(e,0,1)**.8
    a[(lum>150)&(a<.22)]=0;i[...,3]=(a*255).astype(np.uint8);cv2.imwrite(O+n+'.webp',i,[cv2.IMWRITE_WEBP_QUALITY,82]);print(n,w,h,os.path.getsize(O+n+'.webp')//1024,'KB')
    v=i.astype(float);b=v[...,3:]/255;v=v[...,:3]*b+np.array([236,240,241])*(1-b);c=np.full((440,1000,3),240.);k=min(440/h,1000/w,1);v=cv2.resize(v,None,fx=k,fy=k);c[:v.shape[0],:v.shape[1]]=v;r.append(c)
cv2.imwrite('/tmp/t.jpg',np.vstack([np.hstack(r[i:i+2]) for i in(0,2,4)]))
