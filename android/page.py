# Turns groundzero.html into the app's page: fonts packed in, plus back button, pause and recovery.
import base64,re,sys,urllib.request,os
here=os.path.dirname(os.path.abspath(__file__)); h=open(here+'/../groundzero.html').read(); css=[]
for name,face in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',open(here+'/fonts/google.css').read(),re.S):
    if name not in('latin','latin-ext'): continue
    url=re.search(r'url\((.*?)\)',face)[1]; p=here+'/fonts/'+url.rsplit('/',1)[1]
    if not os.path.exists(p): open(p,'wb').write(urllib.request.urlopen(url).read())
    css.append(face.replace(url,'data:font/woff2;base64,'+base64.b64encode(open(p,'rb').read()).decode()))
def swap(a,b,rx=False):
    global h
    n=len(re.findall(a,h)) if rx else h.count(a); assert n==1,(a,n)
    h=re.sub(a,lambda m:b,h) if rx else h.replace(a,b)
swap(r'<link rel="stylesheet" href="https://fonts[^>]*>','<style>'+''.join(css)+'</style>',True)
swap('</script>\n</body>','''
// Android app only.
window.appInsets = (...v) => ['l', 't', 'r', 'b'].forEach((k, i) => document.documentElement.style.setProperty('--s' + k, v[i] + 'px'));
window.appBack = () => {
  if (document.body.dataset.sheet) { sheet(""); return true; }
  const rep = $("report"); if (!rep.hidden && !rep.classList.contains("brief")) { rep.querySelector(".unfold").click(); return true; }
  const busy = hud()[3], list = !$("list").hidden || placing;
  if (busy !== 1 && (busy || list)) view.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  return !!busy || list;
};
let lost = false;
// Starts again if the phone drops the graphics, but not over and over: the address remembers the last time.
const revive = () => { if (Date.now() - (+location.hash.slice(1) || 0) < 60000) return fail("The phone's graphics stopped twice. Close other apps, then open Ground Zero again."); location.hash = Date.now(); location.reload(); };
view.addEventListener("webglcontextlost", () => { lost = true; if (!document.hidden) setTimeout(revive, 800); });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && lost) revive();
  else if (audio) document.hidden ? audio.suspend() : audio.resume();
});
</script>
</body>''')
open(sys.argv[1],'w').write(h); print('page',len(h),'fonts',len(css))
