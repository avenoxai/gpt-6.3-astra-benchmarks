import urllib.parse,subprocess,pathlib,json
def fetch(url,f):
 if not pathlib.Path(f).exists():
  subprocess.run(['curl','-LsSf','--retry','2',url,'-o',f],check=True)
 print(f,pathlib.Path(f).stat().st_size,flush=True)
pos={}
for i in [399,301,199,299,499,599,699,799,899]:
 params=dict(format='text',COMMAND=str(i),CENTER='500@10',EPHEM_TYPE='VECTORS',TLIST='2460409.25',VEC_TABLE='2',REF_PLANE='ECLIPTIC',OUT_UNITS='KM-S',CSV_FORMAT='YES',OBJ_DATA='NO')
 f=str(i)+'.txt'
 fetch('https://ssd.jpl.nasa.gov/api/horizons.api?'+urllib.parse.urlencode(params),f)
 a=open(f).read().split('$$SOE')[1].strip().split(',')
 print(i,a[:5]);pos[i]=list(map(float,a[2:8]))
json.dump(pos,open('eph.json','w'))
