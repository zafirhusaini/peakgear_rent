document.addEventListener('submit', event => {
  const message=event.target.dataset.confirm;
  if(message && !window.confirm(message)) event.preventDefault();
});
document.querySelector('#show')?.addEventListener('click',event=>{
  const input=document.querySelector('#password');
  input.type=input.type==='password'?'text':'password';
  event.target.textContent=input.type==='password'?'Show':'Hide';
});
document.querySelector('[name=photo]')?.addEventListener('change',event=>{
  const file=event.target.files[0]; if(!file)return;
  const image=document.querySelector('#photo-preview'); image.src=URL.createObjectURL(file); image.hidden=false;
});
document.querySelector('#rental-dates')?.addEventListener('change',event=>{
  const form=event.currentTarget;
  form.due.min=form.pickup.value;
  if(form.due.value<form.pickup.value) form.due.value=form.pickup.value;
  if(form.checkValidity()) form.requestSubmit();
});
const toggle=document.querySelector('#toggle');
const side=document.querySelector('#side');
const mobileMenu=window.matchMedia('(max-width:800px)');
if(toggle){
  const update=()=>toggle.setAttribute('aria-expanded',String(mobileMenu.matches?side.classList.contains('open'):!side.classList.contains('collapsed')));
  toggle.addEventListener('click',()=>{side.classList.toggle(mobileMenu.matches?'open':'collapsed');update();});
  const close=()=>{side.classList.remove('open');update();};
  document.addEventListener('click',e=>{if(!side.contains(e.target)&&!toggle.contains(e.target))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){close();toggle.focus();}});
  mobileMenu.addEventListener('change',close);update();
}
document.querySelectorAll('[data-demo-email]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelector('#email').value = button.dataset.demoEmail;
    document.querySelector('#password').value = button.dataset.demoPassword;
  });
});
