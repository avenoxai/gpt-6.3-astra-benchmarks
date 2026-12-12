import type {Page} from 'playwright-core'
export type Resolution=[number,number]
export interface Sample {
  index:number
  /** Original requestAnimationFrame timestamp in milliseconds. */
  t:number
  /** Seconds since the first active callback, including any pause. */
  elapsed:number
  n:number
  s:number
  x:number
  a:number
  v:number
  cam:boolean
  yaw:number
  pitch:number
  route:number
  screen:Resolution
  /** Time from the browser's frame timestamp to the observer. Not GPU time. */
  callbackLagMs:number
}
export interface Interval extends Sample {
  ms:number
  steps:number
  p95_30:number|null
  count30:number
  segment:number
  done:boolean
  hits:number
  rescues:number
  horns:number
  previous:Sample
}
export interface Statistics {
  frames:number
  medianMs:number|null
  averageMs:number|null
  medianFPS:number|null
  averageFPS:number|null
  p95:number|null
  p99:number|null
  longestMs:number|null
  over25:number
  over50:number
}
export interface WorstWindow extends Statistics {
  p95:number
  from:number
  to:number
  fromRafMs:number
  toRafMs:number
  firstEnd:Sample
  lastEnd:Sample
  peak:Interval
  cameraFrames:{follow:number,cabin:number}
}
export interface Summary extends Statistics {
  callbacks:number
  segments:number
  windows30:number
  worst30:WorstWindow|null
  elapsed:number
  wallSpan:number
  simulationDuration:number
  zeroIntervals:number
  unchangedTicks:number
  screen:Resolution|null
  resolutions:Resolution[]
  start:Sample|null
  end:Sample|null
  byCamera:{follow:Statistics,cabin:Statistics}
  worst:Interval[]
  reason:'manual'|'done'|'error'
  error:string|null
  includeIntro:boolean
  hardware:{
    browser:string|null
    ua:string
    cores:number
    dpr:number
    viewport:Resolution
    webgl2?:boolean
    renderer?:string|null
    buffer?:Resolution|null
    contextLost?:boolean|null
    queryError?:string
    host:{platform:string,release:string,arch:string,cpu?:string}
  }
}
/** Start once inspectVoyage exists. Opening scene skipped by default. */
export function start(page:Page,options?:{includeIntro?:boolean}):Promise<void>
/** On the same page. Optional root receives trace.json and trace-summary.json. */
export function stop(page:Page,root?:string):Promise<Summary>
