import { readFileSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

// New directories must never opt themselves into either catalogue.
export function includedProducts(root) {
  const ids=JSON.parse(readFileSync(join(root,'included.json'),'utf8'));
  if(!Array.isArray(ids) || !ids.length || new Set(ids).size!==ids.length)
    throw Error('Expected a nonempty list of unique product IDs in included.json');
  for(const id of ids) {
    if(typeof id!=='string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
      throw Error('Invalid product ID in included.json');
    if(!lstatSync(join(root,'products',id),{throwIfNoEntry:false})?.isDirectory())
      throw Error('Missing '+id+'. Restore its product folder.');
  }
  return ids;
}
