import * as React from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { motion, useReducedMotion, AnimatePresence, type MotionValue, useMotionValue, useSpring, useTransform } from "framer-motion"

interface Artwork {src:string;srcSet?:string;alt?:string}
interface Project {heading:string;category:string;art?:Artwork;summary:string}
interface Props extends Project {entry?:boolean;items?:Project[];travel?:number;style?:React.CSSProperties}
const records=new Map<symbol,Project>()
const events=new Set<()=>void>()
function broadcast(){events.forEach(fn=>fn())}
function valid(p:Project){return !!(p?.heading&&p.art?.src&&!p.art.src.startsWith("data:framer/"))}
function RecordSource({heading,category,art,summary,style}:Props){
    const src=art?.src, alt=art?.alt, srcSet=art?.srcSet
    React.useEffect(()=>{
        if(!heading||!src)return
        const id=Symbol()
        records.set(id,{heading,category,summary,art:{src,alt,srcSet}})
        broadcast()
        return ()=>{records.delete(id);broadcast()}
    },[heading,category,summary,src,alt,srcSet])
    return <span style={{...style,pointerEvents:"none",opacity:0}} aria-hidden="true"/>
}
const count=(n:number)=>String(n).padStart(2,"0")
const clamp=(v:number)=>Math.max(0,Math.min(v,1))
const ease:[number,number,number,number]=[.2,.84,.24,1]
const ink="var(--dk-ink,#fffce1)",green="var(--dk-accent,#0ae448)"
const reset:React.CSSProperties={cursor:"pointer",background:"transparent",fontFamily:"inherit",padding:0,border:0,color:"inherit",outlineOffset:3}
function ArcLabel({index:i,n,item,ix,go,still,position}:{
    index:number;n:number;item:Project;ix:number;go:(index:number)=>void;still:boolean;position:MotionValue<number>
}){
    const mid=(n-1)*.5
    // Coordinates match the quadratic track in the 420 × 320 view box.
    const offset=(center:number)=>(i-mid)*Math.min(18,72/n)-(center-mid)*Math.min(8,28/n)
    const X=(s:number)=>(100*(8+248*(s*3.2/356)**2)/420)+"%"
    const Y=(s:number)=>(50+s)+"%"
    const phase=useTransform(position,offset)
    const top=useTransform(phase,Y)
    const left=useTransform(phase,X)
    const rotation=useTransform(phase,s=>s*.13)
    const scale=useTransform(position,v=>.78+.22*Math.max(0,1-Math.abs(v-i)))
    const opacity=useTransform(position,v=>.64+.36*Math.max(0,1-Math.abs(v-i)))
    const fixed=offset(ix)
    const chosen=ix===i
    return <motion.button type="button" aria-pressed={chosen} onClick={()=>go(i)}
        style={{...reset,position:"absolute",left:still?X(fixed):left,top:still?Y(fixed):top,right:"0.5%",x:"-0.15em",y:"-50%",
            display:"flex",alignItems:"center",gap:".44em",paddingBlock:".14em",textAlign:"left",
            lineHeight:1.05,fontWeight:550,transformOrigin:"0.15em 50%",
            rotate:still?fixed*.13:rotation,scale:still?(chosen?1:.78):scale,opacity:still?(chosen?1:.64):opacity,
            transition:still?"none":"color .28s ease",color:chosen?green:ink}}>
        <span aria-hidden style={{flex:"0 0 .3em",height:".3em",borderRadius:"50%",background:"currentColor"}}/>
        <span>{item.heading}</span>
    </motion.button>
}
function Viewer({style,items=[],travel=52}:Props){
    const canvas=RenderTarget.current()===RenderTarget.canvas
    const reduced=useReducedMotion()
    const still=canvas||!!reduced
    const [live,setLive]=React.useState<Project[]>([])
    const [grid,showGrid]=React.useState(false)
    const [current,select]=React.useState(0)
    const [layout,setLayout]=React.useState({pin:0,top:0})
    const area=React.useRef<HTMLDivElement>(null)
    const stage=React.useRef<HTMLDivElement>(null)
    const panel=React.useRef<HTMLDialogElement>(null)
    const cursor=useMotionValue(0)
    const position=useSpring(cursor,{stiffness:156,damping:26})
    const manual=React.useRef<number|null>(null)
    const bar=React.useRef<HTMLDivElement>(null)
    const [zoom,setZoom]=React.useState<Project|null>(null)
    React.useEffect(()=>{
        if(canvas)return
        const read=()=>{
            const map=new Map<string,Project>()
            records.forEach(p=>{if(valid(p))map.set(p.heading,p)})
            const next=Array.from(map.values()).sort((a,b)=>(parseInt(a.category)||0)-(parseInt(b.category)||0))
            setLive(next)
        }
        events.add(read); read()
        return ()=>{events.delete(read)}
    },[canvas])
    const data=live.length?live:(items||[]).filter(valid)
    const n=data.length
    const ix=Math.max(0,Math.min(current,n-1))
    const p=data[ix]
    const active=!grid&&n>0
    React.useEffect(()=>{
        const box=area.current, card=stage.current
        if(!box||!card||!active||still){setLayout(l=>l.pin?{top:0,pin:0}:l);return}
        let raf=0
        function measure(){
            if(!card)return
            const h=card.offsetHeight
            const top=Math.max(12,Math.floor((window.innerHeight-h)/2))
            const pin=h+20<=window.innerHeight?Math.floor(window.innerHeight*travel/100)*(n-1):0
            setLayout(l=>l.top===top&&l.pin===pin?l:{top,pin})
        }
        const queue=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(measure)}
        const ro=typeof ResizeObserver==="undefined"?null:new ResizeObserver(queue)
        ro?.observe(card); window.addEventListener("resize",queue); measure()
        return ()=>{ro?.disconnect();cancelAnimationFrame(raf);window.removeEventListener("resize",queue)}
    },[active,still,travel,n])
    React.useEffect(()=>{
        const box=area.current
        if(!box||!active||still||zoom)return
        let frame=0,previous=-1
        const tick=()=>{
            frame=0
            const distance=layout.top-box.getBoundingClientRect().top
            const t=layout.pin?clamp(distance/layout.pin):clamp((window.innerHeight*.55-box.getBoundingClientRect().top)/(box.offsetHeight*.78||1))
            const next=Math.round(t*(n-1))
            if(manual.current!==null&&Math.abs(window.scrollY-manual.current)<50)return
            manual.current=null
            cursor.set(t*(n-1))
            if(next!==previous){previous=next;select(next)}
            if(bar.current)bar.current.style.transform="scaleX("+((1+t*(n-1))/n)+")"
        }
        const queue=()=>{if(!frame)frame=requestAnimationFrame(tick)}
        tick()
        window.addEventListener("scroll",queue,{passive:true})
        window.addEventListener("resize",queue)
        return ()=>{cancelAnimationFrame(frame);window.removeEventListener("scroll",queue);window.removeEventListener("resize",queue)}
    },[layout,active,n,still,cursor,current,zoom])
    function go(i:number){
        const to=(i+n)%n
        if(layout.pin&&area.current&&!still&&n>1){
            manual.current=null
            const y=window.scrollY+area.current.getBoundingClientRect().top-layout.top+layout.pin*to/(n-1)
            window.scrollTo({top:y,behavior:"smooth"})
        }else {manual.current=window.scrollY;cursor.set(to);select(to)}
    }
    function changeView(value:boolean){
        const top=stage.current?.getBoundingClientRect().top
        const distance=area.current?.getBoundingClientRect().top
        if(top!=null&&distance!=null&&top>distance+1)window.scrollBy({top:distance-top,behavior:"instant" as ScrollBehavior})
        manual.current=null;cursor.set(0);showGrid(value);select(0)
    }
    const mode=active?"arc":"grid"
    const button=(on:boolean):React.CSSProperties=>({...reset,padding:"8px 17px",fontSize:13,fontWeight:550,borderRadius:50,color:on?"var(--dk-paper,#0e100f)":ink,background:on?ink:"transparent"})
    const arrow:React.CSSProperties={...reset,width:40,height:40,display:"grid",placeItems:"center",border:"1px solid currentColor",borderRadius:"100%",fontSize:22}
    const axis=layout.pin>0&&!still&&active
    return <div style={{...style,width:"100%",overflow:"visible",fontFamily:"Inter,Arial,sans-serif",color:ink}} data-dk-view={n?mode:undefined} data-dk-live={canvas?undefined:"true"} ref={area}>
        <style>{`
        [data-framer-name="Work content"]:has([data-dk-view="arc"][data-dk-live]) [data-framer-name="Projects gallery"]{display:none!important}
        [data-dk-view] button:focus-visible{outline:2px solid var(--dk-accent,#0ae448)}
        [data-dk-view] button:hover{filter:brightness(1.15)}
        [data-dk-view] dialog::backdrop{background:#030705dd}
        [data-dk-view] .dk-theatre{display:grid;grid-template-columns:51fr 46fr;gap:3%;align-items:center}
        [data-dk-view] .dk-wheel{height:clamp(266px,33cqw,440px)}
        [data-dk-view] .dk-wheel button{font-size:3.32cqw!important;letter-spacing:-.048em}
        [data-dk-view] .dk-copy{font-size:clamp(15px,1.55cqw,21px);min-height:5.7em}
        @container arc (max-width:680px){
          [data-dk-view] .dk-theatre{grid-template-columns:1fr;gap:12px}
          [data-dk-view] .dk-wheel{height:180px}
          [data-dk-view] .dk-wheel button{font-size:clamp(18px,6.7cqw,30px)!important}
          [data-dk-view] .dk-copy{min-height:8.4em;font-size:15px}
        }
        @media print{[data-dk-view]{display:none!important}[data-framer-name="Work content"]:has([data-dk-view="arc"][data-dk-live]) [data-framer-name="Projects gallery"]{display:grid!important}}
        `}</style>
        {n>0&&<div ref={stage} style={{position:axis?"sticky":"relative",top:axis?layout.top:0,containerType:"inline-size",containerName:"arc",width:"100%" } as React.CSSProperties}
         onKeyDown={e=>{
            if(zoom||!active||e.altKey||e.ctrlKey||e.metaKey)return
            if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();go(ix+(e.key==="ArrowRight"?1:-1))}
         }}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:active?18:0}}>
            <div role="group" aria-label="Project layout" style={{border:"1px solid currentColor",borderRadius:28,padding:3,display:"flex"}}>
                <button type="button" aria-pressed={active} style={button(active)} onClick={()=>{if(grid)changeView(false)}}>Arc</button>
                <button type="button" aria-pressed={grid} style={button(grid)} onClick={()=>{if(!grid)changeView(true)}}>Grid</button>
            </div>
            {active&&<div style={{display:"flex",gap:9,alignItems:"center"}}>
                <span style={{fontSize:14,fontVariantNumeric:"tabular-nums",marginRight:6}}><b style={{color:green}}>{count(ix+1)}</b> / {count(n)}</span>
                <button aria-label="Previous project" style={arrow} onClick={()=>go(ix-1)}>←</button>
                <button aria-label="Next project" style={arrow} onClick={()=>go(ix+1)}>→</button>
            </div>}
          </div>
          {active&&p&&<>
            <div className="dk-theatre">
              <button type="button" aria-label={"Enlarge "+p.heading} onClick={()=>{setZoom(p);panel.current?.showModal()}}
                style={{...reset,position:"relative",display:"block",overflow:"hidden",borderRadius:18,width:"100%",aspectRatio:"1080/624",cursor:"zoom-in"}}>
                <AnimatePresence initial={false}>
                <motion.img key={p.art?.src} src={p.art?.src} srcSet={p.art?.srcSet} alt={p.art?.alt||p.heading} draggable={false}
                   style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}
                   initial={still?false:{opacity:0,scale:1.12,clipPath:"inset(100% 0 0 0 round 18px)"}}
                   animate={{opacity:1,scale:1,clipPath:"inset(0% 0 0 0 round 18px)"}} exit={{opacity:0}}
                   transition={{duration:still?0:.48,ease}}/>
                </AnimatePresence>
                <span aria-hidden style={{position:"absolute",bottom:12,right:12,width:36,height:36,borderRadius:20,background:"#0e100f",color:"#fffce1",display:"grid",placeItems:"center",fontSize:22}}>↗</span>
              </button>
              <div role="group" aria-label="Choose a project" className="dk-wheel" style={{position:"relative",overflow:"hidden"}}>
                <svg viewBox="0 0 420 320" preserveAspectRatio="none" width="100%" height="100%" style={{position:"absolute",inset:0}} aria-hidden>
                    <path d="M 70,-18 Q -54,160 70,338" stroke="currentColor" strokeOpacity=".35" fill="none"/>
                </svg>
                {data.map((item,i)=><ArcLabel key={item.heading+i} index={i} n={n} item={item} ix={ix} go={go} still={still} position={position}/>)}
              </div>
            </div>
            <div style={{margin:"12px 0 16px",height:2,background:"rgba(135,142,130,.28)"}}>
                <div ref={bar} style={{height:"100%",background:green,transformOrigin:"left",transform:"scaleX("+((ix+1)/n)+")"}}/>
            </div>
            <div aria-live="polite" aria-atomic="true" className="dk-copy">
              <motion.div key={p.heading} initial={still?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:still?0:.4,ease}}>
                <div style={{fontSize:11,letterSpacing:".03em",fontWeight:600,lineHeight:1.35,marginBottom:9,color:green}}>{p.category}</div>
                <div style={{lineHeight:1.38,letterSpacing:"-.024em",maxWidth:845}}>{p.summary}</div>
              </motion.div>
            </div>
            <dialog ref={panel} aria-label={zoom?.heading||"Project illustration"} onClose={()=>setZoom(null)} onClick={()=>panel.current?.close()}
                style={{padding:0,maxWidth:"94vw",maxHeight:"90dvh",border:0,background:"transparent",borderRadius:16,margin:"auto",cursor:"zoom-out"}}>
                {zoom&&<img alt={zoom.art?.alt||zoom.heading} src={zoom.art?.src} style={{display:"block",maxWidth:"94vw",maxHeight:"88dvh",width:"1150px",objectFit:"contain"}}/>}
                <button aria-label="Close illustration" autoFocus style={{...arrow,position:"absolute",background:"#0e100f",color:"#fffce1",top:10,right:10}}>×</button>
            </dialog>
          </>}
        </div>}
        {axis&&<div aria-hidden style={{height:layout.pin,pointerEvents:"none"}}/>}
    </div>
}
/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 */
export default function ProjectArc(props:Props){
    return props.entry?<RecordSource {...props}/>:<Viewer {...props}/>
}
const fields={
    heading:{type:ControlType.String,title:"Title"},
    category:{type:ControlType.String,title:"Category"},
    art:{type:ControlType.ResponsiveImage,title:"Image"},
    summary:{type:ControlType.String,title:"Summary",displayTextArea:true}
} as const
addPropertyControls(ProjectArc,{
    entry:{type:ControlType.Boolean,title:"CMS source",defaultValue:false},
    items:{type:ControlType.Array,title:"Preview",control:{type:ControlType.Object,controls:fields},hidden:p=>!!p.entry},
    travel:{type:ControlType.Number,title:"Scroll step",min:30,max:95,step:1,defaultValue:52,unit:"vh",hidden:p=>!!p.entry},
    heading:{...fields.heading,hidden:p=>!p.entry},
    category:{...fields.category,hidden:p=>!p.entry},
    art:{...fields.art,hidden:p=>!p.entry},
    summary:{...fields.summary,hidden:p=>!p.entry}
})
