#!/usr/bin/env python3
"""Firestore next-thread rules rehearsal. No production calls; fake records only.
Usage: python3 rules-emulator-test.py --jar /path/to/emulator.jar --baseline /path/to/sanitized-current.rules
Baseline must have the real rule STRUCTURE, replacing private email(s) with
owner@example.invalid and tenant with test-tenant. Do not commit the real rules.
Requires Java and an official locally downloaded emulator JAR; no packages needed.
"""
import argparse, pathlib, re, socket, subprocess, tempfile
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--jar',required=True,type=pathlib.Path)
parser.add_argument('--baseline',required=True,type=pathlib.Path)
args=parser.parse_args()
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0)); PORT=sock.getsockname()[1]
import urllib.request,urllib.error,json,time,base64
root='http://127.0.0.1:'+str(PORT); project='demo-next-thread'; db='se-light'; prefix=f'projects/{project}/databases/{db}/documents'; base=f'{root}/v1/{prefix}'
def req(path,method='GET',body=None,token=None):
 h={'Content-Type':'application/json'}
 if token:h['Authorization']='Bearer '+token
 q=urllib.request.Request(base+path,data=json.dumps(body).encode() if body is not None else None,headers=h,method=method)
 try:
  with urllib.request.urlopen(q,timeout=10) as r:return(r.status,r.read().decode()[:250])
 except urllib.error.HTTPError as e:return(e.code,e.read().decode()[:250])
def enc(x):return base64.urlsafe_b64encode(json.dumps(x,separators=(',',':')).encode()).decode().strip('=')
def jwt(email='owner@example.invalid',tenant='test-tenant',provider='google.com',verified=True):
 now=int(time.time());claims={'iss':'https://securetoken.google.com/demo-next-thread','aud':'demo-next-thread','sub':'fixture-owner','user_id':'fixture-owner','iat':now,'exp':now+3600,'email':email,'email_verified':verified,'firebase':{'sign_in_provider':provider,'tenant':tenant}};return enc({'alg':'none','typ':'JWT'})+'.'+enc(claims)+'.'
token=jwt()
from datetime import datetime,timezone
passed=0; failed=0

def verdict(label,expect,result):
 global passed,failed
 ok=result[0] in expect
 print(('PASS' if ok else 'FAIL'),label,result[0],'' if ok else result[1]); passed+=ok;failed+=not ok

def value(x):
 if isinstance(x,int): return {'integerValue':str(x)}
 if isinstance(x,str): return {'stringValue':x}
 if isinstance(x,list): return {'arrayValue':{'values':[value(y) for y in x]}}
 if isinstance(x,dict): return {'mapValue':{'fields':{k:value(v) for k,v in x.items()}}}
 raise ValueError(x)
def fields(d):return {k:value(v) for k,v in d.items()}
def seed(path,d):
 result=req('/'+path,'PATCH',{'fields':fields(d)},'owner');assert result[0]==200,result

def write(path,d,timestamp=False,exists=None):
 w={'update':{'name':prefix+'/'+path,'fields':fields(d)}}
 if timestamp:w['updateTransforms']=[{'fieldPath':'createdAt','setToServerValue':'REQUEST_TIME'}]
 if exists is not None:w['currentDocument']={'exists':exists}
 return w

def commit(w,auth=token):return req(':commit','POST',{'writes':w},auth)
def meta(thread,n=6,prev='001',exists=False):return write(f'bbsThreads/{thread}/posts/_meta',{'next':n,'previousThread':prev},exists=exists)
def post(path,i,kind='post',author='fixture',body='test',exists=False):return write(path,{'number':i,'kind':kind,'author':author,'body':body},True,exists)
def initial(thread='002',prev='001',maxi=5):return [meta(thread,prev=prev)]+[post(f'bbsThreads/{thread}/posts/{i}',i,'template','テンプレ') for i in range(1,maxi+1)]
def allowed(label,w,auth=token):verdict(label,{200},commit(w,auth))
def denied(label,w,auth=token):verdict(label,{403},commit(w,auth))

