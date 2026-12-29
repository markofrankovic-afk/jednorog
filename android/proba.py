import sys,json,subprocess,time,urllib.request,websocket
O,P=sys.argv[1:3];D='jednorog';N=[2]
sh=lambda c:subprocess.run(['adb','shell',c],capture_output=True,text=True).stdout.strip()
def shot(n):
    N[0]+=1;open(f'{O}/{N[0]:02d}-{n}.png','wb').write(subprocess.run(['adb','exec-out','screencap','-p'],capture_output=True).stdout)
def con():
    pid=sh('pidof '+P);subprocess.run(['adb','forward','tcp:9333','localabstract:webview_devtools_remote_'+pid],check=True)
    t=json.load(urllib.request.urlopen('http://127.0.0.1:9333/json'));return websocket.create_connection([x for x in t if x['type']=='page'][0]['webSocketDebuggerUrl'],suppress_origin=True,timeout=240)
W=con();I=[0]
def ev(s):
    I[0]+=1;W.send(json.dumps({'id':I[0],'method':'Runtime.evaluate','params':{'expression':s,'awaitPromise':True,'returnByValue':True,'userGesture':True}}))
    while True:
        r=json.loads(W.recv())
        if r.get('id')==I[0]:return r['result'].get('result',{}).get('value',r['result'].get('exceptionDetails',{}).get('text'))
def T(n,v):print(n,'=>',v,flush=True)
def step(n,f):
    try:T(n,f())
    except Exception as e:T(n,'GREŠKA '+repr(e))
def back(s=1.5):sh('input keyevent BACK');time.sleep(s)
T('webview',ev('navigator.userAgent'));T('veličina',ev('[innerWidth,innerHeight,devicePixelRatio].join()'))
T('mreža van',ev("fetch('https://example.com/').then(r=>r.status,e=>'blokirano '+e.message)"))
T('font',ev("document.fonts.ready.then(()=>[...document.fonts].map(f=>f.family+' '+f.status).join())"))
T('glas',ev("new Promise(r=>{const u=new SpeechSynthesisUtterance('Bok, Leona!');u.onend=()=>r('kraj');u.onerror=()=>r('nema glasa');speechSynthesis.speak(u);setTimeout(()=>r('istek'),15000)})"))
fps="new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;const d=performance.now()-t;d>4000?r((n/d*1000).toFixed(1)):requestAnimationFrame(f)};f()})"
scr="JSON.stringify([document.body.dataset.scr,[...document.querySelectorAll('.scr.on,.screen.on')].map(e=>e.id).join()])"
def gumb():
    ev("document.querySelector('[aria-label^=\"Prijenos\"]').click()");time.sleep(1);shot('prijenos');back();return ev("document.getElementById('prO').className")
step('prijenos zatvoren tipkom natrag',gumb)
T('fokus',sh('dumpsys window | grep mCurrentFocus'))
T('izravno',ev("document.getElementById('prO').classList.contains('on')+' '+typeof __natrag+' '+__natrag()+' '+document.getElementById('prO').className"))
if D=='jednorog':
    ev("localStorage.setItem('leonin-jednorog-v2',JSON.stringify({made:true,maxWorld:7,gems:900,stars:9,done:{0:1,1:1},friends:{0:3}}));location.reload()");time.sleep(12)
    ev("document.getElementById('bStart').click()");time.sleep(8);T('nakon Kreni',ev(scr));shot('stala')
    ev("(document.getElementById('gfOk')||document.getElementById('bGiftOk')||{click(){}}).click()")
    step('brzina u štali',lambda:ev(fps))
    def slika():
        ev("(()=>{const c=document.createElement('canvas');c.width=1280;c.height=800;const x=c.getContext('2d');for(let i=0;i<400;i++){x.fillStyle='hsl('+i*7+',80%,60%)';x.fillRect(i*37%1280,i*53%800,90,60)}const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.9);a.download='jednorog.jpg';document.body.appendChild(a);a.click();return a.href.length})()");time.sleep(4);return sh('find /sdcard/Pictures -type f | head')
    step('slika u Galeriji',slika)
    T('pokretanje jahanja ms',ev("(()=>{const t=performance.now();document.getElementById('bRide').disabled=false;document.getElementById('bRide').onclick();return Math.round(performance.now()-t)})()"));time.sleep(14);T('jahanje',ev(scr));shot('jahanje');step('brzina jahanja',lambda:ev(fps))
else:
    ev("document.getElementById('bPlay').click()");time.sleep(3);T('nakon Igraj',ev(scr));shot('karta')
    ev("(document.querySelector('#sStory.on #stGo')||{click(){}}).click()");time.sleep(2);shot('karta2');T('zaslon',ev(scr))
    for _ in range(3):ev("(document.querySelector('#sStory.on #stGo')||{click(){}}).click()");time.sleep(1.5)
    shot('karta3')
    ev("(()=>{const c=document.getElementById('c'),r=c.getBoundingClientRect();const o={clientX:r.left+r.width*.14,clientY:r.top+r.height*.72,bubbles:true};c.dispatchEvent(new PointerEvent('pointerdown',o));c.dispatchEvent(new PointerEvent('pointerup',o))})()");time.sleep(4);T('u igri',ev(scr));shot('igra')
    step('brzina',lambda:ev(fps))
for i in range(5):
    back(1.2);T('natrag %d'%(i+1),str(ev(scr))+' '+(sh('dumpsys activity activities | grep -m1 topResumedActivity') or '?')[-60:])
sh('input keyevent BACK; sleep 0.5; input keyevent BACK');time.sleep(6);T('dva brza natrag',ev(scr))
shot('nakon-natrag')
sh('input keyevent HOME');time.sleep(2);T('u pozadini',ev("document.hidden+' '+document.visibilityState"))
sh('am start -n '+P+'/hr.mfdigital.'+D+'.MainActivity');time.sleep(3);T('povratak',ev("document.hidden+' '+__J_()" if 0 else "''+document.hidden"));shot('povratak')
back(1);sh('input keyevent BACK');time.sleep(2);T('izlaz',(sh('dumpsys activity activities | grep -m1 topResumedActivity') or '?')[-70:])

# izlaz s naslova i glas kad uređaj ima mrežu (aplikacija je i dalje nema)
sh('svc wifi enable; svc data enable; am force-stop '+P);time.sleep(12);sh('am start -W -n '+P+'/hr.mfdigital.'+D+'.MainActivity');time.sleep(25);W=con()
for i in range(4):
    T('glas uz mrežu',ev("new Promise(r=>{const t=performance.now(),u=new SpeechSynthesisUtterance('Bok, Leona! Idemo jahati.');u.onend=()=>r('kraj '+Math.round(performance.now()-t)+' ms');u.onerror=()=>r('nema glasa');speechSynthesis.speak(u);setTimeout(()=>r('istek'),15000)})"));time.sleep(8)
shot('glas');T('poruka o glasu',sh('dumpsys window | grep mCurrentFocus'))
T('na internet iz igre',ev("fetch('https://github.com/',{mode:'no-cors'}).then(r=>'PROŠLO '+r.type,e=>'ne može')"))
sh('am force-stop '+P);sh('am start -W -n '+P+'/hr.mfdigital.'+D+'.MainActivity');time.sleep(15)
sh('input keyevent BACK');time.sleep(.8);shot('izlaz-poruka');time.sleep(5);sh('input keyevent BACK; sleep 0.5; input keyevent BACK');time.sleep(5);T('izlaz s naslova',(sh('dumpsys activity activities | grep -m1 topResumedActivity') or '?')[-80:])
