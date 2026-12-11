import requests,re,secrets,datetime,os

base=os.environ.get('PEAKGEAR_TEST_URL','').rstrip('/')
if not base.startswith(('http://localhost:', 'http://127.0.0.1:')) or os.environ.get('PEAKGEAR_TEST_DISPOSABLE')!='yes':
 raise RuntimeError('Use a disposable test server on localhost and set PEAKGEAR_TEST_DISPOSABLE=yes.')
def admin_password():return os.environ['PEAKGEAR_TEST_ADMIN_PASSWORD']

def get(s,path):
 r=s.get(base+path);assert r.ok,(path,r.status_code,r.text[:120]);return r
def post(s,form,action,data):
 token=re.search(r'name="csrf_test_name" value="([^"]+)"',get(s,form).text)
 assert token,form
 r=s.post(base+action,data={**data,'csrf_test_name':token[1]});assert r.ok,(action,r.status_code);return r
