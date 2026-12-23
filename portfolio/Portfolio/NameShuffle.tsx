import * as React from "react"
import { createPortal, flushSync } from "react-dom"
import { type MotionValue, motion, useReducedMotion, useMotionValue, useSpring, useScroll, useTransform } from "framer-motion"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

interface Props {
    color: string
    delay: number
    style?: React.CSSProperties
}


// Adapted for Framer from React Bits Pro's free Portfolio template
// github.com/DavidHDev/rbp-portfolio — ui/motion-primitives, layout/nav, projects
const easeOut: [number,number,number,number] = [.22,1,.36,1]
interface IntroProps { children: React.ReactNode; still: boolean; delay?: number }
function ScaleUnblur({children,still,delay=0}:IntroProps) {
    return <motion.div
        style={{width:"100%",transformOrigin:"50% 50%"}}
        initial={still ? false : {opacity:0,scale:.82,filter:"blur(12px)"}}
        animate={{opacity:1,scale:1,filter:"blur(0px)"}}
        transition={still ? {duration:0} : {duration:.94,delay,ease:easeOut}}
    >{children}</motion.div>
}
function FadeIn({children,still,delay=0}:IntroProps) {
    return <motion.div initial={still ? false : {opacity:0,y:12}}
        animate={{opacity:1,y:0}}
        transition={still ? {duration:0} : {duration:.72,delay,ease:easeOut}}
    >{children}</motion.div>
}

// Follow the original ellipse in its local coordinates. Every dot shares the
// same spring, so fast scrolls and direction changes leave the trail intact.
function OrbitDot({phase,turn,radius,alpha,still}:{
    phase:number; turn:MotionValue<number>; radius:number; alpha:number; still:boolean
}) {
    const px=(angle:number)=>540+492*Math.cos(phase+angle)
    const py=(angle:number)=>190+124*Math.sin(phase+angle)
    const cx=useTransform(turn,px)
    const cy=useTransform(turn,py)
    return <motion.circle cx={still?px(0):cx} cy={still?py(0):cy} r={radius} opacity={alpha}/>
}

function ReadingProgress({progress,still}:{progress:MotionValue<number>;still:boolean}) {
    const [host,setHost]=React.useState<HTMLElement|null>(null)
    React.useEffect(()=>{ if(!still) setHost(document.body) },[still])
    const reveal=useTransform(progress,[0,1],["inset(0 100% 0 0)","inset(0 0% 0 0)"])
    if(!host || still) return null
    return createPortal(<motion.div aria-hidden="true" data-dk-progress=""
        style={{position:"fixed",top:0,left:0,right:0,height:3,pointerEvents:"none",
            zIndex:8,clipPath:reveal,background:"linear-gradient(90deg,#0ae448,#a4ff94 45%,#ffa5e1 72%,#a28bff)"}}/>,host)
}

const glyphs:Record<string,[number,string]>={"D":[97,"M2 8 Q14 -1 32 2 L62 4 C82 5 92 17 93 49 C94 78 79 94 56 102 L32 98 Q14 95 3 106 L1 103 Q6 89 21 84 V29 L42 17 V83 L58 86 Q71 87 71 66 V37 Q71 19 54 16 L29 13 Q12 11 3 23 L0 21 Z M51 20 L57 21 V80 L51 79 Z M4 67 Q8 55 21 51 V63 L6 71 Z"],"i":[32,"M3 14L16 1L29 14L16 27Z M1 44L15 32L26 40V85L32 90L19 102L6 94V49Z"],"k":[68,"M2 13 L22 1 L26 3 L24 14 V63 L49 31 L65 39 L61 45 L51 44 L39 59 L59 85 L67 86 L67 90 L53 103 L44 100 L24 71 V88 L29 94 L14 103 L2 95 L5 88 V21 L1 17Z"],"e":[62,"M3 49 L36 31 L60 53 L23 75 V82 L37 90 L56 78 L60 82 L35 103 L3 90Z M23 45V68L40 57L26 43Z"],"s":[61,"M56 29L60 32L47 49L27 43L22 46V56L51 63L57 69V86L29 103L11 97L3 103L0 100L14 83L35 90L39 87V76L9 69L4 64V48L32 31L49 35Z"],"h":[68,"M1 13L22 1L26 3L24 14V47L45 31L60 40V87 Q60 105 38 117L35 114Q42 105 41 91V53L35 49L24 56V88L29 94L14 103L2 95L5 88V22L1 17Z"]}
const letters = Array.from("Dikesh")
const handle = "heisDk"
const hues = ["#4285f4","#ea4335","#fbbc04","#34a853","#4285f4","#ea4335"]
const arcs = [-.34,.15,.32,-.13,.21,-.46]

