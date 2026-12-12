from http_helpers import *
s=requests.Session(); admin=requests.Session();email=secrets.token_hex(5)+'@example.test';pw=secrets.token_hex(12)
post(s,'/register','/register',dict(fullname='Test Hiker',email=email,phone='0123456789',emergency='0123456799',password=pw,confirm=pw))
r=post(s,'/login','/login',dict(email=email,password=pw)); assert 'My Bookings' in r.text,r.text[-800:]
assert s.get(base+'/management').status_code==403
for id in [1,2]:post(s,'/equipment/'+str(id),'/cart/'+str(id),dict(quantity='1',action='add'))
today=datetime.date.today().isoformat()
r=post(s,'/cart','/checkout',dict(pickup=today,due=today));assert 'Booking confirmed' in r.text,r.text[-2000:]
path=r.url.split(base)[1];assert get(s,path+'/pdf').content[:5]==b'%PDF-'
pw=admin_password()
r=post(admin,'/login','/login',dict(email=os.environ['PEAKGEAR_TEST_ADMIN_EMAIL'],password=pw));assert 'Monthly rental bookings' in r.text
rent=path.replace('/bookings','/management/rentals')
assert 'Collection recorded' in post(admin,rent,rent+'/collect',{}).text
r=post(admin,rent,rent+'/return',{'items[1][damaged_qty]':'1','items[2][damaged_qty]':'0','items[1][notes]':'Seam torn','items[2][notes]':'Clear'});assert 'Return inspection saved' in r.text,r.text[-900:]
for type in ['inventory','rentals','adjustments']:assert get(admin,'/management/reports/pdf?type='+type).content.startswith(b'%PDF-')
assert 'RETURNED' in get(s,path).text
print('PASS registration, role denial, two-item booking, rental slip, collection, damaged return, customer status, three report PDFs')
