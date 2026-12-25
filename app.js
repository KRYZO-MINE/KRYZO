(()=>{
'use strict'
const $=(s,parent=document)=>parent.querySelector(s)
const all=(s,parent=document)=>[...parent.querySelectorAll(s)]
const el=(tag,text,cls)=>{
  const item=document.createElement(tag)
  if(text)item.textContent=text
  if(cls)item.className=cls
  return item
}
const root=document.documentElement,home=!!$('.stage')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const theme=$('.theme'),toggle=$('.toggle'),nav=$('nav')
function paintTheme(){
  const dark=root.classList.contains('dark')
  $('meta[name="theme-color"]').content=dark?'#07080c':'#f8f8f6'
  theme.title=dark?'Switch to light mode':'Switch to dark mode'
  theme.setAttribute('aria-label',theme.title)
}
paintTheme()
theme.onclick=()=>{
  const change=()=>{
    const dark=root.classList.toggle('dark')
    try{localStorage.kryzoShift=dark?'dark':'light'}catch{}
    paintTheme()
  }
  if(document.startViewTransition&&!motion.matches)document.startViewTransition(change)
  else change()
}
function menu(on){
  nav.classList.toggle('open',on)
  toggle.setAttribute('aria-expanded',String(on))
  toggle.setAttribute('aria-label',on?'Close navigation':'Open navigation')
}
toggle.onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!toggle.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);toggle.focus()}
})
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))menu(false)})
const progress=$('.progress')
const sections=home?['#home','#work','#about','#experience'].map(id=>$(id)):[]
const links=all('nav a').slice(0,3)
let pending=false,active=-2
function scrollUpdate(){
  pending=false
  progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,root.scrollHeight-innerHeight)))+')'
  if(!home)return
  const index=sections.filter(s=>s.getBoundingClientRect().top<130).length-1
  if(index===active)return
  active=index
  links.forEach((a,j)=>{
    a.classList.toggle('active',index===j)
    if(index===j)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}
function update(){if(!pending){pending=true;requestAnimationFrame(scrollUpdate)}}
addEventListener('scroll',update,{passive:true})
addEventListener('resize',update)
if(window.ResizeObserver)new ResizeObserver(update).observe(document.body)
update()
async function copy(text,btn,done){
  let copied=false
  try{await navigator.clipboard.writeText(text);copied=true}catch{
    const temp=el('textarea')
    temp.value=text;temp.style.cssText='position:fixed;inset:0;opacity:0;width:1px;height:1px'
    document.body.append(temp);temp.select()
    try{copied=document.execCommand('copy')}catch{}
    temp.remove();btn.focus({preventScroll:true})
  }
  const feedback=el('span',copied?done:'Select the text to copy','copied')
  feedback.role='status'
  btn.after(feedback)
  btn.disabled=true
  setTimeout(()=>{feedback.remove();btn.disabled=false},1900)
}
if(home){
  const time=new Intl.DateTimeFormat('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'})
  const tick=()=>$('time').textContent=time.format(new Date())
  tick();setInterval(tick,15000)
  const email='sahiljangra5556@gmail.com'
  if($('.mailrow .copy'))$('.mailrow .copy').onclick=e=>copy(email,e.currentTarget,'Email copied')
  $('form').onsubmit=e=>{
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    location.href='mailto:'+email+'?subject='+encodeURIComponent('KRYZO enquiry from '+data.get('sender'))+'&body='+encodeURIComponent(data.get('message')+'\n\n'+data.get('sender')+'\n'+data.get('email'))
  }
  for(const details of all('#experience details')){
    details.ontoggle=()=>{
      if(details.open&&!motion.matches)all('p',details).forEach((p,k)=>p.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:300,delay:35*k,fill:'backwards'}))
    }
  }
}
if(!motion.matches&&'IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('in');observer.unobserve(e.target)}
  }),{rootMargin:'0px 0px 18px 0px'})
  all('.bio,.skills>div,.heading,.timeline article,.quotes blockquote,.split,.bloglist .card').forEach(e=>{e.classList.add('reveal');observer.observe(e)})
}
if($('.guide')){
  for(const pre of all('pre')){
    const holder=el('div','','codebox')
    const b=el('button','Copy code','copy')
    pre.before(holder);holder.append(b,pre)
    b.onclick=()=>copy(pre.textContent,b,'Copied')
  }
  const toc=$('.toc')
  if(toc)toc.addEventListener('click',e=>{if(e.target.closest('a'))toc.open=false})
}
if($('.bloglist')){
  const articles=all('.blog-grid .card'),search=$('.tools input')
  const clear=el('button','Clear search','textlink')
  $('.blog-grid').before(clear)
  clear.onclick=()=>{search.value='';filter();search.focus()}
  function filter(){
    const value=search.value.trim().toLowerCase()
    let count=0
    for(const article of articles){
      article.hidden=!article.textContent.toLowerCase().includes(value)
      if(!article.hidden)count++
    }
    $('output').textContent=count+' article'+(count===1?'':'s')
    clear.hidden=count>0
  }
  search.oninput=filter
  filter()
}
if(!$('.cards'))return
const featured=['medi-desk','oinst','chatlens','kryzo-crm','gg-mouse-pro','yt-thumbnail-grabber','developer-portfolio','evergreen-academy']
const projects=window.KRYZO_PROJECTS
const list=home?featured.map(id=>projects.find(p=>p.id===id)).filter(Boolean):projects
const groups=home?['All','UI/UX Design','Development','Mobile']:['All',...new Set(list.map(p=>p.category))]
const dialog=$('dialog'),grid=$('.cards'),select=$('.tools select'),search=$('.tools input')
let group='All',results=[],current=0
function image(p){
  const img=el('img')
  img.src=(home?'':'../')+p.ogImage.replace(/^\//,'')
  img.width=1280;img.height=720;img.alt=p.name+' preview';img.loading='lazy'
  return img
}
function preview(index){
  current=(index+results.length)%results.length
  const p=results[current],area=el('section'),tags=el('div','','tags'),title=el('h2',p.name)
  title.id='project-name'
  p.technologies.forEach(t=>tags.append(el('span',t)))
  area.append(title,el('p',p.description),tags)
  const actions=el('div','','actions')
  for(const [text,url] of [['Visit website ↗',p.url],['GitHub ↗',p.github]]){
    if(!url)continue
    const a=el('a',text,'btn')
    a.href=url;a.target='_blank';a.rel='noopener';actions.append(a)
  }
  if(p.id==='gg-mouse-pro')actions.append($('#case').content.cloneNode(true))
  area.append(actions)
  const img=image(p);img.loading='eager'
  $('#details').replaceChildren(img,area)
  $('.switch span').textContent=(current+1)+' / '+results.length
  $('.switch').hidden=results.length<=1
  if(!dialog.open)dialog.showModal()
  else if(!motion.matches)$('#details').animate([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'none'}],230)
  dialog.scrollTop=0
}
$('.close').onclick=()=>dialog.close()
$('.prev').onclick=()=>preview(current-1)
$('.next').onclick=()=>preview(current+1)
dialog.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||results.length<2)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();preview(current+(e.key==='ArrowLeft'?-1:1))}
})
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}
for(const name of groups){
  if(home){
    const b=el('button',name)
    b.onclick=()=>{group=name;render()}
    $('.filters').append(b)
  }else select.add(new Option(name==='All'?'All categories':name,name))
}
let selected=-1
const mount=$('.mount')
function focusProject(k,force=false){
 if(!home||(!force&&selected===k))return
 selected=k
 const p=results[k]
 if(!p)return
 all('.project',grid).forEach((b,n)=>b.classList.toggle('chosen',n===k))
 const screen=el('div','','screen')
 const frame=el('div','','browserbar')
 const img=image(p)
 img.loading='eager'
 frame.append(el('i'),el('i'),el('i'),el('span',new URL(p.url).host))
 screen.append(frame,img)
 const tags=el('div','','tags')
 p.technologies.slice(0,4).forEach(t=>tags.append(el('span',t)))
 const desc=el('div','','summary')
 desc.append(el('p',p.shortDescription),tags)
 const art=el('div','','artwork')
 art.append(screen)
 mount.dataset.id=p.id
 mount.setAttribute('aria-label','Open '+p.name)
 mount.replaceChildren(art,desc)
}
if(home){
 const views=all('.views button')
 function view(grid){
  $('.showcase').classList.toggle('tiles',grid)
  views.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(grid))))
 }
 views.forEach((b,j)=>b.onclick=()=>view(j===1))
 mount.onclick=()=>preview(selected)
 mount.onpointermove=e=>{
   if(motion.matches||e.pointerType!=='mouse')return
   const rect=mount.getBoundingClientRect()
   mount.style.setProperty('--yaw',((e.clientX-rect.left)/rect.width-.5)*11+'deg')
   mount.style.setProperty('--pitch',-((e.clientY-rect.top)/rect.height-.5)*10+'deg')
 }
 mount.onpointerleave=()=>{mount.style.setProperty('--yaw','0deg');mount.style.setProperty('--pitch','0deg')}
 const head=$('header')
 const mark=()=>head.classList.toggle('compact',scrollY>24)
 addEventListener('scroll',mark,{passive:true});mark()
}

