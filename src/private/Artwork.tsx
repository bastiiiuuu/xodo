import {useState,type ReactNode} from 'react'

export function ArtworkImage({url,children,alt=''}:{url?:string;children:ReactNode;alt?:string}){
 const [failed,setFailed]=useState<string>()
 if(!url||failed===url)return children
 return <img className="artwork-image" src={url} alt={alt} loading="lazy" decoding="async"
   referrerPolicy="no-referrer" onError={()=>setFailed(url)}/>
}