function Emblem({kind}:{kind:number}) {
    const fill = ["#4285f4", "#ea4335", "#34a853", "#fbbc04"][kind]
    return <svg viewBox="0 0 100 100" width="100%" height="100%" style={{display:"block"}} fill={fill}>
        {kind===0 && <g transform="rotate(-30 50 50)"><ellipse cx="50" cy="50" rx="45" ry="30" stroke={fill} strokeWidth="12" fill="none"/><ellipse cx="50" cy="50" rx="29" ry="14" stroke={fill} strokeWidth="5" fill="none"/></g>}
        {kind===1 && Array.from({length:6},(_,i)=><rect key={i} x="43" y="1" width="14" height="98" transform={"rotate("+i*30+" 50 50)"}/>)}
        {kind===2 && <g transform="rotate(30 50 50)"><path d="M3 49a47 47 0 0 1 94 0H3Z"/><path d="M3 55a47 42 0 0 0 94 0H3Z" fill="none" stroke={fill} strokeWidth="5"/></g>}
        {kind===3 && <g transform="rotate(-36 50 50)">{[0,1,2].map(i=><rect key={i} x={12+28*i} y="15" height="70" width="19" rx="9.5"/>)}</g>}
    </svg>
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */
export default function NameShuffle({color="#f7ff00",delay=4,style}:Props) {
    const canvas = RenderTarget.current() === RenderTarget.canvas
    const reduce = useReducedMotion()
    const still = canvas || !!reduce
    const [changed,setChanged] = React.useState(false)
    const word = React.useRef<HTMLButtonElement>(null)
    const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const x=useMotionValue(0), y=useMotionValue(0)
    const sx=useSpring(x,{stiffness:105,damping:21})
    const sy=useSpring(y,{stiffness:105,damping:21})
    const {scrollY,scrollYProgress} = useScroll()
    const [inView,setInView]=React.useState(true)
    const scene=React.useRef<HTMLDivElement>(null)
    React.useEffect(()=>{
        if(still || !scene.current || typeof IntersectionObserver==="undefined")return
        const watcher=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting))
        watcher.observe(scene.current)
        return ()=>watcher.disconnect()
    },[still])
    const paused=still||!inView
    const scroll=useSpring(scrollY,{stiffness:125,damping:28})
    const turn=useTransform(scroll,[0,540],[0,Math.PI*1.15])
    const wordScale=useTransform(scroll,[0,440],[1,.9])
    const rise=useTransform(scroll,[0,440],[0,-26])
    const tilt=useTransform(scroll,[0,850],[0,65])
    const top=useTransform(scroll,[0,850],[0,-36])
    const lower=useTransform(scroll,[0,850],[0,44])
    const backX=useTransform(sx,v=>-v*.84)
    const backY=useTransform(sy,v=>-v*.84)
    const move = React.useCallback((next:boolean)=>{
        const el = word.current
        if (!el) return
        const glyphs = Array.from(el.children) as SVGSVGElement[]
        const old = glyphs.map(g => g.getBoundingClientRect().left)
        const size = el.offsetHeight
        glyphs.forEach((g,i)=>{
            g.getAnimations().forEach(a=>a.cancel())
            g.style.order=String(next ? handle.indexOf(letters[i]) : i)
        })
        const unit=el.offsetWidth/Math.max(1,el.getBoundingClientRect().width)
        const offsets=glyphs.map((g,i)=>(old[i]-g.getBoundingClientRect().left)*unit)
        if(!still) glyphs.forEach((g,i)=>{
            const dx=offsets[i],dy=arcs[i]*size*(next ? 1 : -1)
            g.animate([
                {transform:"translate3d("+dx+"px,0,0)",color},
                {transform:"translate3d("+dx*.55+"px,"+dy+"px,0) rotate("+(i%2?9:-9)+"deg) scale(.84)",color:hues[i],offset:.46},
                {transform:"translate3d(0,0,0) rotate(0deg) scale(1)",color}
            ],{duration:900,delay:i*14,easing:"cubic-bezier(.52,0,.16,1)",fill:"backwards"})
        })
        setChanged(next)
    },[still,color])

    React.useEffect(()=>{
        if (paused) return
        timer.current=setTimeout(()=>move(!changed),Math.max(1,delay)*1000)
        return ()=>clearTimeout(timer.current)
    },[delay,move,paused,changed])
    React.useEffect(()=>{
        const el=word.current
        return ()=>{if (el) Array.from(el.children).forEach(c=>c.getAnimations().forEach(a=>a.cancel()))}
    },[])
    const shapes=[
        {left:"1%",top:"24%",size:"11.5cqw",limit:"32cqh"},
        {left:"84%",top:"8%",size:"8.4cqw",limit:"24cqh"},
        {left:"88%",top:"64%",size:"9cqw",limit:"26cqh"},
        {left:"10%",top:"78%",size:"6cqw",limit:"18cqh"}
    ]
    return <div ref={scene} onPointerMove={e=>{
        if(still || e.pointerType==="touch")return
        const r=e.currentTarget.getBoundingClientRect()
        x.set((e.clientX-r.left-r.width/2)*.035)
        y.set((e.clientY-r.top-r.height/2)*.07)
    }} onPointerLeave={()=>{x.set(0);y.set(0)}} style={{width:"100%",height:"100%",...style,position:"relative",display:"grid",placeItems:"center",containerType:"size",isolation:"isolate"} as React.CSSProperties}>
        <ReadingProgress still={still} progress={scrollYProgress}/>
        <motion.div aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none",x:still?0:backX,y:still?0:backY}}>
            <svg width="100%" height="100%" viewBox="0 0 1080 380" preserveAspectRatio="none" fill="none">
                <g transform="rotate(-10 540 190)" stroke="#f1efe6" strokeOpacity=".22">
                    <ellipse cx="540" cy="190" rx="492" ry="124" vectorEffect="non-scaling-stroke" />
                    <ellipse cx="540" cy="190" rx="518" ry="147" strokeDasharray="2 8" vectorEffect="non-scaling-stroke"/>
                </g>
                <g stroke="#f1efe6" strokeWidth="2"><path d="M245 62h18m-9-9v18M805 316h18m-9-9v18"/></g>
                <g transform="rotate(-10 540 190)">
                    {["#4285f4","#34a853"].map((ink,k)=>
                        <g fill={ink} key={ink}>
                            {[5.5,3.2,2.15,1.4].map((r,j)=>
                                <OrbitDot key={j} radius={r} alpha={[1,.68,.42,.22][j]}
                                    turn={turn} phase={5.09-k*Math.PI-j*.033} still={still}/>)}
                        </g>)}
                </g>
            </svg>
        </motion.div>
        <motion.div aria-hidden="true" style={{position:"absolute",inset:0,x:still?0:sx,y:still?0:sy,pointerEvents:"none"}}>
            {shapes.map((s,i)=><motion.div key={i} style={{position:"absolute",left:s.left,top:s.top,width:"min("+s.size+", "+s.limit+")",aspectRatio:"1",y:still?0:i%2?top:lower,rotate:still?0:tilt}}>
                <motion.div style={{width:"100%",height:"100%"}} initial={false} animate={paused?{y:0,rotate:0}:{y:[0,i%2?8:-9,0],rotate:[0,i===1?60:i%2?-12:15,0]}} transition={{duration:4.5+i*.83,ease:"easeInOut",repeat:paused?0:Infinity}}>
                    <Emblem kind={i}/>
                </motion.div>
            </motion.div>)}
        </motion.div>
        <div style={{position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",font:"12px monospace",whiteSpace:"nowrap",color:"var(--dk-ink,#d1d0c7)"}}>
            <FadeIn still={still}>heisdk25@bhilai ~/portfolio $ <b data-dk-command={still?undefined:""} style={{color:"var(--dk-ink,#f7ff00)"}}>whoami</b></FadeIn>
        </div>
        <motion.h1 aria-label="Dikesh Patel, also known as heisDk" style={{scale:still?1:wordScale,y:still?0:rise,margin:0,width:"min(clamp(67cqw, calc(93cqw - 104px), 71cqw), 243cqh)",display:"flex",alignItems:"center",justifyContent:"center",position:"relative",lineHeight:1}}>
            <ScaleUnblur still={still} delay={.11}>
            <button ref={word} aria-label={changed?"Show Dikesh":"Shuffle to heisDk"} onClick={()=>{clearTimeout(timer.current);move(!changed)}} style={{position:"relative",display:"flex",width:"100%",alignItems:"center",justifyContent:"space-between",border:"none",background:"transparent",color,padding:0,cursor:"pointer",lineHeight:1.05,whiteSpace:"nowrap",outlineOffset:"6px",userSelect:"none",WebkitTapHighlightColor:"transparent"}}>
                {letters.map((letter,i)=><svg viewBox={"0 0 "+glyphs[letter][0]+" 118"} aria-hidden="true" key={letter} style={{display:"block",width:(glyphs[letter][0]/413*100)+"%",overflow:"visible",order:changed?handle.indexOf(letter):i,transition:still?"none":"color .22s ease, translate .36s cubic-bezier(.2,.9,.2,1)"}} onPointerEnter={e=>{if(!still&&e.pointerType==="mouse"){e.currentTarget.style.color=hues[i];e.currentTarget.style.translate="0 -5%"}}} onPointerLeave={e=>{e.currentTarget.style.color="";e.currentTarget.style.translate=""}}><path fill="currentColor" fillRule="evenodd" d={glyphs[letter][1]}/></svg>)}
            </button>
            </ScaleUnblur>
        </motion.h1>
    </div>
}
addPropertyControls(NameShuffle,{
    color:{type:ControlType.Color,title:"Color",defaultValue:"#f7ff00"},
    delay:{type:ControlType.Number,title:"Interval",defaultValue:4,min:1,max:10,step:.1,unit:"s"}
})

interface SongProps {
    song?:string
    artist?:string
    spotifyID?:string
    videoID?:string
}
interface BarProps extends SongProps {style?: React.CSSProperties; pdf?:string}
const featuredTrack = {
    song:"Business Bata", artist:"yuri",
    spotifyID:"0i5useFzWOBH313nf90m2b", videoID:"Mflde7JQuH4"
}

function PortfolioMusic({light,still,song,artist,spotifyID,videoID}:Required<SongProps>&{light:boolean;still:boolean}) {
    const [open,setOpen]=React.useState(false)
    const [video,setVideo]=React.useState(false)
    const button=React.useRef<HTMLButtonElement>(null)
    const dock=React.useRef<HTMLDivElement>(null)
    const playerId=React.useId()
    const label=song+" by "+artist
    const service=video?"YouTube":"Spotify"
    const spotify=encodeURIComponent(spotifyID.trim()), youtube=encodeURIComponent(videoID.trim())
    const src=video
        ? "https://www.youtube-nocookie.com/embed/"+youtube+"?playsinline=1&rel=0"
        : "https://open.spotify.com/embed/track/"+spotify+"?utm_source=generator&theme=0"
    const href=video ? "https://www.youtube.com/watch?v="+youtube : "https://open.spotify.com/track/"+spotify
    const close=React.useCallback(()=>{
        setOpen(false)
        const node=button.current
        if(node && node.getBoundingClientRect().bottom>0) node.focus({preventScroll:true})
    },[])
    React.useEffect(()=>{
        if(!open) return
        dock.current?.focus({preventScroll:true})
        const dismiss=(e:KeyboardEvent)=>{
            if(e.key==="Escape" && !e.defaultPrevented) close()
        }
        window.addEventListener("keydown",dismiss)
        return ()=>window.removeEventListener("keydown",dismiss)
    },[open,close])
    const ink=light?"#1b203e":"#faf9f2"
    const accent=light?"#1e43c6":"#f7ff00"
    const rule=light?"#c3caed":"#414141"
    const action:React.CSSProperties={display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"0 9px",height:32,borderRadius:20,border:"1px solid "+rule,font:"600 12px Inter,sans-serif",color:ink,cursor:"pointer",outlineOffset:2,background:"transparent"}
    return <>
        <button type="button" ref={button} data-dk-track="" aria-label={(open?"Close":"Open")+" music player for "+label}
            aria-expanded={open} aria-controls={open?playerId:undefined} aria-haspopup="dialog" title={label}
            onClick={()=>open?close():setOpen(true)}
            style={{...action,boxSizing:"border-box",height:34,flex:"1 1 0",minWidth:0,gap:7,padding:"0 5px",color:ink,borderColor:open?accent:rule}}>
            <span aria-hidden="true" style={{display:"flex",alignItems:"center",gap:2,height:18}}>
                {[6,13,18,10,15,6].map((h,i)=><span key={i} style={{display:"block",height:h,width:2,borderRadius:2,background:"currentColor",animationDelay:(-i*.19)+"s"}}/>)}
            </span>
            <span data-dk-song="" style={{overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{song}</span>
            <span data-dk-listen="">Music</span>
        </button>
        {open && typeof document!=="undefined" && createPortal(
            <div id={playerId} ref={dock} tabIndex={-1} role="dialog" aria-label={label+" music player"} data-dk-player=""
                style={{position:"fixed",bottom:"max(12px, env(safe-area-inset-bottom))",right:"max(10px, env(safe-area-inset-right))",
                    zIndex:10,boxSizing:"border-box",width:"min(380px, calc(100vw - 20px))",maxHeight:"calc(100dvh - 24px)",overflow:"auto",
                    border:"1px solid "+rule,background:light?"#fff9ec":"#141414",color:ink,padding:"9px",borderRadius:21,
                    boxShadow:"0 14px 42px rgba(0,0,0,.24)",font:"500 13px Inter,sans-serif",outlineOffset:2,
                    animation:still?"none":"dkPlayerIn .22s cubic-bezier(.22,1,.36,1) both"}}>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,padding:"0 0 9px 6px"}}>
                    <span style={{overflow:"hidden",whiteSpace:"nowrap",textOverflow:"ellipsis",fontWeight:600}}>
                        {song}<span style={{color:accent,marginLeft:8,font:"500 12px 'IBM Plex Mono',monospace"}}>{artist}</span>
                    </span>
                    <button type="button" style={action} onClick={close} aria-label="Close player and stop music">Close</button>
                </div>
                <iframe key={service} title={label+" on "+service} src={src}
                    width="100%" height={video?203:152} allowFullScreen
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                    style={{display:"block",width:"100%",border:0,borderRadius:12,background:"#232323"}}/>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:6,flexWrap:"wrap",padding:"9px 0 0 6px"}}>
                    <a style={{color:accent,font:"600 12px Inter,sans-serif",textUnderlineOffset:3,textDecoration:"underline",outlineOffset:3,display:"inline-flex",alignItems:"center",minHeight:32}} href={href} target="_blank" rel="noopener noreferrer">Open on {service}</a>
                    <button type="button" style={action} onClick={()=>setVideo(v=>!v)}>{video?"Use Spotify":"Use YouTube"}</button>
                </div>
            </div>,document.body)}
    </>
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */
export function PortfolioTools({style,song=featuredTrack.song,artist=featuredTrack.artist,spotifyID=featuredTrack.spotifyID,videoID=featuredTrack.videoID,pdf="https://framerusercontent.com/assets/1roeipuD0Ig1dU5ehLFi3HtyAMI.pdf"}:BarProps){
 const [light,setLight]=React.useState(false)
 const [hover,H]=React.useState(false),[focus,F]=React.useState(false)
 const canvas=RenderTarget.current()===RenderTarget.canvas
 const reduce=useReducedMotion()
 const still=canvas||!!reduce
 const queuedLight=React.useRef(false)
 const revealId=React.useRef(0)
 const switchTheme=(event:React.MouseEvent<HTMLButtonElement>)=>{
    const next=!queuedLight.current
    queuedLight.current=next
    const current=++revealId.current
    const apply=()=>{
        if(current!==revealId.current) return
        setLight(next)
        try{localStorage.setItem("dk.theme",next?"light":"dark")}catch{}
    }
    const doc=document as Document & {startViewTransition?:(update:()=>void)=>{finished:Promise<void>}}
    if(still || !doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        apply()
        return
    }
    const box=event.currentTarget.getBoundingClientRect()
    const x=box.left+box.width*.5, y=box.top+box.height*.5
    const radius=Math.ceil(Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y)))
    const html=doc.documentElement
    html.style.setProperty("--dk-at",x+"px "+y+"px")
    html.style.setProperty("--dk-r",radius+"px")
    html.dataset.dkReveal=String(current)
    const done=()=>{
        if(html.dataset.dkReveal!==String(current))return
        delete html.dataset.dkReveal
        html.style.removeProperty("--dk-at")
        html.style.removeProperty("--dk-r")
    }
    try{
        const transition=doc.startViewTransition(()=>{flushSync(apply)})
        transition.finished.then(done,done)
    }catch{done();apply()}
 }
 React.useEffect(()=>{
    if(canvas)return
    try{
        const saved=localStorage.getItem("dk.theme")==="light"
        queuedLight.current=saved
        setLight(saved)
    }catch{}
 },[canvas])
 const tip="Download Dikesh’s CV · PDF, 2 pages"
 const base:React.CSSProperties={font:"600 12px Inter,sans-serif",display:"grid",placeItems:"center",height:34,borderRadius:18,cursor:"pointer",outlineOffset:3}
 return <div data-dk-motion={still?"off":"on"} data-dk-mode={light?"light":"dark"} style={{...style,display:"flex",alignItems:"center",justifyContent:"flex-end",gap:6,position:"relative"}}>
 <style>{`
[data-dk-mode]{container:dkTools / inline-size}
[data-dk-track] [data-dk-listen]{display:none}
[data-dk-track] > span:first-child{color:#f7ff00}
[data-dk-mode="light"] [data-dk-track] > span:first-child{color:#214bda}
[data-dk-mode="light"] [data-dk-track]:is(:hover,:focus-visible) > span:first-child{color:#fff}
[data-dk-track]:hover,[data-dk-player] button:hover{border-color:currentColor!important}
[data-dk-player] :is(button,a):focus-visible,[data-dk-track]:focus-visible{outline:2px solid currentColor}
[data-dk-player] button:active,[data-dk-track]:active{opacity:.76}
@container dkTools (max-width:224px){[data-dk-track] [data-dk-song]{display:none}[data-dk-track] [data-dk-listen]{display:inline}}
@container dkTools (max-width:185px){[data-dk-track] [data-dk-listen]{display:none}}
@media (max-height:340px){
    [data-dk-player]{padding-block:6px!important}
    [data-dk-player] > div:first-child{padding-bottom:5px!important}
    [data-dk-player] > div:last-child{padding-top:5px!important}
}
@media (max-width:350px){html:has([data-dk-track]) [data-framer-name="Identity and controls"]{gap:4px!important}}
@media (prefers-reduced-motion:no-preference){
    [data-dk-motion="on"] [data-dk-track]:is(:hover,:focus-visible,[aria-expanded="true"]) > span:first-child > span{
        animation-name:dkSoundBar;animation-duration:.55s;animation-iteration-count:infinite;animation-direction:alternate
    }
}
@keyframes dkSoundBar{from{transform:scaleY(.32)}to{transform:scaleY(1)}}
@keyframes dkPlayerIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
/* The introduction keeps its original caption sizing and palette. */
html:has([data-dk-mode]) [data-framer-name="Introduction"] :is([data-framer-name="Section links"],[data-framer-name="Opening notes"],[data-framer-name="Opening footer"]) .framer-text{
    --framer-font-size:11px!important;font-size:11px!important;line-height:1.2em!important
}
html:has([data-dk-mode]) [data-framer-name="Introduction text"] p.framer-text{line-height:1.2em!important}
html:has([data-dk-mode="dark"]) [data-framer-name="Introduction"] :is([data-framer-name="Section links"],[data-framer-name="Opening footer"]) a.framer-text{
    color:#f1efe6!important;--framer-link-text-color:#f1efe6
}
html:has([data-dk-mode="dark"]) [data-framer-name="Introduction"] :is([data-framer-name="Section links"],[data-framer-name="Opening footer"]) a.framer-text:is(:hover,:focus-visible){
    color:#f7ff00!important;--framer-link-text-color:#f7ff00
}
html:has([data-dk-mode]) [data-framer-name="Techfest story"]{background:linear-gradient(117deg,#b8a1ff,#fbb4e5 68%,#ffae74)!important}
html:has([data-dk-mode]) [data-framer-name="Techfest story"]::before{
 content:"";position:absolute;right:4%;top:8%;height:84%;aspect-ratio:1;border-radius:50%;
 background:repeating-radial-gradient(ellipse at 40% 43%,transparent 0 7%,#181020 7.3% 8.8%,transparent 9.1% 10%);
 mask-image:radial-gradient(black 66%,transparent 67%);pointer-events:none
}
@media(max-width:1140px){html:has([data-dk-mode]) [data-framer-name="Techfest story"]::before{opacity:.075}}
html:has([data-dk-mode]) [data-framer-name="Design card"] [data-framer-name="Gallery image"]{
 background:linear-gradient(120deg,#b791ff,#ffa6db 65%,#ff8c48)!important;isolation:isolate
}
html:has([data-dk-mode]) [data-framer-name="Design card"]:nth-child(even) [data-framer-name="Gallery image"]{
 background:linear-gradient(137deg,#72ffc7,#28e95f 60%,#c5ff79)!important
}
html:has([data-dk-mode]) [data-framer-name="Design card"] [data-framer-name="Gallery image"]::before{
 content:"";position:absolute;inset:-115%;width:auto;height:auto;background:repeating-conic-gradient(from 10deg,#151316 0 6deg,transparent 6.4deg 14deg);pointer-events:none;z-index:1
}
html:has([data-dk-mode]) [data-framer-name="Design card"]:nth-child(even) [data-framer-name="Gallery image"]::before{
 background:repeating-radial-gradient(ellipse at 52% 46%,transparent 0 2.9%,#0e100f 3.1% 4.7%,transparent 4.9% 5.1%)
}
@media (prefers-reduced-motion:no-preference){
  @supports (animation-timeline:view()) and (animation-range:entry 0% entry 50%){
    html:has([data-dk-motion="on"]) [data-framer-name="Techfest story"]{
       animation:dkStage 1ms linear both;animation-timeline:view();animation-range:entry 0% cover 45%
    }
    html:has([data-dk-motion="on"]) [data-framer-name="Techfest story"]::before,
    html:has([data-dk-motion="on"]) [data-framer-name="Design card"] [data-framer-name="Gallery image"]::before{
       animation:dkWhirl 1ms linear both;animation-timeline:view();animation-range:cover 0% cover 100%
    }
    html:has([data-dk-motion="on"]) [data-framer-name="Photography card"] [data-framer-name="Gallery image"] img{
       animation:dkPhoto 1ms linear both;animation-timeline:view();animation-range:cover 0% cover 100%
    }
    html:has([data-dk-motion="on"]) [data-framer-name="Photography card"]:nth-child(even) [data-framer-name="Gallery image"] img,
    html:has([data-dk-motion="on"]) [data-framer-name="Design card"]:nth-child(even) [data-framer-name="Gallery image"]::before{animation-direction:reverse}
    html:has([data-dk-motion="on"]) :is([data-framer-name="CSVTU, Bhilai"],[data-framer-name="Kendriya Vidyalaya"]){
       animation:dkRule 1ms linear both;animation-timeline:view();animation-range:entry 0% cover 32%
    }
    html:has([data-dk-motion="on"]) [data-framer-name="Footer content"]{
       animation:dkFinale 1ms linear both;animation-timeline:view();animation-range:entry 0% entry 88%
    }
    html:has([data-dk-motion="on"]) :is([data-framer-name="Work content"],[data-framer-name="Responsibilities content"],[data-framer-name="Play content"],[data-framer-name="Design content"],[data-framer-name="About content"]) > [data-framer-component-type="RichTextContainer"]:has(h2){
       animation:dkHeadline 1ms linear both;animation-timeline:view();animation-range:cover 0% cover 100%
    }
    @keyframes dkHeadline {0%{translate:0 18%;scale:.96;transform-origin:0 50%}34%,68%{translate:0 0%;scale:1;transform-origin:0 50%}100%{translate:1.8% -18%;scale:1;transform-origin:0 50%}}
    @keyframes dkStage {from{clip-path:inset(14% 39% round 90px)}to{clip-path:inset(0% 0% round 22px)}}
    @keyframes dkWhirl {from{transform:rotate(-130deg) scale(.88)}to{transform:rotate(170deg) scale(1.22)}}
    @keyframes dkPhoto {from{transform:translateY(-7%) scale(1.19)}to{transform:translateY(7%) scale(1.19)}}
    @keyframes dkRule {from{clip-path:inset(0 85% 0 0)}to{clip-path:inset(0 0 0 0)}}
    @keyframes dkFinale {from{translate:0 15%;scale:.93}to{translate:0 0;scale:1}}
  }
}
/* Daylight palette. Only the light switch enables these colors. */
html:has([data-dk-mode="light"]){
    --dk-ink:#1b203e;--dk-body:#303454;--dk-paper:#fff9ec;
    --dk-title:#1e43c6;--dk-accent:#283fb5;--dk-line:#dbcda7;
    --dk-blue:#2151dc;--dk-rose:#d01864;--dk-orange:#d64b12;
    --dk-purple:#7137c9;--dk-teal:#007f6a;--dk-red:#d02926
}
html:has([data-dk-mode="light"]) :is(body,#main,[data-framer-name="Desktop"],[data-framer-name="Tablet"],[data-framer-name="Phone"],[data-framer-name="Introduction"]){
    background-color:var(--dk-paper)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Work"]:has([data-framer-name="Work content"]){
    --dk-wash:#e2efff;--dk-title:#193fb8;--dk-accent:#284ad5;--dk-line:#98b9f0;--border-color:var(--dk-line)!important;
    background-color:var(--dk-wash)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Responsibilities"]:has([data-framer-name="Responsibilities content"]){
    --dk-wash:#ffe2ec;--dk-title:#971858;--dk-accent:#a01252;--dk-line:#efacc4;--border-color:var(--dk-line)!important;
    background-color:var(--dk-wash)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Play"]:has([data-framer-name="Play content"]){
    --dk-wash:#ffe9d1;--dk-title:#ad3410;--dk-accent:#9c310d;--dk-line:#ecaf83;--border-color:var(--dk-line)!important;
    background-color:var(--dk-wash)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Design"]:has([data-framer-name="Design content"]){
    --dk-wash:#eee5ff;--dk-title:#5924b6;--dk-accent:#5c27b5;--dk-line:#c3a7f5;--border-color:var(--dk-line)!important;
    background-color:var(--dk-wash)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="About"]:has([data-framer-name="About content"]){
    --dk-wash:#d7f6e7;--dk-title:#00634f;--dk-accent:#00644f;--dk-line:#8fd3bb;--border-color:var(--dk-line)!important;
    background-color:var(--dk-wash)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Footer"]:has([data-framer-name="Footer content"]){
    --dk-wash:#ffe564;--dk-title:#183fc7;--dk-accent:#182977;--dk-line:#f7ba41;--border-color:var(--dk-line)!important;
    background-color:var(--dk-wash)!important
}
html:has([data-dk-mode="light"]) :is(.framer-text,[data-framer-component-type="RichTextContainer"] *){
    color:var(--dk-copy,var(--dk-body))!important;--framer-text-color:var(--dk-copy,var(--dk-body))!important
}
html:has([data-dk-mode="light"]) :is(h2,h3){--dk-copy:var(--dk-title)}
html:has([data-dk-mode="light"]) :is([data-framer-name="Work content"],[data-framer-name="Responsibilities content"],[data-framer-name="Play content"],[data-framer-name="Design content"],[data-framer-name="About content"]) > [data-framer-component-type="RichTextContainer"]:first-child,
html:has([data-dk-mode="light"]) :is([data-framer-name="Projects card"],[data-framer-name="Photography card"],[data-framer-name="Design card"]) > [data-framer-component-type="RichTextContainer"]:first-of-type,
html:has([data-dk-mode="light"]) :is([data-framer-name="role dates 0"],[data-framer-name="role dates 1"],[data-framer-name="CURRENTLY / 3RD YEAR"],[data-framer-name="THE FOUNDATION"]){
    --dk-copy:var(--dk-accent)
}
html:has([data-dk-mode="light"]) :is([data-framer-name="Photography card"],[data-framer-name="Design card"],[data-framer-name="Projects card"]) [data-framer-name="Gallery image"] + [data-framer-component-type="RichTextContainer"]{
    --dk-copy:var(--dk-accent)
}
html:has([data-dk-mode="light"]) :is([data-framer-name="Opening footer"],[data-framer-name="CSVTU, Bhilai"],[data-framer-name="Kendriya Vidyalaya"]){--border-color:var(--dk-line)!important}
html:has([data-dk-mode="light"]) [data-framer-name="Introduction"] [data-framer-name="dk."]{--dk-copy:var(--dk-blue)}
html:has([data-dk-mode="light"]) [data-framer-name="Social links"] > *{filter:brightness(0) saturate(100%) invert(14%) sepia(22%) saturate(1173%) hue-rotate(195deg) brightness(92%)!important}
html:has([data-dk-mode="light"]) [data-framer-name="Social links"] > :is(:hover,:focus-within){filter:brightness(0) saturate(100%) invert(20%) sepia(80%) saturate(3780%) hue-rotate(222deg)!important}
html:has([data-dk-mode="light"]) [data-framer-name="Section links"]{--dk-copy:var(--dk-ink)}
html:has([data-dk-mode="light"]) [data-framer-name="Opening notes"] > :first-child{--dk-copy:#af174d}
html:has([data-dk-mode="light"]) [data-framer-name="Opening notes"] > :last-child{--dk-copy:#046855}
html:has([data-dk-mode="light"]) [data-framer-name="Opening footer"] > :first-child{--dk-copy:#1c40be}
html:has([data-dk-mode="light"]) [data-framer-name="Introduction text"] > :first-child{--dk-copy:#223caa}
html:has([data-dk-mode="light"]) [data-framer-name="Introduction"] :is([data-framer-name="Section links"],[data-framer-name="Opening footer"]) a:is(:hover,:focus-visible){
    --dk-copy:#ad154d;--framer-link-text-color:#ad154d!important
}
html:has([data-dk-mode="light"]) [data-dk-mode="light"] button{background:#fffdf8!important;color:#1d32a1!important;border-color:#2441bc!important}
html:has([data-dk-mode="light"]) [data-dk-mode="light"] a[download]{background:#ffda32!important;color:#172148!important}
html:has([data-dk-mode="light"]) [data-dk-mode="light"] :is(button,a):is(:hover,:focus-visible){background:#2047cc!important;color:#fff!important}
html:has([data-dk-mode="light"]) [data-framer-name="Introduction"] [stroke="#f1efe6"]{stroke:#343f98}
html:has([data-dk-mode="light"]) [data-framer-name="Introduction"] [stroke-opacity]{stroke-opacity:.36}
html:has([data-dk-mode="light"]) [data-framer-name="Introduction"] b{color:#aa194a!important}
html:has([data-dk-mode="light"]) [data-framer-name="Yellow floating shape"]{background-color:#ffa900!important}
html:has([data-dk-mode="light"]) h1 button svg:nth-child(1){--dk-letter:var(--dk-blue)}
html:has([data-dk-mode="light"]) h1 button svg:nth-child(2){--dk-letter:var(--dk-rose)}
html:has([data-dk-mode="light"]) h1 button svg:nth-child(3){--dk-letter:var(--dk-orange)}
html:has([data-dk-mode="light"]) h1 button svg:nth-child(4){--dk-letter:var(--dk-purple)}
html:has([data-dk-mode="light"]) h1 button svg:nth-child(5){--dk-letter:var(--dk-teal)}
html:has([data-dk-mode="light"]) h1 button svg:nth-child(6){--dk-letter:var(--dk-red)}
html:has([data-dk-mode="light"]) h1 button svg{color:var(--dk-letter,var(--dk-blue))!important}
@media(hover:hover) and (pointer:fine){
    html:has([data-dk-mode="light"]) h1 button svg:hover{color:#18234c!important}
}
html:has([data-dk-mode="light"]) [data-dk-view]{--dk-paper:#fff;--dk-ink:#0f1942;--dk-accent:#1a42c7}
html:has([data-dk-mode="light"]) [data-dk-view] [aria-label="Project layout"] button[aria-pressed="true"]{
    background:var(--dk-accent)!important;color:white!important
}
html:has([data-dk-mode="light"]) [data-dk-view] button:is([aria-label="Previous project"],[aria-label="Next project"]){
    color:#1b40b3!important;background:#f9fcff!important
}
html:has([data-dk-mode="light"]) [data-dk-view] button:is([aria-label="Previous project"],[aria-label="Next project"]):is(:hover,:focus-visible){
    background:#193bb8!important;color:#fff!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Techfest story"]{
    --dk-copy:#341837;--dk-title:#371443;
    background:linear-gradient(112deg,#ffbfdf 0%,#ffad98 61%,#ffd440 100%)!important
}
html:has([data-dk-mode="light"]) [data-framer-name="Techfest story"]::before{
    background:repeating-radial-gradient(ellipse at 40% 43%,transparent 0 7%,#8c0e59 7.3% 8.8%,transparent 9.1% 10%)
}
html:has([data-dk-mode="light"]) [data-framer-name="Programmers’ Paradise"]{--dk-title:#9a1359;--border-color:#d01f68!important}
html:has([data-dk-mode="light"]) [data-framer-name="Nextronix"]{--dk-title:#4924a8;--dk-accent:#4e288f;--border-color:#8041d1!important}
html:has([data-dk-mode="light"]) [data-framer-name="Design card"] [data-framer-name="Gallery image"]::before{background:repeating-conic-gradient(from 10deg,#3e107a 0 6deg,transparent 6.4deg 14deg)}
html:has([data-dk-mode="light"]) [data-framer-name="Design card"]:nth-child(even) [data-framer-name="Gallery image"]::before{
    background:repeating-radial-gradient(ellipse at 52% 46%,transparent 0 2.9%,#06454a 3.1% 4.7%,transparent 4.9% 5.1%)
}
html:has([data-dk-mode="light"]) [data-framer-name="About content"] > [data-framer-component-type="RichTextContainer"]:has(h2) + [data-framer-component-type="RichTextContainer"]:has(h2){--dk-title:#3639ad}
html:has([data-dk-mode="light"]) [data-framer-name="About content"] :is([data-framer-name="CSVTU, Bhilai"],[data-framer-name="Kendriya Vidyalaya"]) > [data-framer-component-type="RichTextContainer"]:nth-child(2){
    --dk-copy:#123d38
}
html:has([data-dk-mode="light"]) [data-framer-name="Contact and navigation"]{--dk-copy:#192b79}
html:has([data-dk-mode="light"]) [data-framer-name="Contact and navigation"] a:is(:hover,:focus-visible){--dk-copy:#9d1248}
html:has([data-dk-mode="light"]) :focus-visible{outline-color:#2748cc}
html:has([data-dk-mode="light"]) ::selection{background:#fda9db;color:#171637}

html[data-dk-reveal]::view-transition-old(root),html[data-dk-reveal]::view-transition-new(root){
    animation:none;mix-blend-mode:normal
}
html[data-dk-reveal]::view-transition-old(root){z-index:1}
html[data-dk-reveal]::view-transition-new(root){
    z-index:2;animation:dkTheme 700ms cubic-bezier(.22,1,.36,1) both
}
@keyframes dkTheme{
    from{clip-path:circle(0px at var(--dk-at))}
    to{clip-path:circle(var(--dk-r) at var(--dk-at))}
}
@media (prefers-reduced-motion:no-preference){
    [data-dk-command]::after{
        content:"";display:inline-block;vertical-align:-.1em;width:.55em;height:1em;
        margin-left:.28em;background:currentColor;animation:dkCaret 1s steps(1,end) 3 both
    }
    @keyframes dkCaret{0%{opacity:.9}50%,100%{opacity:0}}
    @media (hover:hover) and (pointer:fine){
        html:has([data-dk-motion="on"]) :is([data-framer-name="Projects card"],[data-framer-name="Photography card"]) [data-framer-name="Gallery image"] img{
            transition:scale .7s cubic-bezier(.22,1,.36,1)
        }
        html:has([data-dk-motion="on"]) :is([data-framer-name="Projects card"],[data-framer-name="Photography card"]) [data-framer-name="Gallery image"]:is(:hover,:focus-visible) img{
            scale:1.06
        }
    }
    @supports (animation-timeline:view()) and (animation-range:entry 0% entry 50%){
        html:has([data-dk-motion="on"]) [data-framer-name="Projects card"] [data-framer-name="Gallery image"]{
            animation:dkPrint 1ms linear both;animation-timeline:view();animation-range:entry 0% entry 58%
        }
        html:has([data-dk-motion="on"]) [data-framer-name="Photography card"] [data-framer-name="Gallery image"]{
            animation:dkDevelop 1ms linear both;animation-timeline:view();animation-range:entry 0% entry 65%
        }
        html:has([data-dk-motion="on"]) [data-framer-name="Design card"] [data-framer-name="Gallery image"]{
            animation:dkWipe 1ms linear both;animation-timeline:view();animation-range:entry 0% entry 70%
        }
        @media(min-width:810px){
            html:has([data-dk-motion="on"]) :is([data-framer-name="Projects card"],[data-framer-name="Photography card"],[data-framer-name="Design card"]):nth-child(even) [data-framer-name="Gallery image"]{
                animation-range:entry 8% entry 74%
            }
        }
        @keyframes dkPrint{from{clip-path:inset(0 13% 28% 13% round 30px)}to{clip-path:inset(0 0% 0% 0% round 18px)}}
        @keyframes dkDevelop{from{filter:grayscale(1) blur(5px);clip-path:inset(4% round 16px)}to{filter:grayscale(0) blur(0px);clip-path:inset(0% round 18px)}}
        @keyframes dkWipe{from{clip-path:polygon(0 0,14% 0,0% 100%,0 100%)}to{clip-path:polygon(0 0,114% 0,100% 100%,0 100%)}}
    }
}
@media (prefers-reduced-motion:reduce), print{
    [data-dk-progress]{display:none}
    html[data-dk-reveal]::view-transition-new(root){animation:none}
}
`}</style>
 <PortfolioMusic light={light} still={still} song={song||featuredTrack.song} artist={artist||featuredTrack.artist} spotifyID={spotifyID||featuredTrack.spotifyID} videoID={videoID||featuredTrack.videoID}/>
 <button aria-label="Light mode" aria-pressed={light} onClick={switchTheme} style={{...base,width:52,color:"var(--dk-ink,#faf9f2)",background:"transparent",border:"1px solid currentColor"}}>{light?"Dark":"Light"}</button>
 <a href={pdf} download="Dikesh_Patel_CV.pdf" aria-label={tip} onMouseEnter={()=>H(true)} onMouseLeave={()=>H(false)} onFocus={()=>F(true)} onBlur={()=>F(false)} onKeyDown={e=>{if(e.key==="Escape"){H(false);F(false)}}} onClick={async e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();try{const r=await fetch(pdf);if(!r.ok)throw Error();const b=await r.blob();if(await b.slice(0,5).text()!=="%PDF-")throw Error();const a=document.createElement("a");a.download="Dikesh_Patel_CV.pdf";a.href=URL.createObjectURL(b);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)}catch{window.location.assign(pdf)}}} style={{...base,width:46,background:"#f7ff00",color:"#090909",textDecoration:"none"}}>CV</a>
 {(hover||focus)&&<span role="tooltip" style={{position:"absolute",top:"100%",right:0,background:"#252525",color:"white",font:"12px Inter,sans-serif",whiteSpace:"nowrap",padding:"8px 10px",borderRadius:6,zIndex:9}}>{tip}</span>}
 </div>
}
addPropertyControls(PortfolioTools,{
 song:{type:ControlType.String,title:"Song",defaultValue:featuredTrack.song},
 artist:{type:ControlType.String,title:"Artist",defaultValue:featuredTrack.artist},
 spotifyID:{type:ControlType.String,title:"Spotify ID",defaultValue:featuredTrack.spotifyID},
 videoID:{type:ControlType.String,title:"YouTube ID",defaultValue:featuredTrack.videoID},
 pdf:{type:ControlType.String,title:"CV PDF",defaultValue:"https://framerusercontent.com/assets/1roeipuD0Ig1dU5ehLFi3HtyAMI.pdf"}})
