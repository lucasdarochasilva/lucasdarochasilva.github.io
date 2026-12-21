// Tema claro/escuro, o mesmo da Grade (chave grade2027_theme), para a escolha valer no site todo.
(()=>{
  const K='grade2027_theme',R=document.documentElement,b=document.getElementById('thm');
  const cur=()=>R.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  const sun='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  const draw=()=>{if(!b)return;const d=cur()==='dark';b.innerHTML=d?sun:moon;const en=window.siteLang&&siteLang()==='en';b.setAttribute('aria-label',d?(en?'Switch to light mode':'Mudar para modo claro'):(en?'Switch to dark mode':'Mudar para modo escuro'))};
  addEventListener('langchange',()=>draw());
  b&&b.addEventListener('click',()=>{const n=cur()==='dark'?'light':'dark';R.dataset.theme=n;try{localStorage.setItem(K,n)}catch(e){}draw()});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',draw);
  draw();
})();

// Início: "Sobre" e "Projetos" abrem gavetas ali mesmo (os links /sobre/ e /projetos/ continuam valendo sem JavaScript e nas outras páginas).
(()=>{
  const all=[...document.querySelectorAll('.drw')]; if(!all.length) return;
  const set=(li,o)=>{const t=li.querySelector('.drw-t'),p=li.querySelector('.drw-p');li.classList.toggle('open',o);t.setAttribute('aria-expanded',o);p.hidden=false;p.inert=!o;const op=all.find(x=>x.classList.contains('open'));try{history.replaceState(null,'',op?'#'+op.id:location.pathname)}catch(e){}};
  all.forEach(li=>{const t=li.querySelector('.drw-t'),p=li.querySelector('.drw-p');p.hidden=false;p.inert=true;
    t.addEventListener('click',e=>{e.preventDefault();set(li,!li.classList.contains('open'))});
    document.querySelectorAll('.nav a[href="'+t.getAttribute('href')+'"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();set(li,true);t.focus({preventScroll:true});li.scrollIntoView({block:'nearest',behavior:'smooth'})}));
    if(location.hash==='#'+li.id) set(li,true);
  });
})();
