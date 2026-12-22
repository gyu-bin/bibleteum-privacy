const providers={kakao:'카카오',google:'Google',apple:'Apple'}
const api='https://hwpatbgcutwjjgymfhiq.supabase.co/functions/v1/preorder-2027/'
const query=new URLSearchParams(location.search),source=(query.get('src')||query.get('utm_source')||'direct').toLowerCase()
let config
// PD-1058: in-app browsers (Instagram, Threads, KakaoTalk …) block Google sign-in, so Google opens a guide there instead.
const ua=navigator.userAgent,inApp=/KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Barcelona|Threads|NAVER\(inapp|Line\/|DaumApps|everytimeApp|; wv\)/i.test(ua)
const android=/Android/i.test(ua),mobile=android||/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
// On a phone (outside KakaoTalk, whose own browser is already signed in) Kakao goes through the SDK so KakaoTalk opens for one-tap sign-in.
const kakaoKey='f4d40a9e089f12d1df706ba95087cb47',kakaoTalk=mobile&&!/KAKAOTALK/i.test(ua) // KakaoTalk-app sign-in everywhere on phones except inside KakaoTalk (already signed in there). Instagram/Threads browsers have no Kakao session, so the in-browser page asked for ID/PW (2026-12-22). iCloud Private Relay in Safari makes Kakao refuse it (error 700)
// iPhone Instagram·Threads browsers: Google is blocked there and nothing opens Safari for the page, so the login box says so
// first and a Google tap points at the app's ··· menu (2026-12-22).
// Instagram only: the Google button is left out (user, 2026-12-22). Threads keeps the banner and arrow guide.
const instagram=/Instagram/i.test(ua)&&!/Barcelona|Threads/i.test(ua)
const menuOnly=inApp&&!android&&!instagram&&!/KAKAOTALK/i.test(ua)
const startUrl=(key,extra='')=>api+'start?provider='+key+'&src='+encodeURIComponent(source)+extra
function box(html){
  content.innerHTML=html
  if(!modal.open)modal.showModal()
}
function login(){
 if(!config)return box('<h2>예약 연결을 확인하고 있어요</h2><p>잠시 후 다시 시도해 주세요.</p><button class="cta" onclick="location.reload()">새로고침</button>')
 if(config.closed)return box('<h2>사전예약이 끝났어요</h2><a class="action" href="https://bibleteum.com/get/">앱 다운로드</a>')
 if(!config.providers.length)return box('<img src="gift.webp" alt=""><h2>사전예약을 준비하고 있어요</h2><p>지금은 예약이 접수되지 않아요.<br>바이블틈 인스타그램에서 소식을 확인해 주세요.</p>'+insta)
 if(kakaoTalk&&config.providers.includes('kakao'))kakaoPrepare()
 const banner=menuOnly&&config.providers.includes('google')?'<p class="inapp-note">이 앱 안에서는 <b>Google 로그인이 안 돼요.</b> 카카오·Apple은 바로 돼요.<br>Google은 <b>··· → 외부 브라우저에서 열기</b></p>':''
 const note=instagram&&config.providers.includes('google')?'<small class="reservation-info">Google 계정으로 예약하려면<br><b>··· → 외부 브라우저에서 열기</b></small>':''
 const order=menuOnly?['kakao','apple','google']:Object.keys(providers)
 box('<h2>바이블틈 사전예약</h2><p>바이블틈에서 사용할 계정으로 로그인해 주세요.</p>'+banner+order.filter(key=>config.providers.includes(key)&&!(instagram&&key==='google')).map(key=>[key,providers[key]]).map(([key,label])=>'<a class="action provider '+key+(key==='google'&&menuOnly?' blocked':'')+'" href="'+(key==='google'&&inApp?'#':startUrl(key)).replace(/&/g,'&amp;')+'"'+(key==='google'&&inApp?' onclick="return googleHelp()"':key==='kakao'&&kakaoTalk?' onclick="return kakaoTap()"':'')+'>'+label+(key==='google'&&menuOnly?'는 Safari에서':'로 계속하기')+'</a>').join('')+note+'<small class="reservation-info">전화번호는 받지 않아요.<br>예약 확인과 선물 지급을 위해 로그인 방식과<br>유입 경로, 예약 시각을 저장해요.<br>계정 식별값은 해시로 바꿔 저장해요.</small><small class="login-help">로그인이 안 되나요?<br>Safari나 Chrome에서 이 페이지를 열어 주세요.</small><a class="policy" target="_blank" rel="noopener" href="https://bibleteum.com/privacy/#preorder">개인정보처리방침</a>')
}
const insta='<a class="action insta" href="https://www.instagram.com/bible_teum/" rel="noopener noreferrer" target="_blank">인스타그램 팔로우하기 ↗</a>'
function finish(receipt){
 const name=providers[receipt.provider]
 if(!name||!['existing','saved'].includes(receipt.result))return retry()
 const channel='<a class="action kakao" href="https://pf.kakao.com/_sbkDX" target="_blank" rel="noopener noreferrer">카카오톡 채널 추가하기 ↗</a>'
 const title=receipt.result==='existing'?'이미 사전예약한 계정이에요':'사전예약이 완료되었어요'
 box('<div class="receipt"><img src="gift.webp" alt=""><h2>'+title+'</h2>'+
   '<p>1월 1일에 앱을 다운로드한 뒤<br><b>사전예약 때와 같은 '+name+' 계정</b>으로<br>로그인해 주세요.</p>'+
   '<hr><p>1월 1일에 앱이 출시되면 바로 알려드릴게요.<br>소식을 받을 채널을 하나 선택해 주세요.</p>'+
   channel+insta+'<button class="invite" onclick="openShare()">함께 성경 읽을 친구들에게 공유하기</button></div>')
}
function escapeGuide(){
 let view=document.getElementById('escape')
 if(!view){
  view=document.createElement('dialog');view.id='escape';view.setAttribute('aria-label','외부 브라우저에서 여는 방법')
  view.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 58C34 56 50 38 52 10M38 20 52 8l8 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><h2>오른쪽 위 ··· 를 누르고<br>외부 브라우저에서 열기</h2><p>Safari에서 열면 Google 로그인이 돼요.<br>(Safari로 열기라고 보일 수도 있어요)</p><button type="button" class="copy" onclick="copyPage(this)">페이지 주소 복사하기</button><button type="button" class="back" onclick="this.closest(\'dialog\').close()">카카오·Apple로 예약하기</button>'
  document.body.append(view)
 }
 view.showModal()
}
function googleHelp(){
 if(menuOnly){escapeGuide();return false}
 const page='https://bibleteum.com/start/?src='+encodeURIComponent(source)
 const open=/KAKAOTALK/i.test(ua)?'<a class="action" href="kakaotalk://web/openExternal?url='+encodeURIComponent(page)+'">기본 브라우저에서 열기</a>'
  :'<a class="action" href="intent://bibleteum.com/start/?src='+encodeURIComponent(source)+'#Intent;scheme=https;package=com.android.chrome;end">Chrome에서 열기</a>' // iPhone apps use escapeGuide above
 box('<h2>Google 로그인은 이 앱 안에서 열리지 않아요</h2><p>Google이 인스타그램·카카오톡 같은 앱 안 브라우저에서는 로그인을 막고 있어요.<br>Safari나 Chrome에서 이 페이지를 열거나 다른 계정으로 예약해 주세요.</p>'+open+
  '<button class="action" type="button" onclick="copyPage(this)">페이지 주소 복사하기</button><button class="skip" type="button" onclick="login()">다른 계정으로 예약하기</button>')
 return false
}
function copyPage(button){
 navigator.clipboard?.writeText('https://bibleteum.com/start/?src='+encodeURIComponent(source)).then(()=>{button.textContent='주소를 복사했어요'},()=>{button.textContent='bibleteum.com/start'})
}
// One tap: the SDK and a signed state are ready before the tap, so the tap itself opens KakaoTalk.
// Until both are ready (or if anything fails) the link's own address runs the web sign-in instead.
let kakaoState=null,kakaoAt=0
function loadKakao(){
 return window.Kakao?Promise.resolve():new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'
  script.integrity='sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'
  script.crossOrigin='anonymous'
  script.onload=resolve;script.onerror=reject
  document.head.append(script)
 })
}
function kakaoPrepare(){
 if(kakaoState&&Date.now()-kakaoAt<480000)return
 Promise.all([loadKakao(),fetch(api+'state?src='+encodeURIComponent(source),{cache:'no-store'}).then(r=>r.json())]).then(([,obj])=>{
  if(typeof obj.state!=='string')return
  if(!Kakao.isInitialized())Kakao.init(kakaoKey)
  kakaoState=obj.state;kakaoAt=Date.now()
 }).catch(()=>{})
}
function kakaoTap(){
 if(!kakaoState||Date.now()-kakaoAt>540000||!window.Kakao)return true
 try{Kakao.Auth.authorize({redirectUri:api+'return',state:kakaoState,throughTalk:true});kakaoWait();return false}catch{return true}
}
// Some in-app browsers (Discord …) stop the page while KakaoTalk is open and never finish the KakaoTalk sign-in, and
// tapping KakaoTalk again only loops (2026-12-22). So the page says at once what still works there: the Kakao account
// sign-in inside this browser (finishes here) or opening the page in Safari/Chrome. Safari moves on by itself.
function kakaoWait(){
 box('<h2>카카오톡에서 확인을 눌러 주세요</h2><p>확인을 누른 뒤 이 화면으로 돌아오면<br>예약이 바로 끝나요.</p><small class="login-help">돌아왔는데 10초가 지나도 그대로라면<br><a href="'+startUrl('kakao').replace(/&/g,'&amp;')+'">카카오 계정으로 로그인하기</a></small><button class="skip" type="button" onclick="login()">처음으로</button>')
}
// Pages cached before the one-tap change come back with ?kakao=<state>: show a button, as iPhone opens apps only from a tap.
function kakaoSdk(state){
 const web=()=>{location.href=startUrl('kakao')}
 const open=()=>{try{if(!Kakao.isInitialized())Kakao.init(kakaoKey);Kakao.Auth.authorize({redirectUri:api+'return',state,throughTalk:true})}catch{web()}}
 loadKakao().then(()=>{
  box('<h2>카카오톡에서 확인해 주세요</h2><p>아래 버튼을 누르면 카카오톡이 열려요.<br>동의하면 바로 예약이 끝나요.</p><button class="action provider kakao" type="button" id="kakao-open">카카오톡으로 계속하기</button><button class="skip" type="button" id="kakao-web">카카오 계정으로 로그인하기</button>')
  document.getElementById('kakao-open').onclick=open;document.getElementById('kakao-web').onclick=web
 },web)
}
function retry(){box('<h2>예약을 확인하지 못했어요</h2><p>같은 계정으로 다시 시도해 주세요.<br>중복으로 접수되지 않아요.</p><button class="cta" onclick="login()">다시 확인하기</button>')}
async function init(){
 const r=await fetch(api+'config',{cache:'no-store'})
 if(!r.ok)throw Error()
 const obj=await r.json()
 if(!Array.isArray(obj.providers))throw Error()
 config=obj
 if(kakaoTalk&&!obj.closed&&obj.providers.includes('kakao'))kakaoPrepare()
 if(!obj.closed&&obj.providers.length)document.querySelectorAll('main .cta').forEach(el=>{el.textContent='무료로 사전예약하기';el.nextElementSibling.textContent='간편 로그인 한 번이면 예약 완료!'})
 if(obj.closed||!obj.providers.length){
 document.querySelectorAll('main .cta').forEach(el=>{el.textContent=obj.closed?'앱 다운로드 안내':'출시 소식 보기';el.nextElementSibling.textContent=obj.closed?'사전예약이 종료되었어요.':'사전예약은 곧 시작해요.'})
 }
 if(/^[0-9a-f-]{36}$/.test(query.get('kakao')||'')){history.replaceState(null,'',location.pathname);return kakaoSdk(query.get('kakao'))}
 if(query.has('reserved')||query.has('error')){
 history.replaceState(null,'',location.pathname)
 if(query.has('reserved'))finish({provider:query.get('p'),result:query.get('r')})
 else if(query.get('error')==='closed'||query.get('error')==='setup')login()
 else retry()
 }
}
init().catch(()=>{document.querySelectorAll('main .cta').forEach(b=>{b.textContent='연결 재시도';b.nextElementSibling.textContent='인터넷 연결을 확인한 뒤 다시 열어 주세요.';b.onclick=()=>location.reload()})})
