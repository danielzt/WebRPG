// Gera PNGs da cena de referência sem navegador: node renderizar.cjs cena-referencia.dc.html (grava cena-<estilo>-<cenario>.png na pasta atual). A lista de cenários fica no laço lá embaixo.
const fs=require('fs'),zlib=require('zlib');
const src=fs.readFileSync(process.argv[2],'utf8');
const js=src.split('data-dc-script')[1].split('>').slice(1).join('>').split('</script>')[0];
global.DCLogic=class{constructor(){this.props={};}};
const Comp=new Function(js+'; return {Component};')();
const crcT=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcT[n]=c>>>0;}
const crc=b=>{let c=0xffffffff;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c]);};
for (const [est,cen] of [['aventura','vila'],['aventura','patio'],['aventura','adega'],['aventura','biblioteca'],['aventura','labirinto'],['aventura','subterraneo'],['aventura','saloes'],['aventura','trono'],['aventura','salao']]){
  const c=new Comp.Component(); c.props={estilo:est,cenario:cen};
  let out; const cv={getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:(img)=>{out=img;}})};
  c.renderVals().setCv(cv);
  const S=3,W=cv.width*S,H=cv.height*S; const raw=Buffer.alloc((W*3+1)*H);
  for(let y=0;y<H;y++){raw[y*(W*3+1)]=0;for(let x=0;x<W;x++){const i=((Math.floor(y/S))*cv.width+Math.floor(x/S))*4;const o=y*(W*3+1)+1+x*3;raw[o]=out.data[i];raw[o+1]=out.data[i+1];raw[o+2]=out.data[i+2];}}
  const ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=2;
  fs.writeFileSync('cena-'+est+'-'+cen+'.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
console.log('ok');
