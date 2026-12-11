from http_helpers import *
a=requests.Session();pw=admin_password()
post(a,'/login','/login',dict(email=os.environ['PEAKGEAR_TEST_ADMIN_EMAIL'],password=pw))
token=secrets.token_hex(5)
url='/management/equipment';fields=dict(name='QA Shelter '+token,category='Camping Tents',daily_rate='20.55',total_stock='6',description='Fixture',active='1')
r=post(a,url+'/new',url,fields);assert 'Equipment saved.' in r.text,r.text[-1500:]
r=get(a,url+'?q='+token);path=re.search(r'href="(?:/peakgear)?(/management/equipment/\d+)"',r.text)[1]
fields.update(name='QA New Shelter '+token,daily_rate='22');assert 'Equipment saved' in post(a,path,path,fields).text
assert 'Equipment removed' in post(a,path,path+'/delete',{}).text
post(a,url+'/new',url,fields);path=re.search(r'href="(?:/peakgear)?(/management/equipment/\d+)"',get(a,url+'?q='+token).text)[1]
for kind in ['stock_in','stock_out','company_hold','company_release','damaged','repaired']:
 assert 'Stock adjusted' in post(a,path,path+'/adjust',dict(type=kind,quantity='1',reason='Fixture')).text
csrf=re.search(r'name="csrf_test_name" value="([^"]+)"',get(a,path).text)[1]
r=a.post(base+path,data={**fields,'csrf_test_name':csrf},files={'photo':('broken.jpg',b'not image data','image/jpeg')})
assert 'Equipment saved.' not in r.text
csrf=re.search(r'name="csrf_test_name" value="([^"]+)"',get(a,path).text)[1]
r=a.post(base+path,data={**fields,'csrf_test_name':csrf},files={'photo':('tent.jpg',open('public/assets/images/equipment-01.jpg','rb'),'image/jpeg')});assert 'Equipment saved' in r.text,r.text[-1200:]
assert 'Equipment deactivated' in post(a,path,path+'/delete',{}).text
assert ('QA New Shelter '+token) not in get(a,'/equipment?q='+token).text.split('class="row g-4"')[-1]
print('PASS equipment CRUD, upload validation, image upload, six stock adjustments and deactivation')
