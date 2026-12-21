// Idioma do site: PT (padrão) ou EN. A escolha fica em localStorage (site_lang) e vale para todas as páginas.
// Textos fixos: pares <span lang="pt">…</span><span lang="en">…</span>; o CSS esconde o outro idioma.
// Atributos: data-<atributo>-en="…" (o português fica no próprio atributo). Título da aba: data-title-en no <html>.
// Páginas com textos gerados por JS (Grade, Year Map) usam siteLang() e ouvem o evento 'langchange'.
(()=>{
  const K='site_lang',R=document.documentElement,T0=document.title;
  window.siteLang=()=>R.dataset.lang==='en'?'en':'pt';
  const apply=l=>{
    R.dataset.lang=l;R.lang=l==='en'?'en':'pt-BR';
    document.title=l==='en'&&R.dataset.titleEn?R.dataset.titleEn:T0;
    document.querySelectorAll('body *,meta').forEach(el=>{for(const a of [...el.attributes]){const m=a.name.match(/^data-(.+)-en$/);if(!m||m[1].endsWith('-pt'))continue;const n=m[1],pk='data-'+n+'-pt';if(!el.hasAttribute(pk))el.setAttribute(pk,el.getAttribute(n)||'');el.setAttribute(n,l==='en'?a.value:el.getAttribute(pk))}});
    document.querySelectorAll('[data-setlang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.setlang===l)));
  };
  window.setSiteLang=l=>{try{localStorage.setItem(K,l)}catch(e){}apply(l);window.dispatchEvent(new CustomEvent('langchange',{detail:l}))};
  document.addEventListener('click',e=>{const b=e.target.closest('[data-setlang]');if(b&&b.dataset.setlang!==siteLang())setSiteLang(b.dataset.setlang)});
  apply(siteLang());
})();
