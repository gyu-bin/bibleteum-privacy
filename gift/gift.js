/* global Kakao */
// PD-1167 survey gift: the personal link is bibleteum.com/gift/#TOKEN. The token stays after '#', so it is not sent to the web
// server, and goes only to the sign-in function. Sign-in, account search and the gift itself happen on the server.
const api='https://hwpatbgcutwjjgymfhiq.supabase.co/functions/v1/preorder-2027/'
const kakaoKey='f4d40a9e089f12d1df706ba95087cb47'
const names={kakao:'카카오',google:'Google',apple:'Apple'}
const content=document.getElementById('content')
const query=new URLSearchParams(location.search)
const token=decodeURIComponent(location.hash.slice(1)).trim().toUpperCase()
const valid=/^[A-HJ-NP-Z2-9]{12}$/.test(token)
const ua=navigator.userAgent
const talk=/KAKAOTALK/i.test(ua)
// Google refuses to sign in inside other apps' browsers.
const inApp=/KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Barcelona|Threads|NAVER\(inapp|Line\/|DaumApps|; wv\)/i.test(ua)
const mobile=/Android|iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
const page='https://bibleteum.com/gift/#'+token
const help='<small>잘 안 되면 문자에 답장으로 알려 주세요.</small>'
let providers=[]

const start=key=>api+'start?provider='+key+'&gift='+token
function show(html){content.innerHTML=html;scrollTo(0,0)}
function on(id,run){const el=document.getElementById(id);if(el)el.onclick=run}

function buttons(){
  return providers.map(key=>'<a class="button '+key+'" id="with-'+key+'" href="'+start(key).replace(/&/g,'&amp;')+'">'+names[key]+'로 로그인</a>').join('')
}
function wire(){
  on('with-kakao',()=>kakaoTap())
  if(inApp)on('with-google',()=>{googleHelp();return false})
  if(mobile&&!talk&&providers.includes('kakao'))kakaoPrepare()
}
function login(){
  show('<h1>설문에 참여해 주셔서 감사해요</h1><p><b>앱에서 쓰는 계정</b>으로 로그인하면<br>선물을 바로 넣어 드려요.</p>'+gifts+buttons()+
    '<small>링크 하나로 한 계정만 받을 수 있어요.<br>선물을 넣기 위해 받은 계정과 시각을 저장해요.<br><a href="https://bibleteum.com/privacy/" target="_blank" rel="noopener">개인정보처리방침</a></small>')
  wire()
}
const gifts='<ul class="gifts"><li><b>바이블틈 플러스</b><span>2월 28일까지</span></li><li><b>우수 테스터 꾸미기</b><span>목도리 · 배경 · 테두리</span></li></ul>'

const results={
  granted:()=>show('<h1>선물을 넣어 드렸어요</h1><p>앱을 열면 플러스를 바로 쓸 수 있어요.</p>'+gifts+
    '<a class="button main" href="veruon://">바이블틈 열기</a><a class="button" href="https://bibleteum.com/">앱 설치하기</a><small>꾸미기는 앱을 최신으로 업데이트하면<br>달란트샵에서 볼 수 있어요.</small>'),
  existing:()=>show('<h1>이미 선물을 받은 계정이에요</h1><p>앱에서 플러스를 쓸 수 있어요.</p>'+gifts+
    '<a class="button main" href="veruon://">바이블틈 열기</a><a class="button" href="https://bibleteum.com/">앱 설치하기</a><small>꾸미기는 앱을 최신으로 업데이트하면<br>달란트샵에서 볼 수 있어요.</small>'),
  no_account:p=>{
    show('<h1>이 '+(names[p]||'로그인')+' 계정으로<br>가입한 기록이 없어요</h1><p>앱의 설정 → 내 프로필에서 로그인 방법을 확인하고, <b>같은 방법으로</b> 다시 로그인해 주세요.<br>링크는 그대로 쓸 수 있어요.</p><div style="margin-top:22px">'+buttons()+'</div><small>앱에서 로그인한 적이 없다면 앱에서 먼저 로그인해 주세요.<br>이메일로 가입했다면 문자에 답장으로 알려 주세요.</small>')
    wire()
  },
  used:()=>show('<h1>다른 계정이 이미 쓴 링크예요</h1><p>링크 하나로 한 계정만 받을 수 있어요.<br>본인이 받은 게 아니라면 문자에 답장으로 알려 주세요.</p>'),
  expired:()=>show('<h1>선물 받는 기간이 끝났어요</h1><p>2월 28일까지 받을 수 있는 링크였어요.</p>'),
  invalid:()=>show('<h1>링크를 다시 확인해 주세요</h1><p>주소가 중간에 잘렸을 수 있어요.<br>문자로 받은 링크를 처음부터 끝까지 눌러 열어 주세요.</p>'+help),
  retry:()=>{
    show('<h1>로그인을 끝내지 못했어요</h1><p>한 번 더 시도해 주세요. 링크는 그대로 쓸 수 있어요.</p><button class="button main" id="again">다시 로그인하기</button>'+help)
    on('again',login)
  }
}

