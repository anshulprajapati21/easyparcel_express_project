import React, { useState } from 'react';
import { addEvent, fetchParcel } from '../api';
export default function Admin(){
  const [code,setCode]=useState(''); const [city,setCity]=useState(''); const [status,setStatus]=useState('in_transit'); const [desc,setDesc]=useState(''); const [msg,setMsg]=useState(''); const [parcel,setParcel]=useState(null);

  async function load(){ try{ const res = await fetchParcel(code); setParcel(res.parcel); setMsg('Loaded parcel'); }catch(ex){ setMsg('Not found'); } }
  async function add(){ try{ const token = prompt('Enter admin token (set on backend env)'); const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api/parcels/${encodeURIComponent(code)}/events`,{method:'POST',headers:{'Content-Type':'application/json','x-admin-token':token},body:JSON.stringify({status,description:desc,city})}); if(!res.ok) throw new Error('Failed'); const json = await res.json(); setMsg('Event added'); setParcel(json.parcel);}catch(ex){ setMsg('Error'); } }
  return (
    <div>
      <h2>Admin - Add Event / Update Location</h2>
      <div className='row'>
        <input placeholder='EPE-XXXX' value={code} onChange={e=>setCode(e.target.value)} /> <button onClick={load}>Load</button>
      </div>
      {parcel && <div><p>Parcel: {parcel.tracking_code} — {parcel.status} @ {parcel.current_city}</p></div>}
      <div className='row'>
        <input placeholder='City' value={city} onChange={e=>setCity(e.target.value)} />
        <input placeholder='Status' value={status} onChange={e=>setStatus(e.target.value)} />
      </div>
      <textarea placeholder='Description' value={desc} onChange={e=>setDesc(e.target.value)} />
      <div><button onClick={add}>Add Event / Update</button></div>
      {msg && <p>{msg}</p>}
    </div>
  );
}
