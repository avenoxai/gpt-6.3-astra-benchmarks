import csv,struct,math,base64
arr=bytearray()
for r in csv.DictReader(open('hyg.csv')):
 d=float(r['dist'])
 if not (0<d<5000 and (float(r['mag'])<=6.65 or d<36)):continue
 arr.extend(struct.pack('<5f',*[float(r[k]) for k in ['x','y','z','absmag']],float(r['ci'] or 0.5)))
print(len(arr)//20)
open('stars.b64','wb').write(base64.b64encode(arr))
