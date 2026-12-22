// PD-1062: Korean is the page's own text; English sits beside it (data-en* in index.html, t() in the scripts).
// The browser's language picks it, the header button or ?lang=en|ko overrides it and is remembered.
const askedLang=new URLSearchParams(location.search).get('lang')
const pickedLang=(()=>{
  if(askedLang==='en'||askedLang==='ko'){try{localStorage.setItem('bt-lang',askedLang)}catch{}return askedLang}
  try{return localStorage.getItem('bt-lang')}catch{return null}
})()
const EN=(pickedLang||(/^ko\b/i.test(navigator.language||'ko')?'ko':'en'))==='en'
const t=(ko,en)=>EN?en:ko
if(EN){
  document.documentElement.lang='en'
  document.title='Bible Margin · New Year pre-registration'
  document.querySelector('meta[property="og:title"]').content='In 2027, Scripture before other apps!'
  for(const el of document.querySelectorAll('[data-en]'))el.innerHTML=el.dataset.en
  for(const [data,attr] of [['enAlt','alt'],['enAria','aria-label'],['enTitle','title']])
    for(const el of document.querySelectorAll('[data-'+data.replace(/[A-Z]/,c=>'-'+c.toLowerCase())+']'))el.setAttribute(attr,el.dataset[data])
  for(const a of document.querySelectorAll('a[href$="/privacy/#preorder"]'))a.href+='-en'
}
document.querySelector('#lang').onclick=()=>{
  const url=new URL(location.href)
  url.searchParams.set('lang',EN?'ko':'en')
  location.replace(url)
}
