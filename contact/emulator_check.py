import base64,json,time
from urllib.request import Request,urlopen
from urllib.error import HTTPError
project="demo-contact-board"
root=f"http://127.0.0.1:8787/v1/projects/{project}/databases/(default)/documents"
prefix=f"projects/{project}/databases/(default)/documents/"
def b64(obj):return base64.urlsafe_b64encode(json.dumps(obj,separators=(",",":")).encode()).decode().rstrip("=")
def token(uid):
 now=int(time.time())
 return b64({"alg":"none","typ":"JWT"})+"."+b64({"sub":uid,"user_id":uid,"aud":project,"iss":"https://securetoken.google.com/"+project,"iat":now,"exp":now+3600,"firebase":{"sign_in_provider":"custom"}})+"."
def call(method,path="",data=None,auth=None):
 headers={"Content-Type":"application/json"}
 if auth:headers["Authorization"]="Bearer "+auth
 req=Request(root+path,method=method,headers=headers,data=json.dumps(data).encode() if data is not None else None)
 try:
  with urlopen(req,timeout=10) as r:return r.status,json.load(r)
 except HTTPError as exc:
  return exc.code,json.loads(exc.read() or b'{}')
def eq(label,actual,expected):
 status,body=actual
 if status!=expected:
  print(label,status,body.get("error",{}).get("message","")[:600])
  raise AssertionError(label)
 print(label,status)
def integer(n):return {"integerValue":str(n)}
def string(s):return {"stringValue":s}
owner=token("fixture-owner")
other=token("fixture-other")
meta=prefix+"contactBoard/_meta"
def writes(n,author="ワイ",body="fixture",advance=True,number=None):
 post=prefix+"contactBoard/"+str(n)
 row={"number":integer(n if number is None else number),"kind":string("post"),"author":string(author),"body":string(body)}
 w=[{"update":{"name":post,"fields":row},"currentDocument":{"exists":False},"updateTransforms":[{"fieldPath":"createdAt","setToServerValue":"REQUEST_TIME"}]}]
 if advance:w.append({"update":{"name":meta,"fields":{"next":integer(n+1)}},"updateMask":{"fieldPaths":["next"]}})
 return {"writes":w}
eq("seed as local admin",call("PATCH","/contactBoard/_meta",{"fields":{"next":integer(1)}},"owner"),200)
eq("anonymous owner-only read",call("GET","/contactBoard/_meta"),403)
eq("other owner denied",call("GET","/contactBoard/_meta",auth=other),403)
eq("owner read",call("GET","/contactBoard/_meta",auth=owner),200)
eq("atomic first post",call("POST",":commit",writes(1),owner),200)
eq("post without counter",call("POST",":commit",writes(2,advance=False),owner),403)
eq("counter without post",call("POST",":commit",{"writes":[{"update":{"name":meta,"fields":{"next":integer(3)}},"updateMask":{"fieldPaths":["next"]}}]},owner),403)
eq("wrong next number",call("POST",":commit",writes(3),owner),403)
eq("untrusted other writer",call("POST",":commit",writes(2),other),403)
eq("overlong body",call("POST",":commit",writes(2,body="x"*4001),owner),403)
eq("second post",call("POST",":commit",writes(2),owner),200)
eq("cannot edit first post",call("PATCH","/contactBoard/1",{"fields":{"body":string("overwritten")}},owner),403)
eq("cannot delete",call("DELETE","/contactBoard/1",auth=owner),403)
eq("other collection denied",call("GET","/bbs/_meta",auth=owner),403)
eq("owner contact list",call("GET","/contactBoard",auth=owner),200)
q={"structuredQuery":{"from":[{"collectionId":"contactBoard"}],"orderBy":[{"field":{"fieldPath":"number"},"direction":"DESCENDING"}],"limit":50}}
eq("browser ordered collection query",call("POST",":runQuery",q,owner),200)
eq("unauthorized query",call("POST",":runQuery",q,other),403)
print("16 emulator checks PASS")
