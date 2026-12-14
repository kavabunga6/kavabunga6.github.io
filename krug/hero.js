'use strict'
// Original tabletop illustration. All shapes stay sharp at any device scale.
window.tabletopArt=()=>`<svg class="table-art" viewBox="0 0 640 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
 <linearGradient id="hc" x2=".73" y2="1"><stop stop-color="#fffef2"/><stop offset="1" stop-color="#ffdea0"/></linearGradient>
 <linearGradient id="hp" x2=".57" y2="1"><stop stop-color="#ffc377"/><stop offset="1" stop-color="#ff5964"/></linearGradient>
 <linearGradient id="hd" x1=".2" y1=".1" x2=".86" y2=".9"><stop stop-color="#fff4cc"/><stop offset="1" stop-color="#fca169"/></linearGradient>
 <linearGradient id="ht" x2=".33" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#efe7ff"/></linearGradient>
 <linearGradient id="hl" x1=".6" y1="0" x2=".3" y2="1"><stop stop-color="#dfcdff"/><stop offset="1" stop-color="#9d8aff"/></linearGradient>
 <linearGradient id="hr" x2=".6" y2="1"><stop stop-color="#a595ff"/><stop offset="1" stop-color="#695de2"/></linearGradient>
 <linearGradient id="hs" x2=".55" y2="1"><stop stop-color="#ffda86"/><stop offset="1" stop-color="#ff9346"/></linearGradient>
 <linearGradient id="hchip" x2="1" y2="0"><stop stop-color="#cb425e"/><stop offset=".18" stop-color="#ff806f"/><stop offset=".48" stop-color="#d23a65"/><stop offset="1" stop-color="#aa2155"/></linearGradient>
 <path id="hstar" d="M0-12Q1-1 10 0Q1 1 0 12Q-1 1-10 0Q-1-1 0-12" fill="currentColor"/>
 <path id="hheart" d="M0 25C-7 18-34 2-29-15C-25-30-9-29 0-18C9-29 25-30 29-15C34 2 7 18 0 25" fill="#ef425c"/>
 <g id="hchipg">
  <path d="M-50 0a50 34 0 0 0 100 0v12a50 34 0 0 1-100 0Z" fill="url(#hchip)"/>
  <path d="M-38 21v12l11 6V27zm37 12v12h12V33zm39-11v12l9-10V13z" fill="#ffc585"/>
  <ellipse rx="50" ry="33" fill="#fd5f65" stroke="#ffbbb0" stroke-width="2"/>
  <ellipse rx="43" ry="28" stroke="#fff1cb" stroke-width="10" stroke-dasharray="14 19"/>
  <ellipse rx="34" ry="22" fill="#cb365d"/><ellipse cy="2" rx="33" ry="20" fill="#fa5663"/>
  <path d="M0-14 7-5 23-5 12 3 14 14 0 9-14 14-12 3-23-5-7-5Z" fill="#ffe2a1"/>
 </g>
</defs>
<ellipse cx="357" cy="127" rx="281" ry="89" transform="rotate(-13 357 127)" stroke="#d1bcff" stroke-width="1.5" opacity=".32"/>
<ellipse cx="360" cy="102" rx="217" ry="142" transform="rotate(-31 360 102)" stroke="#dac6ff" stroke-width="1.3" stroke-dasharray="5 9" opacity=".4"/>
<path d="M50 199Q136 262 309 179T622 3" stroke="#cfacff" stroke-width="3" opacity=".24" stroke-linecap="round"/>
<g color="#ffdb8d"><use href="#hstar" x="125" y="65"/><use href="#hstar" transform="translate(246 23) scale(.8)"/><use href="#hstar" transform="translate(540 122) scale(1.35)"/><use href="#hstar" x="384" y="211"/></g>
<g color="#edeaff"><use href="#hstar" transform="translate(598 75) scale(.65)"/><use href="#hstar" transform="translate(92 167) scale(.6)"/><use href="#hstar" transform="translate(303 183) scale(.65)"/><use href="#hstar" transform="translate(460 35) scale(.8)"/></g>
<path d="M113 125l16-10m407-76 6-14M303 22l7 9m249 159 14 6M242 209l10-4" stroke-linecap="round" stroke-width="6" stroke="#ffaf7a"/>
<path d="M215 24l-4 9m379 119 11-2M87 98l-9-2m286 106 5 6" stroke-linecap="round" stroke-width="5" stroke="#c8adff"/>
<g transform="translate(187 165) rotate(-17) scale(.86)"><use href="#hchipg"/></g>
<g transform="translate(431 125) rotate(24)">
 <rect x="-52" y="-75" width="104" height="156" rx="13" fill="#b47262"/>
 <rect x="-52" y="-80" width="104" height="156" rx="13" fill="url(#hc)" stroke="#fff9dc" stroke-width="2"/>
 <rect x="-45" y="-73" width="90" height="142" rx="9" stroke="#cb7253" stroke-width="1.6"/>
 <use href="#hheart" transform="scale(1.05)"/><use href="#hheart" transform="translate(-32 -57) scale(.28)"/><use href="#hheart" transform="translate(32 54) scale(-.28)"/>
</g>
<g transform="translate(304 107) rotate(-14) scale(.95)">
 <path d="M-88-46Q-88-55-77-61L-8-94Q0-98 9-94L78-61Q88-55 88-45L88 43Q88 55 79 60L9 99Q0 104-9 99L-79 60Q-88 55-88 44Z" fill="#7355bb"/>
 <path d="M-88-46Q-88-55-77-61L-8-94Q0-98 9-94L78-61Q88-55 88-45L88 40Q88 51 79 56L9 95Q0 100-9 95L-79 56Q-88 51-88 41Z" fill="url(#hl)" stroke="#e1d6ff" stroke-width="2.5"/>
 <path d="M0-5Q3-12 12-17L76-53Q88-58 88-44V40Q88 51 79 56L9 95Q0 100 0 92Z" fill="url(#hr)"/>
 <path d="M-83-54Q-84-58-75-62L-9-94Q0-98 9-94L75-62Q87-56 79-51L9-13Q0-8-10-13L-78-50Q-82-52-83-54Z" fill="url(#ht)" stroke="white" stroke-width="2.5"/>
 <path d="M0-9V90" stroke="#e4daff" stroke-width="3" stroke-linecap="round"/>
 <g fill="#38266e" stroke="#c6adff" stroke-width="2">
  <ellipse cx="0" cy="-54" rx="16" ry="9"/>
  <g transform="matrix(.86 .47 0 1 -44 22)">
   <circle cx="-24" cy="-24" r="10"/><circle cx="24" cy="24" r="10"/><circle cx="0" cy="0" r="10"/>
  </g>
  <g transform="matrix(.86 -.47 0 1 44 22)" stroke="#a795fa">
   <circle cx="-24" cy="-24" r="9"/><circle cx="24" cy="24" r="9"/><circle cx="-24" cy="24" r="9"/><circle cx="24" cy="-24" r="9"/><circle r="9"/>
  </g>
 </g>
</g>
<g transform="translate(480 192) rotate(-10) scale(.74)"><use href="#hchipg"/></g>
<g transform="translate(177 60) rotate(-25) scale(.6)"><circle r="29" fill="#db643c"/><ellipse cy="-6" rx="29" ry="26" fill="url(#hs)" stroke="#ffe2ac" stroke-width="3"/><path d="M0-22 11-5 0 10-11-5Z" fill="#ffeea2"/></g>
<g transform="translate(551 63) rotate(28) scale(.61)">
 <path d="M-29 57Q-36 66 0 67T29 57L20 43 12 8H-12L-20 43Z" fill="#c95835"/>
 <path d="M-28 55Q-31 63 0 63T28 55L18 41 10 8H-10L-18 41Z" fill="url(#hs)" stroke="#ffce76" stroke-width="2"/>
 <ellipse rx="17" ry="6" cy="12" fill="#da6533"/><ellipse rx="17" ry="6" cy="8" fill="#ffdb7d"/>
 <circle r="23" cy="-15" fill="url(#hd)"/><circle r="7" cx="-7" cy="-24" fill="#fff3ba"/>
</g></svg>`
