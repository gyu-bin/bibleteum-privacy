const providers={kakao:'카카오',google:'Google',apple:'Apple'}
const api='https://hwpatbgcutwjjgymfhiq.supabase.co/functions/v1/preorder-2027/'
const query=new URLSearchParams(location.search),source=(query.get('src')||query.get('utm_source')||'direct').toLowerCase()
let config
function box(html){
  content.innerHTML=html
  if(!modal.open)modal.showModal()
}
function login(){
 if(!config)return box('<h2>예약 연결을 확인하고 있어요</h2><p>잠시 후 다시 시도해 주세요.</p><button class="cta" onclick="location.reload()">새로고침</button>')
 if(config.closed)return box('<h2>사전예약이 끝났어요</h2><a class="action" href="https://bibleteum.com/get/">앱 다운로드</a>')
 if(!config.providers.length)return box('<img src="gift.webp" alt=""><h2>사전예약을 준비하고 있어요</h2><p>지금은 예약이 접수되지 않아요.<br>바이블틈 인스타그램에서 소식을 확인해 주세요.</p>'+insta)
 box('<h2>바이블틈 사전예약</h2><p>바이블틈에서 사용할 계정으로 로그인해 주세요.</p>'+Object.entries(providers).filter(([key])=>config.providers.includes(key)).map(([key,label])=>'<a class="action provider '+key+'" href="'+api+'start?provider='+key+'&amp;src='+encodeURIComponent(source)+'">'+label+'로 계속하기</a>').join('')+'<small class="reservation-info">전화번호는 받지 않아요.<br>예약 확인과 선물 지급을 위해 로그인 방식과<br>유입 경로, 예약 시각을 저장해요.<br>계정 식별값은 해시로 바꿔 저장해요.</small><small class="login-help">로그인이 안 되나요?<br>Safari나 Chrome에서 이 페이지를 열어 주세요.</small><a class="policy" target="_blank" rel="noopener" href="https://bibleteum.com/privacy/#preorder">개인정보처리방침</a>')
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
   channel+insta+'<button class="skip" onclick="modal.close()">나중에 할게요</button><small>소식을 받지 않아도 사전예약 혜택은 그대로예요.</small></div>')
}
function retry(){box('<h2>예약을 확인하지 못했어요</h2><p>같은 계정으로 다시 시도해 주세요.<br>중복으로 접수되지 않아요.</p><button class="cta" onclick="login()">다시 확인하기</button>')}
async function init(){
 const r=await fetch(api+'config',{cache:'no-store'})
 if(!r.ok)throw Error()
 const obj=await r.json()
 if(!Array.isArray(obj.providers))throw Error()
 config=obj
 if(!obj.closed&&obj.providers.length)document.querySelectorAll('main .cta').forEach(el=>{el.textContent='무료로 사전예약하기';el.nextElementSibling.textContent='간편 로그인 한 번이면 예약 완료!'})
 if(obj.closed||!obj.providers.length){
 document.querySelectorAll('main .cta').forEach(el=>{el.textContent=obj.closed?'앱 다운로드 안내':'출시 소식 보기';el.nextElementSibling.textContent=obj.closed?'사전예약이 종료되었어요.':'사전예약은 곧 시작해요.'})
 }
 if(query.has('reserved')||query.has('error')){
 history.replaceState(null,'',location.pathname)
 if(query.has('reserved'))finish({provider:query.get('p'),result:query.get('r')})
 else if(query.get('error')==='closed'||query.get('error')==='setup')login()
 else retry()
 }
}
init().catch(()=>{document.querySelectorAll('main .cta').forEach(b=>{b.textContent='연결 재시도';b.nextElementSibling.textContent='인터넷 연결을 확인한 뒤 다시 열어 주세요.';b.onclick=()=>location.reload()})})
