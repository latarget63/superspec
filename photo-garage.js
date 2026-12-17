// Whole-car silhouettes traced on the actual source images; separate from paint masks.
const shapes={"three":[1672,941,"M 222 614 Q 220 594 233 582 Q 230 498 285 451 Q 357 397 500 316 L 522 290 Q 519 276 540 271 L 581 235 Q 697 123 788 101 Q 876 75 969 76 L 969 92 L 1078 0 L 1082 0 L 978 92 L 981 102 Q 1120 65 1240 82 Q 1375 88 1432 191 L 1460 240 Q 1508 278 1518 335 L 1526 399 Q 1530 437 1514 470 Q 1515 605 1480 648 Q 1455 668 1419 650 L 1398 624 Q 1332 668 1201 743 Q 1190 857 1147 892 Q 1100 917 1048 897 L 1003 849 Q 824 867 669 849 L 385 815 Q 350 821 317 800 Q 267 790 253 762 Q 244 743 258 716 Q 231 678 222 646 Z"],"wheel":[1672,941,"M 0 310 Q 16 257 77 218 Q 190 153 319 115 L 500 70 L 608 57 Q 658 17 711 0 L 1672 0 L 1672 509 L 1672 587 Q 1650 579 1637 523 Q 1474 592 1223 678 Q 1214 807 1140 877 Q 1080 927 984 920 Q 896 916 839 872 Q 796 840 756 792 Q 638 829 495 815 Q 306 805 184 761 Q 107 733 29 670 L 14 600 L 0 581 Z"],"side":[1672,941,"M 45 579 Q 39 559 61 543 Q 65 488 128 451 Q 234 399 390 362 Q 421 338 455 338 Q 600 246 776 184 Q 864 148 1010 148 L 1229 155 L 1364 9 L 1368 10 L 1249 158 Q 1352 163 1382 184 Q 1389 194 1381 220 L 1517 302 Q 1547 295 1538 317 L 1570 353 Q 1608 382 1613 447 L 1618 493 Q 1647 516 1641 546 L 1625 611 Q 1660 645 1617 659 L 1569 675 Q 1554 766 1495 794 Q 1444 816 1388 804 Q 1300 790 1276 710 L 496 724 Q 474 790 407 807 Q 335 827 275 790 Q 222 763 209 714 L 185 716 Q 79 706 63 664 L 69 636 Q 48 619 53 599 Z"],"rearThree":[1672,941,"M 169 494 L 176 420 Q 173 347 230 306 L 244 295 Q 226 281 236 255 Q 247 232 300 236 L 311 247 Q 381 138 484 86 Q 561 46 687 47 Q 1051 27 1193 72 Q 1241 83 1262 119 Q 1341 197 1412 282 Q 1458 323 1476 365 Q 1488 392 1480 428 L 1493 480 Q 1522 503 1513 541 L 1502 623 Q 1518 655 1499 681 Q 1482 697 1464 699 Q 1453 763 1408 790 Q 1360 813 1307 794 Q 1265 774 1243 719 L 1000 748 Q 1004 770 979 772 Q 956 771 941 749 L 768 762 Q 749 843 703 875 Q 660 901 617 879 Q 571 852 555 790 L 550 708 L 316 607 Q 302 651 263 657 Q 208 662 190 603 Q 177 557 183 507 Z"],"top":[1672,941,"M 252 635 Q 247 620 259 601 Q 256 531 298 485 Q 354 427 499 343 L 535 306 Q 531 292 547 285 Q 646 186 737 149 Q 803 114 907 104 L 1027 2 L 1032 3 L 922 117 Q 1094 72 1243 111 Q 1326 127 1365 196 L 1401 250 Q 1436 267 1441 313 L 1445 382 Q 1451 410 1434 443 Q 1441 532 1401 587 Q 1378 614 1334 601 L 1320 585 Q 1195 664 1065 740 Q 1050 839 1018 872 Q 982 905 934 881 L 899 850 Q 764 867 603 850 L 379 802 Q 309 789 281 752 Q 270 735 281 708 Q 257 680 252 652 Z"],"front":[1672,941,"M 341 609 Q 329 477 407 347 L 430 316 Q 385 312 376 288 Q 365 258 391 250 Q 430 240 453 264 Q 501 161 552 103 Q 584 65 630 61 L 830 57 L 832 20 L 835 20 L 839 57 L 1043 65 Q 1095 71 1125 109 Q 1184 175 1225 262 Q 1253 242 1291 251 Q 1321 260 1317 282 Q 1316 306 1246 322 Q 1323 450 1328 552 L 1325 704 Q 1326 810 1301 853 Q 1281 867 1231 860 L 1013 856 L 654 856 L 446 862 Q 397 865 378 848 Q 346 807 345 719 Z"],"rear":[1449,1086,"M 292 770 Q 290 744 300 725 L 302 669 Q 299 593 339 545 Q 380 493 407 433 Q 453 329 480 300 Q 512 264 587 265 Q 790 251 967 268 Q 1035 274 1071 324 Q 1115 384 1145 452 L 1196 534 Q 1237 568 1240 626 L 1242 713 Q 1259 753 1251 785 L 1243 861 Q 1239 906 1216 925 Q 1210 977 1185 995 Q 1142 1012 1088 994 L 1064 950 L 559 962 L 534 981 L 508 981 L 488 960 L 458 964 Q 438 1006 392 1014 Q 339 1013 324 977 L 314 935 Q 294 904 291 852 Z"]};
const views={three:[.57,.51],wheel:[.42,.25],side:[.5,.43],rearThree:[.46,.48],top:[.56,.31],front:[.5,.44],rear:[.53,.47]};
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export function buildPhotoGarage(id,w,h,blue){
 const shape=shapes[id];if(!shape||(!blue&&id!=='rear'))return null;
 const [sw,sh,path]=shape;
 if(Math.abs(w/h-sw/sh)>.025)return null;
 const mask=canvas(w,h),m=mask.getContext('2d');m.scale(w/sw,h/sh);m.fillStyle='#fff';m.fill(new Path2D(path));
 const d=m.getImageData(0,0,w,h).data;let minX=w,maxX=0,maxY=0;
 for(let j=0;j<w*h;j++){if(d[j*4+3]>127){minX=Math.min(minX,j%w);maxX=Math.max(maxX,j%w);maxY=Math.max(maxY,Math.floor(j/w));}}
 if(maxX<=minX)return null;
 const background=canvas(w,h),x=background.getContext('2d');x.scale(w/1000,h/600);
 const [vx,hy]=views[id],vanX=vx*1000,horizon=hy*600;
 const poly=(p,fill)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fillStyle=fill;x.fill();};
 const grad=(a,b,c,d,stops)=>{const g=x.createLinearGradient(a,b,c,d);stops.forEach(([p,col])=>g.addColorStop(p,col));return g;};
 x.fillStyle=grad(0,0,1000,horizon,[[0,'#1c2024'],[.46,'#525357'],[1,'#202226']]);x.fillRect(0,0,1000,horizon);
 const corner=vanX+(id==='rearThree'?180:-180);
 poly([[0,0],[corner,0],[corner,horizon],[0,horizon+65]],'#272a2e');
 for(let i=0;i<8;i++){const a=i*145-80;const b=vanX+(a-vanX)*.82;x.strokeStyle='#151719';x.lineWidth=2;x.beginPath();x.moveTo(a,0);x.lineTo(b,horizon);x.stroke();}
 // Ribbed workshop door and dark cabinets.
 const doorX=id==='rearThree'?780:22,doorW=150;
 x.fillStyle='#15181c';x.fillRect(doorX,34,doorW,Math.max(30,horizon-42));
 for(let y=42;y<horizon-10;y+=13){x.fillStyle='#34383b';x.fillRect(doorX+4,y,doorW-8,10);x.fillStyle='#22262a';x.fillRect(doorX+4,y+9,doorW-8,2);}
 const cabinetX=id==='rearThree'?35:830;
 x.fillStyle='#151719';x.fillRect(cabinetX,horizon-80,130,80);x.fillStyle='#66686a';x.fillRect(cabinetX-4,horizon-82,138,5);
 for(let i=0;i<4;i++){x.fillStyle='#303337';x.fillRect(cabinetX+5,horizon-73+i*17,120,14);x.fillStyle='#a5a4a0';x.fillRect(cabinetX+45,horizon-68+i*17,39,2);}
 // Gold vertical lighting and soft light spills.
 for(const a of [190,805]){const glow=x.createRadialGradient(a,horizon*.48,2,a,horizon*.48,135);glow.addColorStop(0,'#e6bb7055');glow.addColorStop(1,'#e6bb7000');x.fillStyle=glow;x.fillRect(a-140,0,280,horizon);x.shadowColor='#ffc275';x.shadowBlur=14;x.fillStyle='#ffe0a6';x.fillRect(a,16,3,Math.max(10,horizon-25));x.shadowBlur=0;}
 x.fillStyle='#17191b';x.fillRect(0,0,1000,18);
 for(const a of [280,510,740]){poly([[a-65,0],[a+65,0],[a+39,15],[a-39,15]],'#eff6ff');}
 // Polished concrete floor with perspective joints and light reflections.
 x.fillStyle=grad(0,horizon,0,600,[[0,'#42464a'],[.3,'#686c70'],[.65,'#45484c'],[1,'#24272a']]);x.fillRect(0,horizon,1000,600-horizon);
 for(let i=-5;i<=5;i++){x.strokeStyle='#22272c70';x.lineWidth=1.2;x.beginPath();x.moveTo(vanX+i*23,horizon);x.lineTo(vanX+i*215,600);x.stroke();}
 for(const t of [.09,.22,.41,.69,.97]){x.strokeStyle='#292d3075';x.beginPath();x.moveTo(0,horizon+(600-horizon)*t);x.lineTo(1000,horizon+(600-horizon)*t);x.stroke();}
 for(const a of [190,805]){poly([[a-2,horizon],[a+4,horizon],[a+(a-vanX)*.5+17,600],[a+(a-vanX)*.5-17,600]],grad(0,horizon,0,600,[[0,'#e5b56866'],[1,'#e5b56800']]));}
 x.strokeStyle='#efb96b';x.lineWidth=2;x.shadowColor='#ffad53';x.shadowBlur=8;x.beginPath();x.ellipse(vanX,horizon+(600-horizon)*.55,490,(600-horizon)*.25,0,0,Math.PI*2);x.stroke();x.shadowBlur=0;
 return {background,mask,minX,maxX,maxY};
}
