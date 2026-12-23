import * as React from "react"
import { addPropertyControls, ControlType, RenderTarget } from "framer"
import { useReducedMotion } from "framer-motion"

// Original Framer implementation inspired by the public React Bits Pro
// Terminal Rain demo. The two passes share a transparent glyph atlas.
interface Props {
    style?: React.CSSProperties
    glyphs?: string
    glyphSize?: number
    density?: number
    trail?: number
    speed?: number
    interactive?: boolean
    intensity?: number
}

const symbols="01{}[]()=>;01:/+-%&*#<>~$!?|_01"
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
function ease(a:number,b:number,v:number) {
    const s=clamp((v-a)/(b-a))
    return s*s*(3-2*s)
}
function noise(k:number){
    const n=Math.sin(k*73.271+1.821)*43758.5453
    return n-Math.floor(n)
}
function envelope(u:number,v:number,small:boolean){
    const edge=Math.abs(u-.5)*2
    const wings=ease(small ? .31 : .26,small ? .91 : .77,edge)
    const middle=ease(.24,.4,v)*(1-ease(.56,.7,v))
    const top=ease(small ? .10 : .045,small ? .26 : .175,v)
    const bottom=1-ease(small ? .71 : .80,.946,v)
    const prompt=1-.79*(1-ease(.18,.42,edge))*(1-ease(small ? .30 : .21,small ? .35 : .27,v))
    const caption=1-.92*(1-ease(small ? .71 : .35,small ? 1 : .56,edge))*ease(.58,.69,v)
    return top*bottom*prompt*caption*(.22+.116*middle+.664*wings)
}

