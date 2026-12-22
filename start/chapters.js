const chapters = [...document.querySelectorAll('main > section')]
const links = document.querySelectorAll('nav a')
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
function currentChapter() {
  return chapters.findIndex(el => el.getBoundingClientRect().bottom > innerHeight / 2)
}
function markChapter() {
  const current = chapters[currentChapter()]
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
  if (modal.open || comparison.open || reduceMotion.matches || event.ctrlKey || event.shiftKey ||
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

const notice = document.querySelector('.notice')
document.querySelector('.share').onclick = async () => {
  const url = new URL(location.origin + location.pathname)
  if (query.has('src')) url.searchParams.set('src', source)
  try {
    if (navigator.share) return await navigator.share({title:document.title, url:url.href})
    await navigator.clipboard.writeText(url.href)
    notice.textContent = '사전예약 링크를 복사했어요.'
    setTimeout(() => { notice.textContent = '' }, 2400)
  } catch (error) {
    if (error.name !== 'AbortError') prompt('링크를 복사해 주세요.', url.href)
  }
}

// Short swipes on a full-screen chapter should turn a page even before the halfway point.
// Leave pinch zoom, edge navigation and overflow content to the browser.
let swipe
addEventListener('touchstart', e => {
  swipe = null
  if (e.touches.length !== 1 || reduceMotion.matches || modal.open || comparison.open || moving) return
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
  if (swipe && Math.abs(swipe.dy) >= 48 && !modal.open && !comparison.open) {
    const next = chapters[swipe.index + Math.sign(swipe.dy)]
    if (chapters[swipe.index] === tour && swipe.dy > 0 && cueTour()) {swipe = null; return}
    next?.scrollIntoView({block:swipe.dy > 0 ? 'start' : 'end'})
  }
  swipe = null
})
