const chapters = [...document.querySelectorAll('main > section')]
const links = document.querySelectorAll('nav a')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
function currentChapter() {
  return chapters.findIndex(el => el.getBoundingClientRect().bottom > innerHeight / 2)
}
function markChapter() {
  const current = chapters[currentChapter()]
  // The FAQ and closing actions share a tall section. Allow free scrolling to the footer.
  document.documentElement.classList.toggle('at-faq', current?.id === 'faq')
  links.forEach(link => {
    if (current && link.hash === '#' + current.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
addEventListener('scroll', markChapter, {passive: true})
markChapter()
new IntersectionObserver(([entry])=>{
  entry.target.classList.toggle('in-view',entry.intersectionRatio>=.25)
},{threshold:.25}).observe(document.querySelector('#story'))

// Native snap on touch. Group wheel momentum into one turn, keeping tall chapters scrollable.
let wheelTimer, moving = false, distance = 0
addEventListener('wheel', event => {
  if (modal.open || sendDialog.open || comparison.open || reduceMotion.matches || event.ctrlKey || event.shiftKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) || !event.cancelable) return
  const i = currentChapter()
  if (i < 0) return
  const rect = chapters[i].getBoundingClientRect()
  const direction = Math.sign(event.deltaY)
  if (!moving && (direction > 0 ? rect.bottom > innerHeight + 2 : rect.top < -2)) return
  const next = chapters[i + direction]
  if (!next && !moving) return
  event.preventDefault()
  clearTimeout(wheelTimer)
  wheelTimer = setTimeout(() => { moving = false; distance = 0 }, moving ? 420 : 220)
  if (moving) return
  distance += event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1)
  if (Math.abs(distance) < 12) return
  if (chapters[i] === tour && direction > 0 && cueTour()) { distance = 0; return }
  moving = true
  clearTimeout(wheelTimer)
  wheelTimer = setTimeout(() => { moving = false; distance = 0 }, 700)
  next.scrollIntoView({block: direction > 0 ? 'start' : 'end'})
}, {passive: false})

const sendDialog=document.querySelector('#send-link')
const shareStatus=sendDialog.querySelector('[role=status]')
const inviteUrl='https://bibleteum.com/start/?src=friends'
const invitation={title:document.querySelector('meta[property="og:title"]').content,url:inviteUrl}
let card
function openShare(){
  sendDialog.showModal()
  sendDialog.querySelector('[data-send=more]').hidden=!navigator.share
  shareStatus.textContent=navigator.share?t('공유 메뉴에서 원하는 앱을 선택해 주세요.','Choose an app from the share menu.'):t('링크를 복사하거나 이미지를 저장해 친구에게 보내세요.','Copy the link or save the image and send it to a friend.')
  if(!card && navigator.canShare){
    fetch('new-year-2027.jpg').then(r=>r.ok?r.blob():null).then(blob=>{
      if(blob?.type==='image/jpeg')card=new File([blob],'bibleteum-2027.jpg',{type:blob.type})
    }).catch(()=>{})
  }
}
document.querySelector('.share').onclick=openShare
async function copyInvite(message){
  try{
    await navigator.clipboard.writeText(inviteUrl)
    shareStatus.textContent=message
  }catch{
    prompt(t('링크를 복사해 주세요.','Copy this link.'),inviteUrl)
  }
}
sendDialog.querySelector('.send-actions').addEventListener('click',sendInvite)
sendDialog.querySelector('[data-send=more]').onclick=sendInvite
async function sendInvite(event){
  const action=event.target.closest('[data-send]')?.dataset.send
  if(!action)return
  if(action==='copy')return copyInvite(t('사전예약 링크를 복사했어요.','Pre-registration link copied.'))
  const instagram=action==='instagram'
  const app=instagram?t('인스타그램','Instagram'):action==='kakao'?t('카카오톡','KakaoTalk'):t('원하는 앱','your app')
  const fallback=t('링크를 복사했어요. '+app+'에 붙여 넣어 주세요.','Link copied. Paste it into '+app+'.')
  if(!navigator.share)return copyInvite(fallback)
  const withCard=instagram && card && navigator.canShare?.({files:[card]})
  try{
    await navigator.share(withCard?{files:[card],text:invitation.title+' '+inviteUrl}:invitation)
    shareStatus.textContent=withCard?t('스토리에 링크를 추가하려면 링크 복사를 눌러 주세요.','To add the link to your story, tap Copy link.'):''
  }catch(error){
    if(error.name!=='AbortError')await copyInvite(fallback)
  }
}

// Short swipes on a full-screen chapter should turn a page even before the halfway point.
// Leave pinch zoom, edge navigation and overflow content to the browser.
let swipe
addEventListener('touchstart', e => {
  swipe = null
  if (e.touches.length !== 1 || reduceMotion.matches || modal.open || sendDialog.open || comparison.open || moving) return
  const point = e.touches[0]
  if (point.clientX < 24 || point.clientX > innerWidth - 24) return
  const index = currentChapter()
  if (index < 0) return
  const rect = chapters[index].getBoundingClientRect()
  if (Math.abs(rect.top) > 2 || rect.height > innerHeight + 2) return
  swipe = {x: point.clientX, y: point.clientY, index, dy: 0}
}, {passive:true})
addEventListener('touchmove', e => {
  if (!swipe) return
  if (e.touches.length !== 1 || !e.cancelable) { swipe = null; return }
  const point = e.touches[0]
  swipe.dy = swipe.y - point.clientY
  if (Math.abs(point.clientX - swipe.x) > Math.abs(swipe.dy)) { swipe = null; return }
  if (chapters[swipe.index + Math.sign(swipe.dy)]) e.preventDefault()
}, {passive:false})
addEventListener('touchcancel', () => { swipe = null })
addEventListener('touchend', () => {
  if (swipe && Math.abs(swipe.dy) >= 48 && !modal.open && !sendDialog.open && !comparison.open) {
    const next = chapters[swipe.index + Math.sign(swipe.dy)]
    if (chapters[swipe.index] === tour && swipe.dy > 0 && cueTour()) {swipe = null; return}
    next?.scrollIntoView({block:swipe.dy > 0 ? 'start' : 'end'})
  }
  swipe = null
})
