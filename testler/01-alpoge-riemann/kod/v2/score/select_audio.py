"""Search Taha's active Epidemic connector via Claude. No URLs written or printed."""
import subprocess, json, re, sys,os
query="""Use the connected Epidemic Sound MCP only. Existing subscription only, no spending or signup. Find epic dark choral trailer music (huge mixed choir and thunderous drums, relentless strings and brass, emotional and monumental like the climax of a dark hero trailer) AND hard melodic Brazilian phonk with massive distorted cowbell+bass drop. Look for 130-160 bpm or half-time. Prefer high energy and actual choir, mostly instrumental, no lyrical verses. Search both categories, select 2 strongest choral trailers and 1 savage melodic phonk with genuine climax, use DownloadRecording to get each full mix MP3 or WAV for my authorized existing account. Report ONLY recording title artist BPM key UUID and genre for each, no links or secrets in your answer. The local caller will ingest results from successful DownloadRecording in memory, you needn't use shell or file tools. No other tools except ToolSearch to discover the connector. If unavailable, say so immediately and stop."""
args=['claude','-p','--no-session-persistence','--output-format','stream-json','--verbose','--effort','low','--model','sonnet',query]
p=subprocess.Popen(args,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True)
def clean(s):
    s=re.sub(r'https?[^\s"]+','[link]',s)
    s=re.sub(r'[a-zA-Z0-9_.+=\-]{64,}','[opaque]',s)
    return s[:1400]
calls={}; files=0
for line in p.stdout:
    try:d=json.loads(line)
    except:continue
    if d.get('type')=='system' and d.get('subtype')=='init':
        print('MCP',[(s.get('name'),s.get('status')) for s in d.get('mcp_servers',[]) if 'epidemic' in str(s.get('name')).lower()],flush=True)
    if d.get('type')=='assistant':
        for b in d.get('message',{}).get('content',[]):
            if b.get('type')=='tool_use':
                name=b.get('name','')
                print('Tool',clean(name),flush=True)
                calls[b.get('id')]=name
    if d.get('type')=='user':
        for b in d.get('message',{}).get('content',[]):
            name=calls.get(b.get('tool_use_id'),'')
            if b.get('is_error'):
                print('Connector error from',clean(name), flush=True)
            elif 'DownloadRecording' in name:
                import urllib.request,urllib.parse,shutil
                raw=b.get('content','')
                texts=[raw] if isinstance(raw,str) else [z.get('text','') for z in raw if isinstance(z,dict)]
                urls=[u for t in texts for u in re.findall(r'https://[^\s"<>\\]+',t)]
                print('Download response links',len(urls),flush=True)
                for u in urls:
                    host=urllib.parse.urlparse(u).hostname or ''
                    if not any(host==s or host.endswith('.'+s) for s in ('epidemicsound.com','epidemicsoundcdn.com','epidemic.site','amazonaws.com','cloudfront.net','googleapis.com','epidemicsound.com.cn','es-cdn.com')):
                        print('Unrecognized download domain, skipping',clean(host),flush=True)
                        continue
                    try:
                        with urllib.request.urlopen(u,timeout=40) as r:
                            if 'audio' not in r.headers.get('Content-Type','') and 'octet-stream' not in r.headers.get('Content-Type',''):continue
                            fname='es-%02d.audio'%(files+1)
                            with open(fname,'xb') as f:shutil.copyfileobj(r,f)
                            files+=1
                            print('Downloaded',fname,os.stat(fname).st_size,flush=True)
                            break
                    except Exception as e:print('Download issue',type(e).__name__,flush=True)
    if d.get('type')=='result':
        print('Answer',clean(d.get('result','')),flush=True)
        print('Permission denials:',[clean(t.get('tool_name','')) for t in d.get('permission_denials',[])],flush=True)
print('exit',p.wait())
