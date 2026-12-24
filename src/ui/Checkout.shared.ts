export type Order = {orderId: string; amount: number; currency: string; keyId: string};
export type Paid = {razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string};
export type Outcome = {type: 'paid'; data: Paid} | {type: 'failed'; reason?: string} | {type: 'closed'} | {type: 'broken'};
export type CheckoutProps = {order: Order; salon: string; person: {name: string; email: string; phone: string}; colour: string; background: string; script: string; onOutcome: (o: Outcome) => void};

/** Razorpay's own payment page. The secret key stays on the server; this only carries the order. */
export function page({order, salon, person, colour, background, script}: CheckoutProps) {
  const options = {
    key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId, name: 'SalonGo', description: `Advance for ${salon}`,
    prefill: {name: person.name, email: person.email, contact: person.phone}, theme: {color: colour}, webview_intent: true, retry: {enabled: true, max_count: 3},
  };
  // "<" is escaped so a salon's name can never end the script tag.
  const json = JSON.stringify(options).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>html,body{margin:0;height:100%;background:${background}}</style></head><body>
<script>
var send=function(m){var s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else parent.postMessage(s,'*')};
function start(){try{var o=${json};var last;
o.handler=function(r){send({type:'paid',data:{razorpay_order_id:r.razorpay_order_id,razorpay_payment_id:r.razorpay_payment_id,razorpay_signature:r.razorpay_signature}})};
o.modal={confirm_close:true,ondismiss:function(){send(last?{type:'failed',reason:last}:{type:'closed'})}};
var z=new Razorpay(o);z.on('payment.failed',function(r){last=r&&r.error&&r.error.description||'The payment did not go through.'});z.open()}catch(e){send({type:'broken'})}}
</script><script src="${script}" onload="start()" onerror="send({type:'broken'})"></script></body></html>`;
}
export const read = (raw: unknown): Outcome | null => {
  try {
    const m = JSON.parse(String(raw));
    return ['paid', 'failed', 'closed', 'broken'].includes(m?.type) ? m : null;
  } catch {return null;}
};