function render(){
  const q=search?.value.trim().toLowerCase()||''
  for(const b of all('.filters button'))b.setAttribute('aria-pressed',String(b.textContent===group))
  const design=['gg-mouse-pro','oinst','chatlens','developer-portfolio','evergreen-academy']
  results=list.filter(p=>{
    const match=home?(group==='UI/UX Design'?design.includes(p.id):group==='Mobile'?p.id==='evergreen-academy':!['developer-portfolio','evergreen-academy'].includes(p.id)):group===p.category
    return (group==='All'||match)&&[p.name,p.shortDescription,p.description,p.category,...p.technologies].join(' ').toLowerCase().includes(q)
  })
  grid.replaceChildren()
  if(!home)$('output').textContent=results.length+' project'+(results.length===1?'':'s')
  if(!results.length){
    const b=el('button','Clear search and filters','btn')
    b.onclick=()=>{search.value='';group=select.value='All';render();search.focus()}
    grid.append(el('p','No matching projects.'),b)
  }
  results.forEach((p,k)=>{
    const b=el('button','','project'),info=el('div'),title=el('h3',p.name)
    title.append(el('span','↗'));info.append(el('em',p.category),title,el('p',p.shortDescription))
    const pic=el('div','','pic')
    pic.append(image(p))
    b.dataset.id=p.id
    b.append(el('span',String(k+1).padStart(2,'0'),'number'),pic,info)
    if(home){
      b.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')focusProject(k)})
      b.addEventListener('focus',()=>focusProject(k))
    }
    b.onclick=()=>preview(k)
    b.setAttribute('aria-haspopup','dialog')
    b.style.setProperty('--delay',(k%(home?2:3))*55+'ms')
    grid.append(b)
  })
  if(home)focusProject(0,true)
}
if(!home){
  search.oninput=render
  select.onchange=()=>{group=select.value;render()}
}
render()
})()