function googleHelp(){
  show('<h1>Google 로그인은<br>이 앱 안에서 열리지 않아요</h1><p>Safari나 Chrome에서 링크를 열어 주세요.</p><div style="margin-top:22px">'+
    (talk?'<a class="button main" href="kakaotalk://web/openExternal?url='+encodeURIComponent(page)+'">기본 브라우저에서 열기</a>':'')+
    '<button class="button" id="copy">링크 복사하기</button><button class="button" id="back">다른 계정으로 로그인하기</button></div>')
  on('copy',e=>{
    const done=text=>{e.target.textContent=text}
    if(!navigator.clipboard)return done('문자에서 링크를 길게 눌러 복사해 주세요')
    navigator.clipboard.writeText(page).then(()=>done('링크를 복사했어요'),()=>done('문자에서 링크를 길게 눌러 복사해 주세요'))
  })
  on('back',login)
}

// As on the pre-registration page (PD-1058): the SDK and a signed state are ready before the tap, so the tap opens KakaoTalk.
// Until both are ready, or if anything fails, the button's own address signs in on the web.
let kakaoState=null,kakaoAt=0
function kakaoPrepare(){
  if(kakaoState&&Date.now()-kakaoAt<480000)return
  const sdk=window.Kakao?Promise.resolve():new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'
    script.integrity='sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'
    script.crossOrigin='anonymous'
    script.onload=resolve;script.onerror=reject
    document.head.append(script)
  })
  Promise.all([sdk,fetch(api+'state?gift='+token,{cache:'no-store'}).then(r=>r.json())]).then(([,obj])=>{
    if(typeof obj.state!=='string')return
    if(!Kakao.isInitialized())Kakao.init(kakaoKey)
    kakaoState=obj.state;kakaoAt=Date.now()
  }).catch(()=>{})
}
function kakaoTap(){
  if(!kakaoState||Date.now()-kakaoAt>540000||!window.Kakao)return true
  try{Kakao.Auth.authorize({redirectUri:api+'return',state:kakaoState,throughTalk:true})}catch{return true}
  show('<h1>카카오톡에서<br>확인을 눌러 주세요</h1><p>확인을 누르고 이 화면으로 돌아오면<br>선물이 바로 들어가요.</p><small>돌아왔는데 10초가 지나도 그대로라면<br><a href="'+start('kakao').replace(/&/g,'&amp;')+'">카카오 계정으로 로그인하기</a></small><button class="button" id="back">처음으로</button>')
  on('back',login)
  return false
}

async function init(){
  const result=query.get('r'),provider=query.get('p')
  if(location.search)history.replaceState(null,'',location.pathname+location.hash)
  if(!valid)return result==='retry'?show('<h1>로그인을 끝내지 못했어요</h1><p>문자로 받은 링크를 다시 열어 주세요.<br>링크는 그대로 쓸 수 있어요.</p>'+help):results.invalid()
  if(Object.hasOwn(results,result||'')&&!['no_account','retry'].includes(result))return results[result](provider)
  const r=await fetch(api+'config',{cache:'no-store'})
  if(!r.ok)throw Error()
  const obj=await r.json()
  providers=Object.keys(names).filter(key=>obj.providers.includes(key))
  if(!providers.length)throw Error()
  if(result==='no_account'||result==='retry')return results[result](provider)
  login()
}
// Opening the link again in the same tab changes only what follows '#'.
addEventListener('hashchange',()=>location.reload())
init().catch(()=>{
  show('<h1>연결하지 못했어요</h1><p>인터넷 연결을 확인한 뒤 다시 시도해 주세요.</p><button class="button main" id="reload">다시 시도하기</button>')
  on('reload',()=>location.reload())
})
