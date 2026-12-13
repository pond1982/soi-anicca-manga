'use strict'
const $=s=>document.querySelector(s)
const paper=$('#paper'),dialog=$('dialog'),last=book.pages
const urlFor=n=>(isOriginal?'pages/':'v2/')+String(n).padStart(3,'0')+(isOriginal?'.png':'.webp')
const limit=n=>Math.max(1,Math.min(last,Math.trunc(Number(n))||1))
const storagePrefix=isOriginal?'kin-':'kin-v2-'
const read=k=>{try{return localStorage.getItem(storagePrefix+k)}catch{return null}}
function save(k,v){try{localStorage.setItem(storagePrefix+k,v)}catch{}}
const panning=()=>zoom&&paper.scrollWidth>paper.clientWidth+1
const fromHash=()=>Number(location.hash.match(/^#p(\d+)$/)?.[1]||0)
let n=limit(fromHash()||read('page')),flow=read('flow')==='true',zoom=false,timer,touch,waitScroll=false
const chapter=p=>book.chapters.filter(c=>c[0]<=p).at(-1)
function tell(t){clearTimeout(timer);$('#notice').textContent=t;$('#notice').hidden=false;timer=setTimeout(()=>$('#notice').hidden=true,3600)}
function state(){
 const c=chapter(n)
 $('#loc').title='เลือกหน้า '+n
 $('#count').textContent=n+' / '+last
 $('#chapter').textContent=c[1]
 $('#position').value=n
 $('#progress').style.setProperty('--amount',100*n/last+'%')
 $('#prev').disabled=n===1
 $('#next').disabled=n===last
 document.title=c[1]+' · '+n+' — กรุณาแจ้งญาติ'
 if(fromHash()!==n)history.replaceState(null,'','#p'+n)
 save('page',n)
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-current',String(+b.dataset.start===c[0]))
}
function pic(i){
 const img=new Image()
 img.alt=chapter(i)[1]+' หน้า '+i
 img.width=1024;img.height=1536
 img.loading=i===n?'eager':'lazy'
 img.dataset.p=i
 img.onerror=()=>{if(i===n)tell('โหลดภาพไม่สำเร็จ แตะภาพเพื่อลองใหม่')}
 img.src=urlFor(i)
 return img
}
function go(i,rebuild=false){
 n=limit(i);state()
 paper.classList.toggle('stream',flow);paper.classList.toggle('fit',zoom)
 $('#flow').setAttribute('aria-pressed',String(flow))
 $('#zoom').setAttribute('aria-pressed',String(zoom))
 if(flow){
  if(rebuild||paper.children.length!==last)paper.replaceChildren(...Array.from({length:last},(_,k)=>pic(k+1)))
  paper.scrollTop=paper.children[n-1].offsetTop
 }else{
  paper.replaceChildren(pic(n));paper.scrollTop=0
  if(panning())paper.scrollLeft=isOriginal?paper.scrollWidth:0
  if(n<last){const pre=new Image();pre.src=urlFor(n+1)}
 }
}
const badge=$('#edition')
badge.textContent=isOriginal?'ฉบับแรก':'ฉบับขยาย'
const swap=$('#swap')
swap.textContent=isOriginal?'อ่านฉบับขยาย · 270 หน้า →':'อ่านฉบับแรก · 134 หน้า →'
swap.href=isOriginal?'./index.html':'?edition=1'
$('#directions').textContent=(isOriginal?'อ่านช่องจากขวาไปซ้าย':'อ่านช่องจากซ้ายไปขวา')+' · แตะขวา กด → หรือปัดไปทางซ้ายเพื่อไปหน้าถัดไป'
if(isOriginal)$('#chapter1').textContent='ฉบับแรก'
function menu(){dialog.showModal();$('#close').focus()}
for(const [i,title,label] of book.chapters){
 const b=document.createElement('button')
 b.dataset.start=i
 for(const [tag,txt] of [['small',label],['span',title],['small',i]]){
  const e=document.createElement(tag);e.textContent=txt;b.append(e)
 }
 b.onclick=()=>{dialog.close();go(i)}
 $('nav').append(b)
}
$('#contents').onclick=$('#loc').onclick=menu
$('#position').max=last
$('form').onsubmit=e=>{e.preventDefault();dialog.close();go($('#position').value)}
$('#close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog&&e.offsetX<0)dialog.close()}
$('#next').onclick=()=>go(n+1)
$('#prev').onclick=()=>go(n-1)
$('#flow').onclick=()=>{flow=!flow;save('flow',flow);go(n,true);tell(flow?'เลื่อนอ่านต่อเนื่อง':'อ่านทีละหน้า')}
$('#zoom').onclick=()=>{zoom=!zoom;go(n);tell(zoom?'เต็มความกว้าง':'พอดีหน้า')}
$('#share').onclick=async()=>{
 try{if(navigator.share)await navigator.share({url:location.href,title:document.title})
 else {await navigator.clipboard.writeText(location.href);tell('คัดลอกลิงก์แล้ว')}}
 catch(e){if(e.name!=='AbortError')prompt('คัดลอกลิงก์หน้านี้',location.href)}
}
addEventListener('hashchange',()=>go(fromHash()))
addEventListener('keydown',e=>{
 if(dialog.open||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='ArrowRight')go(n+1)
 else if(e.key==='ArrowLeft')go(n-1)
 else if(e.key==='Home')go(1)
 else if(e.key==='End')go(last)
 else if(e.key==='c')menu()
 else return
 e.preventDefault()
})
paper.addEventListener('scroll',()=>{
 if(!flow||waitScroll)return
 waitScroll=true
 requestAnimationFrame(()=>{
  waitScroll=false
  if(!flow)return
  const row=paper.children[1]?.offsetTop||1
  const at=paper.scrollHeight-paper.scrollTop-paper.clientHeight<2?last:limit(1+Math.floor((paper.scrollTop+Math.min(row*.6,paper.clientHeight*.5))/row))
  if(at!==n){n=at;state()}
 })
},{passive:true})
paper.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
paper.ontouchend=e=>{
 if(!touch||flow||panning()||window.visualViewport?.scale>1)return
 const d=e.changedTouches[0],dx=d.clientX-touch.clientX,dy=d.clientY-touch.clientY
 if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)){e.preventDefault();go(n-Math.sign(dx))}
 touch=null
}
paper.onclick=e=>{
 const img=e.target
 if(img.tagName==='IMG'&&img.complete&&!img.naturalWidth){img.src=urlFor(img.dataset.p)+'?retry='+Date.now();return}
 if(flow||window.visualViewport?.scale>1)return
 if(panning())return
 const x=e.clientX/innerWidth
 if(x>.62)$('#next').click()
 else if(x<.38)$('#prev').click()
 else $('#zoom').click()
}
if(!read('page'))tell(isOriginal?'แตะซ้ายเพื่อย้อนกลับ  ·  แตะขวาเพื่อไปต่อ':'อ่านจากซ้ายไปขวา  ·  แตะขวาเพื่อไปต่อ')
go(n,true)
