import ctypes as c, ctypes.util, subprocess, json
lib=c.CDLL(ctypes.util.find_library('fribidi'))
lib.fribidi_get_bidi_type.argtypes=[c.c_uint32];lib.fribidi_get_bidi_type.restype=c.c_uint32
lib.fribidi_log2vis.argtypes=[c.POINTER(c.c_uint32),c.c_int,c.POINTER(c.c_uint32),c.POINTER(c.c_uint32),c.POINTER(c.c_int),c.POINTER(c.c_int),c.POINTER(c.c_uint8)]
lib.fribidi_log2vis.restype=c.c_uint8
def visual(s):
 n=len(s); src=(c.c_uint32*n)(*map(ord,s)); dst=(c.c_uint32*n)(); direction=c.c_uint32(lib.fribidi_get_bidi_type(ord('א')))
 lib.fribidi_log2vis(src,n,c.byref(direction),dst,None,None,None)
 return ''.join(chr(x) for x in dst if x not in [0x2066,0x2069,0x200e,0x200f])
cases=[('جرم فضاپیما: 15,234 kg','15,234 kg'),('سرعت اولیه: 1,694 m/s','1,694 m/s'),('شتاب گرانشی ماه: 1.62 m/s²','1.62 m/s²'),('دمای محیط: −25°C','−25°C'),('نسخه نرم‌افزار: v1.0.1','v1.0.1'),('جرم (15 kg)','(15 kg)')]
script='const fs=require("fs"),vm=require("vm"); const c=vm.createContext({}); vm.runInContext(fs.readFileSync("extension/settings.js","utf8"),c); const cases='+json.dumps([s for s,_ in cases],ensure_ascii=False)+'; console.log(JSON.stringify(cases.map(s=>c.pcrtlIsolateNumbers(s))));'
out=json.loads(subprocess.check_output(['node','-e',script],text=True))
for (source,expected), rendered in zip(cases,out):
 before=visual(source); after=visual(rendered)
 assert expected in after,(after,expected)
 print('BEFORE:',before,' | AFTER:',after)
print('PASS: all',len(cases),'visual bidi tests using FriBidi')
