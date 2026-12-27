'use client';

import { ArrowRight, Megaphone, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/api';

export interface TickerAnnouncement {
  id: string;
  title: string;
  externalUrl: string | null;
  priority: number;
  publishAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export function AnnouncementTicker() {
  const [items,setItems] = useState<TickerAnnouncement[]>([]);
  const [message,setMessage] = useState('Loading announcements…');
  const [index,setIndex] = useState(0);
  const [paused,setPaused] = useState<boolean | null>(null);
  const [reduced,setReduced] = useState(true);
  const [hover,setHover] = useState(false);
  const [focused,setFocused] = useState(false);
  const stopped = paused ?? reduced;
  const rotating = !stopped && !hover && !focused && items.length > 1;

  useEffect(()=>{
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change',sync);
    let active = true;
    void apiFetch<{items: TickerAnnouncement[]}>('/announcements/ticker').then(res=>{
      if (!active) return;
      if (!res.success || !res.data?.items) throw new Error();
      setItems(res.data.items);
      setMessage('No active announcements at this time.');
    }).catch(()=>{if(active) setMessage('Announcements are temporarily unavailable.');});
    return ()=>{active=false; media.removeEventListener('change',sync);};
  },[]);

  useEffect(()=>{
    if (!rotating) return;
    const timer = window.setInterval(()=>setIndex(i=>(i+1)%items.length),4500);
    return ()=>window.clearInterval(timer);
  },[rotating,items.length]);

  const current = items[index];
  return <section className="notice" aria-label="Latest announcements">
    <div className="wrap">
      <h2><Megaphone/>Latest updates</h2>
      <div className="notice-title" onMouseEnter={()=>setHover(true)} onMouseLeave={()=>setHover(false)}
        onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}>
        {current ? <Link href={'/announcements/'+current.id}>{current.title}</Link> : <span role="status">{message}</span>}
      </div>
      {items.length>1 && <button aria-label={stopped?'Resume announcement rotation':'Pause announcement rotation'}
        onClick={()=>setPaused(!stopped)}>{stopped?<Play/>:<Pause/>}</button>}
      <Link href="/announcements" className="more">View all <ArrowRight/></Link>
    </div>
  </section>;
}
