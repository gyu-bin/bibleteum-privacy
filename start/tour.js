const tour = document.querySelector('#how')
const stage = tour.querySelector('.playground')
const panels = [...tour.querySelectorAll('.screen')]
const tabs = [...tour.querySelectorAll('[data-scene]')]
const starts = [0, 2, 3, 7]
const steps = [
  t('내가 선택한 시간에, 내가 선택한 앱을 잠가요.','Lock the apps you choose, at the time you choose.'),
  t('습관적으로 앱을 켜다가도, 말씀 읽을 시간에는 성경을 읽게 도와줘요!\n말씀 시작하기를 눌러 보세요.','When you reach for an app out of habit, it nudges you to read first!\nTap Start reading.'),
  t('오늘 읽을 분량을 마치면 잠금이 풀려요.','Finish today’s portion and the lock opens.'),
  t('이제 열려던 앱을 쓸 수 있어요. 며칠째 읽었는지 볼까요?','Now you can use your app. How many days in a row?'),
  t('어제에 이어 오늘도 읽었어요. 오늘의 달란트를 받아 보세요.','You read again today. Collect today’s talents.'),
  t('말씀 한 장을 읽고 2달란트를 받았어요.','One chapter, 2 talents.'),
  t('읽은 날을 달력에서 확인하고 달란트샵으로 가 보세요.','See your reading days on the calendar, then visit the Talent Shop.'),
  t('모은 달란트로 틈이에게 마음에 드는 모자를 씌워 보세요.','Spend your talents on a hat for Teumi.')
]
let frame = 0, scene = 0, explored = false
const motionOff = matchMedia('(prefers-reduced-motion: reduce)')
const hat = document.querySelector('#hat')
const wear = tour.querySelector('[data-action="wear"]')
function showFrame(n, user = true) {
  const hadFocus = panels[frame].contains(document.activeElement)
  const oldScene = scene
  frame = n
  scene = starts.findLastIndex(start => n >= start)
  if (user) explored = true
  tabs.forEach((tab,i) => tab.setAttribute('aria-pressed',String(i === scene)))
  panels.forEach((panel,i) => {panel.hidden = i !== n})
  tour.querySelector('#desc').textContent = steps[n]
  if (hadFocus) panels[n].querySelector('button')?.focus({preventScroll:true})
  if (!motionOff.matches && user && oldScene !== scene) {
    panels[n].animate([{transform:'translateX('+ (scene>oldScene?1:-1)*35 +'%)',opacity:.35},{transform:'none',opacity:1}],{duration:380,easing:'ease-out'})
  }
}
function switchScene(dir) {
  showFrame(starts[(scene+dir+starts.length)%starts.length])
}
function tryHat(btn) {
  const name=btn.getAttribute('aria-label')
  hat.setAttribute('aria-label',t(name+' 착용 모습','Teumi wearing: '+name))
  hat.className=btn.dataset.hat
  tour.querySelectorAll('[data-hat]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
  wear.textContent=t('착용하기','Wear it')
  if (!motionOff.matches) hat.animate([{translate:'0 -30%',opacity:.2},{translate:'0 0',opacity:1}],{duration:330})
}
tour.addEventListener('click', e=>{
  const b=e.target.closest('button')
  if (!b) return
  if (b.hasAttribute('data-scene')) return showFrame(starts[Number(b.dataset.scene)])
  if (b.dataset.dir==='1' && frame<=5) return showFrame(frame+1)
  if (b.dataset.dir) return switchScene(Number(b.dataset.dir))
  if (b.dataset.hat) return tryHat(b)
  if (b.id==='restart' || b.dataset.action==='reset') {
    tryHat(tour.querySelector('[data-hat]'))
    showFrame(0,false)
    explored = false
    return
  }
  if (b.dataset.action==='wear') {
    wear.textContent=tour.querySelector('[data-hat][aria-pressed=true]').getAttribute('aria-label')+t(' 착용 완료 ✓',' on ✓')
    if (!motionOff.matches) hat.parentNode.animate([{scale:1},{scale:1.12},{scale:1}],{duration:450})
    return
  }
  if (b.dataset.action) showFrame(frame+1)
})
tour.addEventListener('keydown',e=>{
  if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
  e.preventDefault()
  switchScene(e.key==='ArrowLeft'?-1:1)
  tabs[scene].focus({preventScroll:true})
})
let horizontalStart
tour.addEventListener('touchstart',e=>{
  horizontalStart=e.touches.length===1?e.touches[0]:null
},{passive:true})
tour.addEventListener('touchcancel',()=>{horizontalStart=null})
tour.addEventListener('touchend',e=>{
  if(!horizontalStart) return
  const dx=horizontalStart.clientX-e.changedTouches[0].clientX
  const dy=horizontalStart.clientY-e.changedTouches[0].clientY
  if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.4) switchScene(Math.sign(dx))
  horizontalStart=null
},{passive:true})
let sideTime=-1000
tour.addEventListener('wheel',e=>{
  if(e.ctrlKey || Math.abs(e.deltaX)<=Math.abs(e.deltaY) || !e.cancelable) return
  e.preventDefault()
  if(Math.abs(e.deltaX)>5 && performance.now()-sideTime>550) switchScene(Math.sign(e.deltaX))
  sideTime=performance.now()
},{passive:false})
// Give a first downward gesture a visible horizontal cue, always permit an explicit exit.
let cueUntil = 0
function cueTour() {
  if (explored || motionOff.matches || tour.getBoundingClientRect().height > innerHeight+2) return false
  if (cueUntil) return performance.now()<cueUntil
  cueUntil=performance.now()+850
  tour.querySelector('.pager').animate([{translate:'0'},{translate:'12px',color:'#c43852'},{translate:'0'}],{duration:700})
  return true
}
showFrame(0,false)
const modes=[...document.querySelectorAll('.modes button')]
const words=t(['나는 시편, 친구는 요한복음.','각자 오늘 분량을 읽고 서로 응원을 보내요.'],['You read Psalms, your friend reads John.','Each finishes today’s portion and cheers the other on.'])
modes.forEach((btn,i)=>btn.onclick=()=>{
  modes.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)))
  document.querySelectorAll('.group-preview img').forEach((img,j)=>{img.hidden=i!==j})
  const copy=i?t(['친구, 가족, 교회 소그룹과 같은 읽기표로 시작해요.','같은 본문을 읽고 서로의 진도를 확인해요.'],['Start one plan with friends, family or your church group.','Read the same passage and see each other’s progress.']):words
  document.querySelector('#mode-text').replaceChildren(copy[0],document.createElement('br'),copy[1])
})
