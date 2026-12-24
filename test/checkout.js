// Pretend payment page for tests. BASE is put in front by the server.
window.Razorpay=function(o){var on={};this.on=function(n,f){on[n]=f};this.open=function(){
document.body.innerHTML='<div style="font:17px system-ui;padding:28px;display:grid;gap:14px;text-align:center"><b>Pretend payment</b><span id=a></span><button id=p>Pay now</button><button id=f>Fail</button><button id=x>Cancel</button></div>';
document.querySelectorAll('button').forEach(function(b){b.style.cssText='padding:16px;font-size:17px;border-radius:12px;border:1px solid #999'});
document.getElementById('a').textContent='Rs '+o.amount/100;
document.getElementById('p').onclick=function(){fetch(BASE+'/test/sign?order='+o.order_id).then(function(r){return r.json()}).then(o.handler)};
document.getElementById('f').onclick=function(){on['payment.failed']&&on['payment.failed']({error:{description:'Your bank declined the payment.'}});o.modal.ondismiss()};
document.getElementById('x').onclick=function(){o.modal.ondismiss()}}};
