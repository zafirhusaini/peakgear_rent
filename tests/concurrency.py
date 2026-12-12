"""Requires the isolated localhost fixture and admin settings used by workflow.py."""
from http_helpers import *
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from urllib.parse import urlsplit

admin=requests.Session()
post(admin,'/login','/login',dict(email=os.environ['PEAKGEAR_TEST_ADMIN_EMAIL'],password=admin_password()))
clients=[]
for i in range(2):
    s=requests.Session()
    email=secrets.token_hex(8)+'@example.test'
    password=secrets.token_hex(12)
    post(s,'/register','/register',dict(fullname='Race Customer',email=email,password=password,confirm=password,phone='0123456789',emergency='0123456789'))
    post(s,'/login','/login',dict(email=email,password=password))
    clients.append(s)
today=datetime.date.today().isoformat()
def race(actions):
    gate=Barrier(2)
    def run(action):
        gate.wait()
        return action()
    with ThreadPoolExecutor(2) as pool:
        return list(pool.map(run,actions))
def fixture():
    name='Concurrent '+secrets.token_hex(6)
    post(admin,'/management/equipment/new','/management/equipment',dict(name=name,description='Test fixture',category='Camping Tents',daily_rate='7.99',total_stock='1',active='1'))
    result=get(admin,'/management/equipment?q='+name.replace(' ','+'))
    return re.search(r'/management/equipment/(\d+)"',result.text)[1]
def add(s,key):
    post(s,'/equipment/'+key,'/cart/'+key,{'quantity':1})
def checkout(s):
    return post(s,'/cart','/checkout',dict(pickup=today,due=today))
key=fixture()
for s in clients:add(s,key)
results=race([lambda:checkout(clients[0]),lambda:checkout(clients[1])])
assert sum('Booking confirmed' in r.text for r in results)==1
loser=clients[next(i for i,r in enumerate(results) if 'Booking confirmed' not in r.text)]
post(loser,'/cart','/cart/'+key,{'quantity':0})
key=fixture();add(loser,key)
path='/management/equipment/'+key
booking,adjustment=race([lambda:checkout(loser),lambda:post(admin,path,path+'/adjust',dict(type='stock_out',quantity=1,reason='Stock audit'))])
assert ('Booking confirmed' in booking.text)!=('Stock adjusted' in adjustment.text)
print('PASS concurrent bookings and concurrent booking versus stock reduction')
