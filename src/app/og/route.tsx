import { ImageResponse } from "next/og";
export function GET(request:Request){
 const title=(new URL(request.url).searchParams.get("title")||"Top Star Hair and Beauty Salon").slice(0,70);
 return new ImageResponse(<div style={{width:"100%",height:"100%",display:"flex",flexDirection:"column",justifyContent:"center",background:"#efded8",color:"#27211d",padding:80,border:"24px solid #334538"}}><div style={{fontSize:26,letterSpacing:7,marginBottom:30}}>TOP STAR · SALON</div><div style={{fontSize:68,maxWidth:1000,lineHeight:1.12}}>{title}</div></div>,{width:1200,height:630});
}