def run_cases():
    seed('bbs/_meta',{'next':995}); seed('bbs/994',{'number':994,'kind':'post','author':'fixture','body':'test'}); seed('contactBoard/_meta',{'next':1})
    verdict('001 owner read',{200},req('/bbs/_meta',token=token)); verdict('001 anonymous read',{403},req('/bbs/_meta')); verdict('001 wrong tenant',{403},req('/bbs/_meta',token=jwt(tenant='other'))); verdict('unrelated read denied',{403},req('/private/x',token=token));
    denied('002 before 995',initial()); denied('orphan template',[post('bbsThreads/002/posts/1',1,'template','テンプレ')]); denied('thread 000 prohibited',initial('000')); denied('thread 001 prohibited',initial('001'))
    allowed('001 post995 and counter atomically',[write('bbs/_meta',{'next':996},exists=True),post('bbs/995',995)])
    denied('005 cannot skip predecessor',initial('005','004')); denied('002 wrong previousThread',initial('002','000')); denied('002 missing template five',initial(maxi=4)); denied('002 nonowner',initial(),jwt(email='other@example.invalid')); denied('002 unauthenticated',initial(),None)
    allowed('002 all six writes after 995',initial()); verdict('002 owner read',{200},req('/bbsThreads/002/posts/_meta',token=token)); verdict('002 anonymous read',{403},req('/bbsThreads/002/posts/_meta')); verdict('002 unverified owner denied',{403},req('/bbsThreads/002/posts/1',token=jwt(verified=False)))
    # verify previous thread remains intact, immutable post, and numbering controls
    verdict('001 meta still exists',{200},req('/bbs/_meta',token=token)); verdict('001 post995 still exists',{200},req('/bbs/995',token=token));
    denied('002 template modification',[write('bbsThreads/002/posts/1',{'number':1,'kind':'template','author':'テンプレ','body':'changed'},True,True)])
    denied('002 standalone post6',[post('bbsThreads/002/posts/6',6)]); denied('002 counter only',[meta('002',7,exists=True)]); denied('002 skipping to post7',[meta('002',8,exists=True),post('bbsThreads/002/posts/7',7)])
    allowed('002 first normal post6 with counter',[meta('002',7,exists=True),post('bbsThreads/002/posts/6',6)])
    denied('002 edit normal post',[write('bbsThreads/002/posts/6',{'number':6,'kind':'post','author':'fixture','body':'changed'},True,True)]); denied('002 delete normal post',[{'delete':prefix+'/bbsThreads/002/posts/6'}]); denied('003 before 995',initial('003','002'))
    allowed('contact board unchanged',[write('contactBoard/_meta',{'next':2},exists=True),post('contactBoard/1',1)])
    verdict('contact owner read',{200},req('/contactBoard/1',token=token)); verdict('contact anon denied',{403},req('/contactBoard/1'))
    knowledge={'schema':'a3-knowledge-v1','title':'fixture','contributor':'fixture','columns':['x'],'rows':[{'cells':['y']}]}
    allowed('knowledge create unchanged',[write('a3Knowledge/fixture',knowledge,True,False)]); verdict('knowledge owner read',{200},req('/a3Knowledge/fixture',token=token)); verdict('knowledge anon denied',{403},req('/a3Knowledge/fixture')); denied('knowledge overwrite denied',[write('a3Knowledge/fixture',knowledge,True,True)])
    print(f'RESULT {passed} pass {failed} fail'); return bool(failed)

def main():
    baseline=args.baseline.read_text(encoding='utf-8')
    assert 'owner@example.invalid' in baseline and 'test-tenant' in baseline
    assert set(re.findall(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}',baseline)) == {'owner@example.invalid'}, 'Redact baseline emails first'
    assert 'match /bbsThreads/' not in baseline
    marker='match /{document=**}'
    assert baseline.count(marker)==1
    fragment=pathlib.Path(__file__).with_name('next-thread.rules.fragment').read_text(encoding='utf-8')
    i=baseline.index(marker)
    with tempfile.TemporaryDirectory(prefix='demo-next-thread-') as tmp:
        tmp=pathlib.Path(tmp); candidate=tmp/'candidate.rules'; log=tmp/'emulator.log'
        candidate.write_text(baseline[:i]+fragment+'\n    '+baseline[i:],encoding='utf-8')
        with log.open('w') as out:
            process=subprocess.Popen(['java','-Xmx512m','-jar',str(args.jar.resolve()),'--host','127.0.0.1','--port',str(PORT),'--project_id',project,'--rules',str(candidate),'--single_project_mode','true'],stdout=out,stderr=subprocess.STDOUT)
            try:
                for _ in range(45):
                    if 'Dev App Server is now running' in log.read_text(errors='replace'): break
                    if process.poll() is not None: raise RuntimeError('Emulator failed to start')
                    time.sleep(1)
                else: raise TimeoutError('Emulator startup timed out')
                return run_cases()
            finally:
                process.terminate()
                try:process.wait(timeout=10)
                except subprocess.TimeoutExpired:process.kill();process.wait()
if __name__=='__main__': raise SystemExit(main())