type Column={u:number;step:number;key:number;head:number;rows:number;length:number;velocity:number;gain:number;far:boolean;band:number}
type Pulse={x:number;y:number;born:number}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 */
export default function CodeRain({style,glyphs=symbols,glyphSize=15,density=.9,trail=17,speed=1,interactive=true,intensity=1}:Props) {
    const ref=React.useRef<HTMLCanvasElement>(null)
    const reduce=useReducedMotion()
    const still=RenderTarget.current()===RenderTarget.canvas||!!reduce||speed<=0
    React.useEffect(()=>{
        const canvas=ref.current
        if(!canvas)return
        const ctx=canvas.getContext("2d")
        if(!ctx)return
        const atlas=document.createElement("canvas")
        const ink=atlas.getContext("2d")
        if(!ink)return
        const letters=Array.from((glyphs||"").trim()||symbols).slice(0,64)
        let w=0,h=0,dpr=1,small=false,tile=0
        let tick=0,raf=0,last=0,shown=true,active=true
        let cursor={x:-1000,y:-1000}
        let pulses:Pulse[]=[]
        let columns:Column[]=[]
        const makeAtlas=(size:number)=>{
            tile=Math.ceil(size*dpr*2.25)
            atlas.width=tile*letters.length
            atlas.height=tile*6
            ink.textAlign="center"
            ink.textBaseline="middle"
            ink.font="600 "+Math.round(size*dpr)+"px 'IBM Plex Mono', ui-monospace, monospace"
            const colors=["#5bedc2","#81b5ff","#b7a0ff","#c0ffea","#b9deff","#edd4ff"]
            colors.forEach((c,line)=>{
                ink.fillStyle=c
                ink.shadowBlur=line>=3?size*dpr*.33:0
                ink.shadowColor=colors[line%3]
                letters.forEach((g,j)=>ink.fillText(g,tile*(j+.5),tile*(line+.51)))
            })
        }
        const build=(far:boolean,size:number)=>{
            const rowsize=Math.round(size*(far ? .86 : 1.18))
            const count=Math.min(148,Math.max(4,Math.floor(w/(size*(far ? 1.03 : 1.19)))))
            const rows=Math.ceil(h/rowsize)
            for(let i=0;i<count;i++){
                const key=135+i*59+(far?9031:0)
                if(noise(key+2)>density*(far ? .72 : 1))continue
                const length=Math.max(5,Math.round(trail*(.6+noise(key+3)*.75)*(small ? .96 : 1)))
                const head=((i*.618034+(far ? .27 : .18)+noise(key+1)*.214)%1)*rows
                const band=noise(key+5)<.42?0:noise(key+6)<.52?1:2
                columns.push({u:(i+(far ? .15 : .52))/count,step:rowsize,key,head,rows,length,
                    velocity:(3.3+noise(key+4)*4.8)*(far ? .61 : 1),gain:(.8+.2*noise(key+7))*(far ? .42 : 1),far,band})
            }
        }
        function draw(dt:number){
            if(!ctx||!w||!h)return
            tick+=dt
            pulses=pulses.filter(p=>tick-p.born<1.32)
            ctx.clearRect(0,0,w,h)
            const radius=small?80:154
            const offset=still?0:Math.min(window.scrollY,h)*.12
            for(const c of columns){
                const x=c.u*w
                const dx=x-cursor.x
                const period=c.rows+2
                const dy=((c.head+offset*(c.far ? .34 : .85)/c.step)%period)*c.step-cursor.y
                const slow=clamp(1-(dx*dx+dy*dy)/(radius*radius))
                c.head+=dt*speed*c.velocity*(1-.78*slow)
                const cursorRow=c.head+offset*(c.far ? .34 : .85)/c.step
                const pass=Math.floor(cursorRow/period)
                const front=Math.floor(cursorRow%period)
                const side=tile/dpr*(c.far ? .73 : 1)
                for(let j=0;j<c.length;j++){
                    const row=(front-j+period)%period
                    if(row>=c.rows)continue
                    const y=(row+.5)*c.step
                    const mask=envelope(c.u,y/h,small)*(w>1680?ease(0,145,Math.min(x,w-x)):1)
                    if(mask<.018)continue
                    const nearby=Math.max(0,1-(dx*dx+(y-cursor.y)**2)/(radius*radius))
                    let flare=0
                    for(const p of pulses){
                        const age=tick-p.born
                        const dist=Math.hypot(x-p.x,y-p.y)
                        flare=Math.max(flare,clamp(1-Math.abs(dist-age*radius*1.8)/46)*(1-age/1.32))
                    }
                    const seed=c.key+row*7+(pass-(j>front?1:0))*47
                    const phase=Math.floor(tick*speed*.76+noise(seed+9)*2.2)
                    const index=Math.floor(noise(seed+phase*83)*letters.length)
                    const lead=j===0
                    const fade=1-j/c.length
                    const opacity=lead ? .86 : (.09+.60*Math.pow(fade,1.35))*(.87+.13*noise(seed))
                    const alpha=clamp((opacity+nearby*.22+flare*.7)*mask*c.gain*intensity)
                    if(alpha<.016)continue
                    ctx.globalAlpha=alpha
                    const line=c.band+(lead||flare>.52?3:0)
                    ctx.drawImage(atlas,index*tile,line*tile,tile,tile,Math.round(x-side/2),Math.round(y-side/2),side,side)
                }
            }
            ctx.globalAlpha=1
        }
        function measure(){
            if(!canvas||!ctx)return
            w=canvas.clientWidth;h=canvas.clientHeight
            if(w<=0||h<=0)return
            small=w<650
            dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3000000/(w*h)))
            canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
            ctx.setTransform(dpr,0,0,dpr,0,0)
            const size=Math.max(9,Math.min(26,Math.round(glyphSize*(small ? .82 : 1))))
            makeAtlas(size)
            columns=[]
            build(true,size)
            build(false,size)
            draw(0)
        }
        function animate(now:number){
            if(!active||still||!shown||document.hidden)return
            if(!last)last=now
            if(now-last>=1000/24){
                draw(Math.min((now-last)/1000,.11))
                last=now
            }
            raf=requestAnimationFrame(animate)
        }
        function sync(){
            cancelAnimationFrame(raf)
            last=0
            if(active&&!still&&shown&&!document.hidden)raf=requestAnimationFrame(animate)
        }
        function locate(e:PointerEvent){
            if(!canvas||!shown)return
            const r=canvas.getBoundingClientRect()
            if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return
            return {x:(e.clientX-r.left)*w/r.width,y:(e.clientY-r.top)*h/r.height}
        }
        const reset=()=>{cursor={x:-1000,y:-1000}}
        const move=(e:PointerEvent)=>{
            const point=e.pointerType==="touch"?undefined:locate(e)
            if(point)cursor=point
            else reset()
        }
        const tap=(e:PointerEvent)=>{
            const point=locate(e)
            if(point&&e.isPrimary&&e.button===0)pulses=[...pulses.slice(-1),{...point,born:tick}]
        }
        const resize=typeof ResizeObserver==="undefined"?null:new ResizeObserver(measure)
        const observer=still||typeof IntersectionObserver==="undefined"?null:new IntersectionObserver(([entry])=>{
            shown=entry.isIntersecting
            if(!shown)reset()
            sync()
        })
        measure()
        if(resize)resize.observe(canvas)
        else window.addEventListener("resize",measure)
        observer?.observe(canvas)
        if(!still){
            document.addEventListener("visibilitychange",sync)
            if(interactive){
                window.addEventListener("pointermove",move,{passive:true})
                window.addEventListener("pointerdown",tap,{passive:true})
                window.addEventListener("blur",reset)
                document.addEventListener("pointerleave",reset)
            }
            sync()
        }
        return ()=>{
            active=false
            cancelAnimationFrame(raf)
            resize?.disconnect()
            observer?.disconnect()
            window.removeEventListener("resize",measure)
            window.removeEventListener("pointermove",move)
            window.removeEventListener("pointerdown",tap)
            window.removeEventListener("blur",reset)
            document.removeEventListener("pointerleave",reset)
            document.removeEventListener("visibilitychange",sync)
        }
    },[glyphs,glyphSize,density,trail,speed,interactive,intensity,still])
    return <div aria-hidden="true" data-dk-rain="" style={{width:"100%",height:"100%",...style,overflow:"hidden",pointerEvents:"none",userSelect:"none"}}>
        <style>{`html:has([data-dk-mode="light"]) [data-dk-rain] canvas{filter:hue-rotate(46deg) saturate(1.85) brightness(.51);opacity:.93}
        @media print{[data-dk-rain]{display:none}}`}</style>
        <canvas ref={ref} style={{display:"block",width:"100%",height:"100%"}}/>
    </div>
}
addPropertyControls(CodeRain,{
    glyphs:{type:ControlType.String,title:"Glyphs",defaultValue:symbols},
    glyphSize:{type:ControlType.Number,title:"Size",defaultValue:15,min:10,max:24,unit:"px",step:1},
    density:{type:ControlType.Number,title:"Density",defaultValue:.9,min:.2,max:1,step:.01},
    trail:{type:ControlType.Number,title:"Trail",defaultValue:17,min:6,max:30,step:1},
    speed:{type:ControlType.Number,title:"Speed",defaultValue:1,min:0,max:2.5,step:.05},
    intensity:{type:ControlType.Number,title:"Intensity",defaultValue:1,min:.2,max:1.6,step:.05},
    interactive:{type:ControlType.Boolean,title:"Pointer",defaultValue:true}
})
