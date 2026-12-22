#!/usr/bin/env python3
"""Kopira igru u Android projekt: index.html bez oznaka za web instalaciju + veza s Androidom."""
import os,re,shutil
D=os.path.dirname(os.path.abspath(__file__));W=D+'/app/src/main/assets/www'
shutil.rmtree(W,ignore_errors=True);os.makedirs(W)
s=open(D+'/../index.html',encoding='utf-8').read()
s,n=re.subn(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n','',s);assert n>=3
s,n=re.subn(r"<script>if\('serviceWorker' in navigator\).*?</script>\n",'',s,flags=re.S);assert n==1
i=s.index('<title>');s=s[:i]+'<script>\n'+open(D+'/omot.js',encoding='utf-8').read()+'</script>\n'+s[i:]
open(W+'/index.html','w',encoding='utf-8').write(s)
if os.path.isdir(D+'/../a'):shutil.copytree(D+'/../a',W+'/a')
print('spremno',len(s))
