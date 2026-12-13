// Local file companion. Only reload the small panel while the library is open.
(()=>{
 let finished=false,latest='';
 window.showVerifiedProgress=(html,complete)=>{
  if(html!==latest){
   const current=document.querySelector('.progress'),temp=document.createElement('template');
   temp.innerHTML=html.trim();
   const next=temp.content.firstElementChild;
   if(current&&next?.matches('section.progress')){
    if(current.querySelector('details')?.open)next.querySelector('details').open=true;
    current.replaceWith(next);latest=html;
   }
  }
  finished=complete;
 };
 function update(){
  if(finished)return;
  const script=document.createElement('script');
  script.onload=script.onerror=()=>{script.remove();if(!finished)setTimeout(update,20000)};
  script.src='progress-panel.js?batch='+Date.now();
  document.head.append(script);
 }
 update();
})();
