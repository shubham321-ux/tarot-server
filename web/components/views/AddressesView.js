'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AccountNav from '@/components/AccountNav';
import RequireLogin from '@/components/RequireLogin';
import { api, errorText } from '@/lib/api-client';
import { idOf } from '@/lib/format';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '' };

function Addresses() {
  const qc = useQueryClient();
  const [f, setF] = useState(null);
  const list = useQuery({ queryKey: ['addresses'], queryFn: async () => (await api.get('/addresses')).data });
  const refresh = () => qc.invalidateQueries({ queryKey: ['addresses'] });
  const add = useMutation({ mutationFn: () => api.post('/addresses', { ...f, line2: f.line2 || undefined }), onSuccess: () => { refresh(); setF(null); } });
  const del = useMutation({ mutationFn: (id) => api.del(`/addresses/${id}`), onSuccess: refresh });
  const input = (k, label, props = {}) => <div className="field"><label htmlFor={`f-${k}`}>{label}</label><input id={`f-${k}`} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} /></div>;
  return (
    <div className="container section"><AccountNav />
      <div className="stack-lg">
        <div className="row wrap"><h2 style={{ fontSize: '1.4rem' }} className="spacer">Saved addresses</h2>{!f && <button className="btn btn-primary" onClick={() => setF(EMPTY)}>+ Add address</button>}</div>
        {f && (
          <form className="card stack" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <div className="grid cols-2">{input('fullName', 'Full name', { required: true })}{input('phone', 'Phone', { required: true, type: 'tel', pattern: '\\+?[0-9]{7,15}' })}</div>
            {input('line1', 'Address line 1', { required: true })}{input('line2', 'Address line 2 (optional)')}
            <div className="grid cols-3">{input('city', 'City', { required: true })}{input('state', 'State', { required: true })}{input('postalCode', 'PIN code', { required: true, pattern: '[1-9][0-9]{5}', inputMode: 'numeric' })}</div>
            {add.isError && <div className="alert" role="alert">{errorText(add.error)}</div>}
            <div className="row"><button className="btn btn-primary" disabled={add.isPending}>Save</button><button type="button" className="btn btn-ghost" onClick={() => setF(null)}>Cancel</button></div>
          </form>
        )}
        {list.isPending ? <div className="skeleton" style={{ height: 100 }} /> : list.data.length === 0 && !f ? <div className="card center"><p className="muted">No saved addresses yet.</p></div> : (
          <div className="grid cols-2">{list.data.map((a) => (
            <div key={idOf(a)} className="card stack"><div className="row"><b className="spacer">{a.fullName}</b>{a.isDefault && <span className="chip aqua">Default</span>}</div>
              <p className="muted small">{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}<br />{a.phone}</p>
              <div><button className="btn btn-danger" disabled={del.isPending} onClick={() => confirm('Delete this address?') && del.mutate(idOf(a))}>Delete</button></div></div>))}</div>)}
      </div>
    </div>
  );
}
export default function AddressesView() { return <RequireLogin><Addresses /></RequireLogin>; }
