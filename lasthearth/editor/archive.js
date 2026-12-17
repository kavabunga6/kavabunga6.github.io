// A .lhmod is either UTF-8 text or a ZIP32 package. Never extract files to disk.
// Validate the central directory and both size limits before inflating any entry.
'use strict';
const HearthArchive = (() => {
  const H=HearthFormat, manifest='manifest.json', maxBytes=6*1024*1024, expanded=2*maxBytes;
  const utf8=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
  const table=Uint32Array.from({length:256},(_,c)=>{
    for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);
    return c;
  });
  function crc32(bytes){
    let c=0xffffffff;
    for(const b of bytes)c=table[(c^b)&255]^(c>>>8);
    return (~c)>>>0;
  }
  function check(ok,en,key='ZIP_INVALID',path='ZIP'){
    if(ok)return;
    const error=new Error(HearthCopy.get(en,key,[]));error.path=path;throw error;
  }
  function bounds(count,size,en){
    check(count<=256 && size<=expanded,en,'ZIP_LIMIT');
  }
  function inspect(name,bytes,en){
    check(bytes.length<=maxBytes,en,'ZIP_LIMIT',name);
    check(H.assetPath(name),en,'ZIP_PATH',name);
    const sig=(offset,s)=>[...s].every((v,i)=>bytes[offset+i]===v.charCodeAt(0));
    const requireMedia=ok=>check(ok,en,'ZIP_MEDIA',name);
    if(name.endsWith('.png')){
      requireMedia(bytes.length>=45 && sig(0,'\x89PNG\r\n\x1a\n\0\0\0\rIHDR'));
      const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
      const width=view.getUint32(16),height=view.getUint32(20);
      requireMedia(width>0 && height>0 && width<=1280 && height<=1024);
      return {width,height};
    }
    if(name.endsWith('.wav'))requireMedia(bytes.length>=32 && sig(0,'RIFF') && sig(8,'WAVE'));
    else requireMedia(bytes.length>=32 && sig(0,'OggS'));
    return {};
  }
  function validate(doc,assets,en=false){
    if(assets.size)check([3,4].includes(doc.api),en,'ZIP_API');
    let total=H.bytes(H.encode(doc)),count=1;
    for(const [name,bytes] of assets)if(name!==manifest){
      total+=bytes.length;count++;inspect(name,bytes,en);
    }
    bounds(count,total,en);
    const used=new Set();
    for(const kind of ['motions','sounds'])for(const [i,row] of (doc[kind]??[]).entries()){
      const path=kind+'['+i+'].file',bytes=assets.get(row.file);
      check(bytes,en,'ZIP_MISSING',path);used.add(row.file);
      if(kind==='motions'){
        const {width,height}=inspect(row.file,bytes,en);
        check(width%10===0 && height%8===0,en,'ZIP_DIMENSIONS',path);
      }
    }
    for(const name of assets.keys())if(name!==manifest)check(used.has(name),en,'ZIP_UNUSED',name);
  }
  async function inflate(data,size,en){
    let stream;
    try {stream=new DecompressionStream('deflate-raw');}
    catch {check(false,en,'ZIP_BROWSER');}
    const reader=new Blob([data]).stream().pipeThrough(stream).getReader();
    const bytes=new Uint8Array(size);
    let at=0;
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      if(at+value.length>size){await reader.cancel();check(false,en);}
      bytes.set(value,at);at+=value.length;
    }
    check(at===size,en);return bytes;
  }
  async function unzip(data,en){
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
    const u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true);
    const end=data.length-22;
    check(end>=0 && u32(end)===0x06054b50 && !u16(end+20) && u32(end+4)===0 && u16(end+8)===u16(end+10),en);
    const count=u16(end+10),dir=u32(end+16),entries=[],names=new Set();
    check(count>0 && count<=256 && dir+u32(end+12)===end,en);
    let pos=dir,total=0;
    for(let n=0;n<count;n++){
      check(pos+46<=end && u32(pos)===0x02014b50 && u16(pos+34)===0,en);
      const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),length=u32(pos+20),size=u32(pos+24);
      const chars=u16(pos+28),head=u32(pos+42);
      const next=pos+46+chars+u16(pos+30)+u16(pos+32);
      check(next<=end && chars<=256 && head+30<=dir && !(flags&~0x080e) && [0,8].includes(method),en);
      const name=decoder.decode(data.subarray(pos+46,pos+46+chars));
      check(name===manifest || H.assetPath(name),en,'ZIP_PATH',name);
      check(!names.has(name),en,'ZIP_DUPLICATE',name);names.add(name);
      check(u32(head)===0x04034b50 && u16(head+6)===flags && u16(head+8)===method && u16(head+26)===chars,en);
      const start=head+30+chars+u16(head+28);
      check(start+length<=dir && decoder.decode(data.subarray(head+30,head+30+chars))===name,en);
      if(!(flags&8))check(u32(head+14)===crc && u32(head+18)===length && u32(head+22)===size,en);
      check(size<=maxBytes,en,'ZIP_LIMIT',name);
      if(name===manifest)check(size<=H.limit,en,'FILE_EXCEEDS_512_KIB',manifest);
      bounds(count,total+=size,en);
      entries.push({name,head,start,method,length,size,crc});pos=next;
    }
    check(pos===end && names.has(manifest),en);
    const assets=new Map();let previous=0,source;
    for(const {name,head,start,method,length,size,crc} of entries.sort((a,b)=>a.head-b.head)){
      check(head>=previous,en);previous=start+length;
      const raw=data.subarray(start,previous);
      const bytes=method===8?await inflate(raw,size,en):raw.slice();
      check(bytes.length===size && crc32(bytes)===crc,en);
      if(name===manifest) {source=decoder.decode(bytes);assets.set(name,null);}
      else if(!name.endsWith('/'))assets.set(name,bytes);
    }
    return {source,assets};
  }
  async function read(file,en=false,allowManifest=false){
    check(file.size<=maxBytes,en,'ZIP_LIMIT');
    const data=new Uint8Array(await file.arrayBuffer());
    const {source,assets}=data[0]===80 && data[1]===75 ? await unzip(data,en) :
      {source:decoder.decode(data),assets:new Map()};
    const pack=H.pack(source,en);
    if(assets.size){
      pack.archiveBytes=6+4*Math.ceil(data.length/3);
      pack.mediaBytes=[...assets.values()].reduce((sum,bytes)=>sum+(bytes?.length??0),0);
    }
    // A standalone manifest may be opened to attach its media in the editor.
    // Packages and dependencies must always be complete, as must every export.
    if(assets.size || !allowManifest)validate(pack.doc,assets,en);
    return {pack,assets};
  }
  async function zip(source,assets,en=false){
    const doc=H.verify(source,en).doc;
    check([3,4].includes(doc.api),en,'ZIP_API');validate(doc,assets,en);
    const entries=new Map([[manifest,null],...assets]);
    // Keep an imported archive's order even if the manifest was not first.
    const files=[],directory=[];let offset=0,dirSize=0;
    const order=assets.has(manifest)?assets.keys():entries.keys();
    for(const path of order){
      const name=utf8.encode(path),bytes=path===manifest?utf8.encode(source):assets.get(path);
      let payload=bytes,method=0,stream;
      try {stream=new CompressionStream('deflate-raw');} catch { /* stored entries work offline too */ }
      if(stream && bytes.length>=256){
        const buffer=await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer();
        if(buffer.byteLength<bytes.length){payload=new Uint8Array(buffer);method=8;}
      }
      const local=new DataView(new ArrayBuffer(30)),central=new DataView(new ArrayBuffer(46));
      local.setUint32(0,0x04034b50,true);local.setUint16(4,20,true);local.setUint16(6,0x0800,true);
      local.setUint16(8,method,true);local.setUint16(12,33,true);local.setUint32(14,crc32(bytes),true);
      local.setUint32(18,payload.length,true);local.setUint32(22,bytes.length,true);local.setUint16(26,name.length,true);
      central.setUint32(0,0x02014b50,true);central.setUint16(4,20,true);
      new Uint8Array(central.buffer).set(new Uint8Array(local.buffer,4,24),6);central.setUint32(42,offset,true);
      files.push(local,name,payload);directory.push(central,name);
      offset+=30+name.length+payload.length;dirSize+=46+name.length;
    }
    check(offset+dirSize+22<=maxBytes,en,'ZIP_LIMIT');
    const end=new DataView(new ArrayBuffer(22));
    end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.size,true);end.setUint16(10,entries.size,true);
    end.setUint32(12,dirSize,true);end.setUint32(16,offset,true);
    return new Blob([...files,...directory,end],{type:'application/zip'});
  }
  // Keep the draft's binary attachments out of localStorage and out of JSON
  // history. A revision prevents attaching a different tab's files to a draft.
  let connection;
  async function draft(value){
    connection??=new Promise((resolve,reject)=>{
      const request=indexedDB.open('lasthearth-media',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('draft');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=request.onblocked=()=>reject(Error('IndexedDB'));
    });
    const db=await connection;
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('draft',value===undefined?'readonly':'readwrite'),store=tx.objectStore('draft');
      const request=value===undefined?store.get('current'):value?store.put(value,'current'):store.delete('current');
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=tx.onerror=()=>reject(Error('IndexedDB'));
    });
  }
  return {read,zip,validate,inspect,manifest,expanded,draft};
})();
