"""Public OpenPGP certificate and signed announcement verification. No encrypted messages as input."""
from pathlib import Path
from hashlib import sha1,sha256
import re,base64,subprocess,tempfile,datetime
def armor(raw):
 data=raw.split('\n\n',1)[1].split('\n=',1)[0].replace('\n','')
 return base64.b64decode(data, validate=True)
def packets(data):
 i=0
 while i<len(data):
  c=data[i];i+=1
  if c&64:
   tag=c&63;n=data[i];i+=1
   if 192<=n<224:
    n=192+(n-192)*256+data[i];i+=1
   elif n==255:
    n=int.from_bytes(data[i:i+4],'big');i+=4
   elif n>=224: raise ValueError('unsupported length')
  else:
   tag=(c>>2)&15;l=1<<(c&3)
   n=int.from_bytes(data[i:i+l],'big');i+=l
  assert i+n<=len(data)
  yield tag,data[i:i+n]
  i+=n
def field(data,at):
 size=(int.from_bytes(data[at:at+2],'big')+7)//8
 return data[at+2:at+2+size],at+2+size
def keydata(k):return b'\x99'+len(k).to_bytes(2,'big')+k
def fpr(k):return sha1(keydata(k)).hexdigest().upper()
def der(tag,b):
 n=len(b)
 return bytes([tag])+(bytes([n]) if n<128 else b'\x82'+n.to_bytes(2,'big'))+b
def number(b):return der(2,(b'\x00' if b[0]>=128 else b'')+b)
def seq(b):return der(48,b)
def to_pem(k):
 assert k[0]==4 and k[5]==17
 off=6
 v=[]
 for _ in range(4):
  x,off=field(k,off);v.append(number(x))
 assert len(k)==off
 pub=seq(seq(bytes.fromhex('06072a8648ce380401')+seq(b''.join(v[:3])))+der(3,b'\x00'+v[3]))
 return b'-----BEGIN PUBLIC KEY-----\n'+base64.encodebytes(pub)+b'-----END PUBLIC KEY-----\n'
def verify(k,s,content):
 assert s[0]==4 and s[2]==17
 end=6+int.from_bytes(s[4:6],'big')
 idx=end+2+int.from_bytes(s[end:end+2],'big')+2
 r,pos=field(s,idx);ss,stop=field(s,pos)
 assert stop==len(s)
 formatted=content+s[:end]+b'\x04\xff'+end.to_bytes(4,'big')
 with tempfile.TemporaryDirectory() as t:
  a=Path(t)/'pub.pem';b=Path(t)/'sig.der'
  a.write_bytes(to_pem(k));b.write_bytes(seq(number(r)+number(ss)))
  result=subprocess.run(['/usr/bin/openssl','dgst',{2:'-sha1',8:'-sha256'}[s[3]],'-verify',str(a),'-signature',str(b)],input=formatted,capture_output=True)
  return result.returncode==0
def check():
 cert=list(packets(armor(Path('proof2').read_text())))
 print('OpenPGP public packet types',[(tag,len(b)) for tag,b in cert])
 primary=next(b for tag,b in cert if tag==6)
 sub=next(b for tag,b in cert if tag==14)
 print('Primary',fpr(primary),'encryption subkey',fpr(sub))
 print('Registered',datetime.datetime.fromtimestamp(int.from_bytes(primary[1:5],'big'),datetime.timezone.utc))
 binding=next(b for tag,b in cert if tag==2 and b[:2]==b'\x04\x18')
 print('Public subkey binding verified',verify(primary,binding,keydata(primary)+keydata(sub)))
 m=Path('announcement.asc').read_text().split('-----BEGIN PGP SIGNATURE-----')
 t=m[0].split('\n\n',1)[1].removesuffix('\n')
 sig=next(b for tag,b in packets(armor(m[1])) if tag==2)
 msg='\r\n'.join(line.removeprefix('- ').rstrip(' \t') for line in t.split('\n')).encode()
 print('OpenSSL release check',verify(primary,sig,msg))
 print('Negative control',verify(primary,sig,msg+b'!'))
if __name__=='__main__':check()
