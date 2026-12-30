const providers={kakao:t('카카오','Kakao'),google:'Google',apple:'Apple'}
const api='https://hwpatbgcutwjjgymfhiq.supabase.co/functions/v1/preorder-2027/'
const query=new URLSearchParams(location.search)
// PD-1090: an address without ?src= still says which app's browser it was opened in (in_…) or which site linked here
// (from_…). Only that name is kept, never the address. Sign-in pages we come back from are not a source.
function detectSource(agent,referrer){
 const app=[['threads',/Barcelona|Threads/i],['instagram',/Instagram/i],['kakaotalk',/KAKAOTALK/i],['naver',/NAVER\(inapp/i],['line',/ Line\//i],['daum',/DaumApps/i],['everytime',/everytimeApp/i],['facebook',/FBAN|FBAV|FB_IAB/i]].find(([,test])=>test.test(agent))
 if(app)return 'in_'+app[0]
 let host='';try{host=new URL(referrer).hostname}catch{}
 const site=[['threads',/(^|\.)threads\.(com|net)$/],['instagram',/(^|\.)instagram\.com$/],['facebook',/(^|\.)facebook\.com$/],['naver',/(^|\.)naver\.com$/],['daum',/(^|\.)daum\.net$/],['google',/^(www\.)?google\.[a-z.]+$|^com\.google\.android\.googlequicksearchbox$/],['youtube',/(^|\.)youtube\.com$/],['x',/^(t\.co|x\.com|twitter\.com)$/],['discord',/(^|\.)discord\.com$|^com\.discord$/],['homepage',/^(www\.)?bibleteum\.com$/]].find(([,test])=>test.test(host))
 return site?'from_'+site[0]:'direct'
}
const source=(query.get('src')||query.get('utm_source')||detectSource(navigator.userAgent,document.referrer)).toLowerCase()
let config
// PD-1058: in-app browsers (Instagram, Threads, KakaoTalk …) block Google sign-in, so Google opens a guide there instead.
const ua=navigator.userAgent
// Instagram is treated like a normal browser: Google stays, with no warning (user, 2026-12-22). Threads keeps the guide.
const instagram=/Instagram/i.test(ua)&&!/Barcelona|Threads/i.test(ua)
const inApp=!instagram&&/KAKAOTALK|FBAN|FBAV|FB_IAB|Barcelona|Threads|NAVER\(inapp|Line\/|DaumApps|everytimeApp|; wv\)/i.test(ua)
const android=/Android/i.test(ua),mobile=android||/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
// On a phone (outside KakaoTalk, whose own browser is already signed in) Kakao goes through the SDK so KakaoTalk opens for one-tap sign-in.
const kakaoKey='f4d40a9e089f12d1df706ba95087cb47',kakaoTalk=mobile&&!/KAKAOTALK/i.test(ua) // KakaoTalk-app sign-in everywhere on phones except inside KakaoTalk (already signed in there). Instagram/Threads browsers have no Kakao session, so the in-browser page asked for ID/PW (2026-12-22). iCloud Private Relay in Safari makes Kakao refuse it (error 700)
// iPhone Instagram·Threads browsers: Google is blocked there and nothing opens Safari for the page, so the login box says so
// first and a Google tap points at the app's ··· menu (2026-12-22).
const menuOnly=inApp&&!android&&!/KAKAOTALK/i.test(ua)
const startUrl=(key,extra='')=>api+'start?provider='+key+'&src='+encodeURIComponent(source)+extra
function box(html){
  content.innerHTML=html
  if(!modal.open)modal.showModal()
}
function login(){
 if(!config)return box(t('<h2>예약 연결을 확인하고 있어요</h2><p>잠시 후 다시 시도해 주세요.</p><button class="cta" onclick="location.reload()">새로고침</button>','<h2>Connecting…</h2><p>Please try again in a moment.</p><button class="cta" onclick="location.reload()">Reload</button>'))
 if(config.closed)return box(t('<h2>사전예약이 끝났어요</h2><a class="action" href="https://bibleteum.com/get/">앱 다운로드</a>','<h2>Pre-registration has ended</h2><a class="action" href="https://bibleteum.com/get/">Download the app</a>'))
 if(!config.providers.length)return box(t('<img src="gift.webp" alt=""><h2>사전예약을 준비하고 있어요</h2><p>지금은 예약이 접수되지 않아요.<br>바이블틈 인스타그램에서 소식을 확인해 주세요.</p>','<img src="gift.webp" alt=""><h2>Pre-registration is coming soon</h2><p>We are not taking registrations yet.<br>Follow Bible Margin on Instagram for news.</p>')+insta)
 if(kakaoTalk&&config.providers.includes('kakao'))kakaoPrepare()
 const banner=menuOnly&&config.providers.includes('google')?t('<p class="inapp-note">이 앱 안에서는 <b>Google 로그인이 안 돼요.</b> 카카오·Apple은 바로 돼요.<br>Google은 <b>··· → 외부 브라우저에서 열기</b></p>','<p class="inapp-note"><b>Google sign-in does not work inside this app.</b> Kakao and Apple do.<br>For Google: <b>··· → Open in external browser</b></p>'):''
 const order=menuOnly?['kakao','apple','google']:Object.keys(providers)
 box(t('<h2>바이블틈 사전예약</h2><p>바이블틈에서 사용할 계정으로 로그인해 주세요.</p>','<h2>Pre-register for Bible Margin</h2><p>Sign in with the account you will use in the app.</p>')+banner+order.filter(key=>config.providers.includes(key)).map(key=>[key,providers[key]]).map(([key,label])=>'<a class="action provider '+key+(key==='google'&&menuOnly?' blocked':'')+'" href="'+(key==='google'&&inApp?'#':startUrl(key)).replace(/&/g,'&amp;')+'"'+(key==='google'&&inApp?' onclick="return googleHelp()"':key==='kakao'&&kakaoTalk?' onclick="return kakaoTap()"':'')+'>'+(key==='google'&&menuOnly?t(label+'는 Safari에서',label+' in Safari'):t(label+'로 계속하기','Continue with '+label))+'</a>').join('')+t('<small class="reservation-info">전화번호는 받지 않아요.<br>예약 확인과 선물 지급을 위해 닉네임(이름),<br>로그인 방식, 유입 경로, 예약 시각을 저장해요.<br>계정 식별값은 해시로 바꿔 저장해요.</small><small class="login-help">로그인이 안 되나요?<br>Safari나 Chrome에서 이 페이지를 열어 주세요.</small><a class="policy" target="_blank" rel="noopener" href="https://bibleteum.com/privacy/#preorder">개인정보처리방침</a>','<small class="reservation-info">We never ask for your phone number.<br>To confirm your registration and give the gifts we save your nickname (name),<br>sign-in method, where you came from and the time.<br>Your account ID is stored only as a hash.</small><small class="login-help">Trouble signing in?<br>Open this page in Safari or Chrome.</small><a class="policy" target="_blank" rel="noopener" href="https://bibleteum.com/privacy/#preorder-en">Privacy Policy</a>'))
}
const insta=t('<a class="action insta" href="https://www.instagram.com/bible_teum/" rel="noopener noreferrer" target="_blank">인스타그램 팔로우하기 ↗</a>','<a class="action insta" href="https://www.instagram.com/bible_teum/" rel="noopener noreferrer" target="_blank">Follow on Instagram ↗</a>')
function finish(receipt){
 const name=providers[receipt.provider]
 if(!name||!['existing','saved'].includes(receipt.result))return retry()
 const channel=t('<a class="action kakao" href="https://pf.kakao.com/_sbkDX" target="_blank" rel="noopener noreferrer">카카오톡 채널 추가하기 ↗</a>','<a class="action kakao" href="https://pf.kakao.com/_sbkDX" target="_blank" rel="noopener noreferrer">Add our KakaoTalk channel ↗</a>')
 const title=receipt.result==='existing'?t('이미 사전예약한 계정이에요','This account is already registered'):t('사전예약이 완료되었어요','You are pre-registered')
 box('<div class="receipt"><img src="gift.webp" alt=""><h2>'+title+'</h2>'+
   t('<p>1월 1일에 앱을 다운로드한 뒤<br><b>사전예약 때와 같은 '+name+' 계정</b>으로<br>로그인해 주세요.</p>','<p>Download the app on January 1<br>and sign in with <b>the same '+name+' account</b><br>you used here.</p>')+
   t('<hr><p>1월 1일에 앱이 출시되면 바로 알려드릴게요.<br>소식을 받을 채널을 하나 선택해 주세요.</p>','<hr><p>We will tell you when the app launches on January 1.<br>Pick a channel to hear from.</p>')+
   channel+insta+t('<button class="invite" onclick="openShare()">함께 성경 읽을 친구들에게 공유하기</button></div>','<button class="invite" onclick="openShare()">Share with friends to read together</button></div>'))
}
function escapeGuide(){
 let view=document.getElementById('escape')
 if(!view){
  view=document.createElement('dialog');view.id='escape';view.setAttribute('aria-label',t('외부 브라우저에서 여는 방법','How to open in your browser'))
  view.innerHTML=t('<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 58C34 56 50 38 52 10M38 20 52 8l8 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><h2>오른쪽 위 ··· 를 누르고<br>외부 브라우저에서 열기</h2><p>Safari에서 열면 Google 로그인이 돼요.<br>(Safari로 열기라고 보일 수도 있어요)</p><button type="button" class="copy" onclick="copyPage(this)">페이지 주소 복사하기</button><button type="button" class="back" onclick="this.closest(\'dialog\').close()">카카오·Apple로 예약하기</button>','<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M8 58C34 56 50 38 52 10M38 20 52 8l8 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><h2>Tap ··· at the top right,<br>then Open in external browser</h2><p>Google sign-in works in Safari.<br>(It may say Open in Safari)</p><button type="button" class="copy" onclick="copyPage(this)">Copy page address</button><button type="button" class="back" onclick="this.closest(\'dialog\').close()">Register with Kakao or Apple</button>')
  document.body.append(view)
 }
 view.showModal()
}
function googleHelp(){
 if(menuOnly){escapeGuide();return false}
 const page='https://bibleteum.com/start/?src='+encodeURIComponent(source)+t('','&lang=en')
 const open=/KAKAOTALK/i.test(ua)?'<a class="action" href="kakaotalk://web/openExternal?url='+encodeURIComponent(page)+'">'+t('기본 브라우저에서 열기','Open in default browser')+'</a>'
  :'<a class="action" href="intent://bibleteum.com/start/?src='+encodeURIComponent(source)+t('','&lang=en')+'#Intent;scheme=https;package=com.android.chrome;end">'+t('Chrome에서 열기','Open in Chrome')+'</a>' // iPhone apps use escapeGuide above
 box(t('<h2>Google 로그인은 이 앱 안에서 열리지 않아요</h2><p>Google이 인스타그램·카카오톡 같은 앱 안 브라우저에서는 로그인을 막고 있어요.<br>Safari나 Chrome에서 이 페이지를 열거나 다른 계정으로 예약해 주세요.</p>','<h2>Google sign-in cannot open inside this app</h2><p>Google blocks sign-in in browsers inside apps such as Instagram and KakaoTalk.<br>Open this page in Safari or Chrome, or use another account.</p>')+open+
  t('<button class="action" type="button" onclick="copyPage(this)">페이지 주소 복사하기</button><button class="skip" type="button" onclick="login()">다른 계정으로 예약하기</button>','<button class="action" type="button" onclick="copyPage(this)">Copy page address</button><button class="skip" type="button" onclick="login()">Use another account</button>'))
 return false
}
function copyPage(button){
 navigator.clipboard?.writeText('https://bibleteum.com/start/?src='+encodeURIComponent(source)+t('','&lang=en')).then(()=>{button.textContent=t('주소를 복사했어요','Address copied')},()=>{button.textContent='bibleteum.com/start'})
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
 box(t('<h2>카카오톡에서 확인을 눌러 주세요</h2><p>확인을 누른 뒤 이 화면으로 돌아오면<br>예약이 바로 끝나요.</p><small class="login-help">돌아왔는데 10초가 지나도 그대로라면<br><a href="','<h2>Confirm in KakaoTalk</h2><p>Come back to this screen afterwards<br>and you are done.</p><small class="login-help">Still the same after 10 seconds?<br><a href="')+startUrl('kakao').replace(/&/g,'&amp;')+t('">카카오 계정으로 로그인하기</a></small><button class="skip" type="button" onclick="login()">처음으로</button>','">Sign in with your Kakao account</a></small><button class="skip" type="button" onclick="login()">Back</button>'))
}
// Pages cached before the one-tap change come back with ?kakao=<state>: show a button, as iPhone opens apps only from a tap.
function kakaoSdk(state){
 const web=()=>{location.href=startUrl('kakao')}
 const open=()=>{try{if(!Kakao.isInitialized())Kakao.init(kakaoKey);Kakao.Auth.authorize({redirectUri:api+'return',state,throughTalk:true})}catch{web()}}
 loadKakao().then(()=>{
  box(t('<h2>카카오톡에서 확인해 주세요</h2><p>아래 버튼을 누르면 카카오톡이 열려요.<br>동의하면 바로 예약이 끝나요.</p><button class="action provider kakao" type="button" id="kakao-open">카카오톡으로 계속하기</button><button class="skip" type="button" id="kakao-web">카카오 계정으로 로그인하기</button>','<h2>Confirm in KakaoTalk</h2><p>The button below opens KakaoTalk.<br>Agree there and you are done.</p><button class="action provider kakao" type="button" id="kakao-open">Continue with KakaoTalk</button><button class="skip" type="button" id="kakao-web">Sign in with your Kakao account</button>'))
  document.getElementById('kakao-open').onclick=open;document.getElementById('kakao-web').onclick=web
 },web)
}
function retry(){box(t('<h2>예약을 확인하지 못했어요</h2><p>같은 계정으로 다시 시도해 주세요.<br>중복으로 접수되지 않아요.</p><button class="cta" onclick="login()">다시 확인하기</button>','<h2>We could not confirm it</h2><p>Try again with the same account.<br>You will not be registered twice.</p><button class="cta" onclick="login()">Check again</button>'))}
async function init(){
 const r=await fetch(api+'config',{cache:'no-store'})
 if(!r.ok)throw Error()
 const obj=await r.json()
 if(!Array.isArray(obj.providers))throw Error()
 config=obj
 if(obj.closed&&!query.has('reserved'))return location.replace('https://bibleteum.com/') // the server clock, for a device whose own clock is behind
 if(kakaoTalk&&!obj.closed&&obj.providers.includes('kakao'))kakaoPrepare()
 if(!obj.closed&&obj.providers.length)document.querySelectorAll('main .cta').forEach(el=>{el.textContent=t('무료로 사전예약하기','Pre-register for free');el.nextElementSibling.textContent=t('간편 로그인 한 번이면 예약 완료!','One quick sign-in and you are in!')})
 if(obj.closed||!obj.providers.length){
 document.querySelectorAll('main .cta').forEach(el=>{el.textContent=obj.closed?t('앱 다운로드 안내','Get the app'):t('출시 소식 보기','Launch news');el.nextElementSibling.textContent=obj.closed?t('사전예약이 종료되었어요.','Pre-registration has ended.'):t('사전예약은 곧 시작해요.','Pre-registration opens soon.')})
 }
 if(/^[0-9a-f-]{36}$/.test(query.get('kakao')||'')){history.replaceState(null,'',location.pathname);return kakaoSdk(query.get('kakao'))}
 if(query.has('reserved')||query.has('error')){
 history.replaceState(null,'',location.pathname)
 if(query.has('reserved'))finish({provider:query.get('p'),result:query.get('r')})
 else if(query.get('error')==='closed'||query.get('error')==='setup')login()
 else retry()
 }
}
init().catch(()=>{document.querySelectorAll('main .cta').forEach(b=>{b.textContent=t('연결 재시도','Retry');b.nextElementSibling.textContent=t('인터넷 연결을 확인한 뒤 다시 열어 주세요.','Check your connection and open the page again.');b.onclick=()=>location.reload()})})
