const invalid='Use a CSV or XLSX file with Name in cell A1 and one name per row.';
const decoder=new TextDecoder('utf-8',{fatal:true});

function validate(rows:string[]) {
  if (rows.shift()?.trim().toLowerCase()!=='name') throw Error(invalid);
  const names=rows.map(value=>value.trim()).filter(Boolean);
  if (!names.length || names.length>500 || names.some(name=>name.length>100 || /[\u0000-\u001f]/.test(name)))
    throw Error('Use 1 to 500 guest names, each up to 100 characters.');
  if (new Set(names.map(name=>name.toLowerCase())).size!==names.length)
    throw Error('Duplicate names found. Add a distinguishing initial or label.');
  return names;
}

export function csvNames(text:string) {
  const rows:string[]=[];
  let column=0, value='', quoted=false, closed=false, start=true;
  for (let i=0;i<text.length;i++) {
    const char=text[i];
    if (quoted) {
      if (char==='"') {
        if (text[i+1]==='"') i++;
        else { quoted=false; closed=true; continue; }
      }
    } else if (char===',' || char==='\r' || char==='\n') {
      if (char===',') column++;
      else {
        rows.push(value);
        if (rows.length>10000) throw Error(invalid);
        if (char==='\r' && text[i+1]==='\n') i++;
        value='';
        column=0;
      }
      closed=false;
      start=true;
      continue;
    } else if (closed) throw Error(invalid);
    else if (char==='"') {
      if (!start) throw Error(invalid);
      quoted=true;
      start=false;
      continue;
    }
    if (column===0) value+=char;
    start=false;
  }
  if (quoted) throw Error(invalid);
  rows.push(value);
  return validate(rows);
}

// Read only the two XML parts needed for column A. Never evaluate formulas or open links.
async function workbook(bytes:ArrayBuffer) {
  const view=new DataView(bytes);
  const word=(i:number)=>view.getUint16(i,true);
  const long=(i:number)=>view.getUint32(i,true);
  let end=bytes.byteLength-22;
  while (end>=0 && long(end)!==0x06054b50) end--;
  if (end<0 || word(end+10)>512) throw Error(invalid);
  let pos=long(end+16);
  const parts=new Map<string,Document>();
  for (let i=0;i<word(end+10);i++) {
    if (long(pos)!==0x02014b50) throw Error(invalid);
    const path=decoder.decode(bytes.slice(pos+46,pos+46+word(pos+28)));
    const offset=long(pos+42),method=word(pos+10),size=long(pos+20),length=long(pos+24);
    pos+=46+word(pos+28)+word(pos+30)+word(pos+32);
    if (!['xl/sharedStrings.xml','xl/worksheets/sheet1.xml'].includes(path)) continue;
    if (parts.has(path) || long(offset)!==0x04034b50 || length>2000000 || ![0,8].includes(method)) throw Error(invalid);
    const start=offset+30+word(offset+26)+word(offset+28);
    if (start+size>bytes.byteLength) throw Error(invalid);
    const source=new Blob([bytes.slice(start,start+size)]).stream();
    const reader=(method===8 ? source.pipeThrough(new DecompressionStream('deflate-raw')) : source).getReader();
    const output=new Uint8Array(length);
    let used=0;
    try {
      while (true) {
        const chunk=await reader.read();
        if (chunk.done) break;
        output.set(chunk.value,used);
        used+=chunk.value.length;
      }
    } finally { await reader.cancel(); }
    if (used!==length) throw Error(invalid);
    const xml=decoder.decode(output);
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error(invalid);
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    if (doc.querySelector('parsererror')) throw Error(invalid);
    parts.set(path,doc);
  }
  const sheet=parts.get('xl/worksheets/sheet1.xml');
  if (!sheet) throw Error(invalid);
  const strings=Array.from(parts.get('xl/sharedStrings.xml')?.querySelectorAll('si')??[],node=>node.textContent??'');
  const rows:string[]=[];
  for (const cell of Array.from(sheet.querySelectorAll('sheetData row c'))) {
    const address=cell.getAttribute('r')??'';
    if (!/^A\d+$/.test(address)) continue;
    if (cell.querySelector('f') || (!rows.length && address!=='A1')) throw Error(invalid);
    const value=cell.querySelector('v')?.textContent??'';
    const type=cell.getAttribute('t');
    if (type==='s' && /^\d+$/.test(value) && strings[Number(value)]!==undefined) rows.push(strings[Number(value)]);
    else if (type==='inlineStr') rows.push(cell.querySelector('is')?.textContent??'');
    else if (value) throw Error(invalid);
  }
  return validate(rows);
}

export async function guestNames(file:File) {
  if (file.size>1000000) throw Error('Use a file up to 1 MB.');
  if (/\.csv$/i.test(file.name)) return csvNames(decoder.decode(await file.arrayBuffer()));
  if (!/\.xlsx$/i.test(file.name)) throw Error(invalid);
  return workbook(await file.arrayBuffer());
}
