const KEY='peakgear_cart_v1';
export function getCart(){try{const x=JSON.parse(localStorage.getItem(KEY)||'{}');return {items:Array.isArray(x.items)?x.items:[],pickup:x.pickup||'',returnDate:x.returnDate||''}}catch{return {items:[],pickup:'',returnDate:''}}}
export function saveCart(cart){localStorage.setItem(KEY,JSON.stringify(cart));document.querySelectorAll('[data-cart-count]').forEach(el=>el.textContent=String(cart.items.reduce((n,i)=>n+i.quantity,0)))}
export function addToCart(id){const c=getCart(),item=c.items.find(i=>String(i.id)===String(id));if(item)item.quantity++;else c.items.push({id,quantity:1});saveCart(c)}
