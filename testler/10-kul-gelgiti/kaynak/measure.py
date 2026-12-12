import subprocess,re,shutil,ctypes as C,time
lib=C.CDLL(None)
port=lib.mach_host_self()
def sample():
    vals=(C.c_uint*4)()
    n=C.c_uint(4)
    lib.host_statistics(port,3,vals,C.byref(n))
    return list(vals)
a=sample()
s=subprocess.check_output(['ioreg','-r','-c','AGXAccelerator','-d','1'],text=True)
gpu=int((re.findall(r'"Device Utilization %"=(\d+)',s) or [0])[0])
press=int(subprocess.check_output(['sysctl','-n','kern.memorystatus_vm_pressure_level']))
disk=shutil.disk_usage('.').free/1e9
time.sleep(.14)
b=sample()
cpu=round(100-100*(b[2]-a[2])/max(1,sum(b)-sum(a)))
print(cpu,gpu,press,round(disk,1))
