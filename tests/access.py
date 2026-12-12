from http_helpers import *
s=requests.Session();pw=secrets.token_hex(10);email=secrets.token_hex(6)+'@example.test'
data=dict(fullname='Privacy Hiker',email=email,password=pw,confirm=pw,phone='0123456789',emergency='0123456789')
assert 'reserved' in post(s,'/register','/register',{**data,'email':'new@adminpeakgear.com'}).text
assert 'Account created' in post(s,'/register','/register',data).text
assert 'already registered' in post(s,'/register','/register',data).text
assert 'incorrect' in post(s,'/login','/login',dict(email=email,password='incorrect')).text
post(s,'/login','/login',dict(email=email,password=pw))
assert s.get(base+'/bookings/1').status_code==404
assert s.get(base+'/bookings/1/pdf').status_code==404
assert s.get(base+'/management/reports/pdf').status_code==403
r=s.post(base+'/cart/1',data={'quantity':1},allow_redirects=False);assert r.status_code in [302,303,403]
assert 'Your cart is empty' in get(s,'/cart').text
for path in ['/.env','/database/peakgear.sql','/app/Config/Database.php','/vendor/autoload.php']:
 assert s.get(base+path).status_code in (403,404),path
post(s,'/equipment/1','/cart/1',{'quantity':1})
today=datetime.date.today().isoformat()
r=post(s,'/cart','/checkout',{'pickup':today,'due':'1999-01-01'});assert 'Check your rental dates' in r.text and 'Alpine Ridge' in r.text
r=post(s,'/cart','/checkout',{'pickup':today,'due':today});path=r.url.split(base)[1]
assert 'Booking cancelled' in post(s,path,path+'/cancel',{}).text
r=post(s,'/bookings','/logout',{});assert 'My Bookings' not in r.text.split('</header>')[0]
assert '/login' in get(s,'/bookings').url
print('PASS registration negatives, role/PDF ownership, CSRF, private paths, invalid dates retain cart, customer cancellation and logout')
