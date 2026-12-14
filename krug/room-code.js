'use strict'
// A short, reversible LAN invitation. The code names one endpoint and a room
// there. It does not enumerate peers or depend on a public directory.
;(()=>{
 const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
 const defaultPort=8787
 const ipNumber=ip=>ip.split('.').reduce((n,x)=>n*256+Number(x),0)
 const ipString=n=>[24,16,8,0].map(shift=>(n>>>shift)&255).join('.')
 // Keep 192.168/16 first: it fits in 16 bits. Reserve 26 bits for all ranges.
 const ranges=[['192.168.0.0',16],['10.0.0.0',24],['172.16.0.0',20],
  ['169.254.0.0',16],['127.0.0.0',24]].map(([ip,bits])=>[ipNumber(ip),2**bits])
 function indexOf(ip){
  let base=0
  for(const [start,count] of ranges){
   if(ip>=start&&ip<start+count)return base+ip-start
   base+=count
  }
  return -1
 }
 function address(index){
  for(const [start,count] of ranges){
   if(index<count)return ipString(start+index)
   index-=count
  }
  return null
 }
 const bits=(value,n)=>value.toString(2).padStart(n,'0')
 // Small CRC for typos only. Admission still requires a valid ticket and
 // explicit approval on the host. Work in bit strings for payloads over 53 bits.
 function checksum(payload,n){
  const mask=2**n-1,poly={3:3,4:3,8:7}[n]
  let reg=mask
  for(const digit of payload){
   const carry=(reg>>(n-1))^Number(digit)
   reg=((reg<<1)&mask)^(carry?poly:0)
  }
  return bits(reg,n)
 }
 const layouts={
  20:{ip:16,port:0,check:4,groups:[4,4,4,4,4]},
  22:{ip:26,port:0,check:4,groups:[4,5,4,5,4]},
  24:{ip:16,port:16,check:8,groups:[4,4,4,4,4,4]},
  25:{ip:26,port:16,check:3,groups:[5,5,5,5,5]},
  8:{ip:16,port:0,check:4,groups:[4,4]},
  10:{ip:26,port:0,check:4,groups:[5,5]},
  12:{ip:16,port:16,check:8,groups:[4,4,4]},
  13:{ip:26,port:16,check:3,groups:[4,5,4]}
 }
 function format(raw){
  const groups=layouts[raw.length]?.groups
  if(!groups)return raw
  let start=0
  return groups.map(size=>raw.slice(start,start+=size)).join('-')
 }
 const similar={'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','Р':'P','С':'C','Т':'T','У':'Y','Х':'X'}
 const clean=code=>String(code).toUpperCase().replace(/[\s\u2010-\u2015-]/g,'').replace(/[А-Я]/g,c=>similar[c]||c)
 const online=code=>typeof code==='string'&&code.length===16&&[...code].every(c=>alphabet.includes(c))
 const generate=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>alphabet[b&31]).join('')
 const pretty=code=>online(code)?code.match(/.{4}/g).join('-'):''
 const chars=data=>data.match(/.{5}/g).map(group=>alphabet[parseInt(group,2)]).join('')
 function encode(origin,ticket){
  const long=online(ticket)
  if(!long&&!/^\d{6}$/.test(ticket))return null
  let url
  try{url=new URL(origin)}catch{return null}
  if(url.protocol!=='http:'||url.username||url.password||!/^(\d{1,3}\.){3}\d{1,3}$/.test(url.hostname))return null
  const index=indexOf(ipNumber(url.hostname)),port=Number(url.port||80)
  if(index<0||!port)return null
  const shape=layouts[(long?12:0)+(port===defaultPort?(index<65536?8:10):(index<65536?12:13))]
  const payload=bits(index,shape.ip)+(shape.port?bits(port,16):'')+(long?[...ticket].map(c=>bits(alphabet.indexOf(c),5)).join(''):bits(Number(ticket),20))
  const data=payload+checksum(payload,shape.check)
  return format(chars(data))
 }
 function decode(input){
  if(typeof input!=='string'||input.length>64)return null
  const raw=clean(input),shape=layouts[raw.length]
  if(!shape||[...raw].some(c=>!alphabet.includes(c)))return null
  const data=[...raw].map(c=>bits(alphabet.indexOf(c),5)).join('')
  const payload=data.slice(0,-shape.check)
  if(checksum(payload,shape.check)!==data.slice(-shape.check))return null
  const host=address(parseInt(payload.slice(0,shape.ip),2))
  const offset=shape.ip+shape.port
  const port=shape.port?parseInt(payload.slice(shape.ip,offset),2):defaultPort
  const ticket=raw.length>16?chars(payload.slice(offset)):String(parseInt(payload.slice(offset),2)).padStart(6,'0')
  if(!host||!port||(!online(ticket)&&ticket.length!==6))return null
  const origin='http://'+host+':'+port
  return encode(origin,ticket)===format(raw)?{origin,ticket}:null
 }
 window.RoomCode={encode,decode,clean,online,generate,pretty}
})()
