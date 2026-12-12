import fs from 'node:fs'
import {harbour} from './tension.mjs'
import {find} from './frame.mjs'
const {socks}=harbour()
const entries=[[15,4892],[15,4940],[15,4962],[15,4988],[10,2750],[10,2766],[10,2778],[10,2800],[10,2820],[27,4938],[27,4970],[27,4998]]
const result=entries.map(([mast,n])=>find(socks[mast],n))
fs.writeFileSync('qa/optic/refined.json',JSON.stringify(result,null,2))
