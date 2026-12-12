import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const label = process.argv[2] || 'paired'
assert(/^[a-z0-9_-]+$/.test(label))
const root = 'qa/hot/' + label
const d = root+'/variants/'
const source = ['tea','arch','cabin','mother'].map(key=>root+'/'+key+'.png')
execFileSync('montage',[...source,'-tile','2x2','-geometry','664x+2+2','-background','#060b14','-quality','95',root+'/sheet.jpg'])
const grid = [
  ['tea','pick','450x200+662+355'],
  ['cabin','mirror','222x100+88+645'],
  ['arch','under','450x200+781+396'],
  ['mother','below','450x200+1470+880']
]
const rows = []
for(const [view, mask, crop] of grid) {
  for(const side of ['base',mask]) {
    const name = d+view+'-'+side+'.png'
    if(!fs.existsSync(name))throw Error(name)
    rows.push('(',name,'-crop',crop,'+repage','-resize','585x260!',')')
  }
}
execFileSync('magick',['montage',...rows,'-tile','2x4','-geometry','+2+2','-background','#060b14',root+'/detail.png'])
