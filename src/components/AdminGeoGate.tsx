import { ReactNode, useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { setAdminGeo } from '../lib/supabase';

type State = 'asking' | 'ok' | 'denied' | 'unsupported';

/** Admin tools only appear after the browser shares its location; every edit is logged with it. */
export default function AdminGeoGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>('asking');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!('geolocation' in navigator)) { setState('unsupported'); return; }
    setState('asking');
    const onOk = (p: GeolocationPosition) => { setAdminGeo(p.coords); setState('ok'); };
    const onErr = () => { setAdminGeo(null); setState('denied'); };
    navigator.geolocation.getCurrentPosition(onOk, onErr, { enableHighAccuracy: true, timeout: 20000 });
    const id = navigator.geolocation.watchPosition((p) => setAdminGeo(p.coords), onErr, { enableHighAccuracy: true, maximumAge: 60000 });
    return () => { navigator.geolocation.clearWatch(id); setAdminGeo(null); };
  }, [attempt]);

  if (state === 'ok') return <>{children}</>;
  return <div className="max-w-xl mx-auto mt-16 px-4"><div className="bg-white border border-slate-200 rounded-lg p-7 text-center shadow-sm">
    <MapPin className="w-10 h-10 mx-auto text-cyan-600" />
    <h2 className="mt-3 text-xl font-bold">{state === 'asking' ? 'Đang xin quyền vị trí...' : 'Cần cấp quyền vị trí'}</h2>
    <p className="mt-3 text-sm text-slate-600">Mọi chỉnh sửa trên trang quản trị đều được lưu vào <b>Lịch sử</b> kèm thời gian, tài khoản, địa chỉ IP và vị trí máy. Bạn cần cho phép trình duyệt chia sẻ vị trí thì mới chỉnh sửa được.</p>
    {state === 'asking' && <p className="mt-3 text-sm text-slate-500">Bấm <b>Cho phép</b> (Allow) trên hộp thoại của trình duyệt.</p>}
    {state === 'denied' && <><p className="mt-3 text-sm text-red-600">Trình duyệt đang chặn vị trí. Bấm biểu tượng ổ khóa cạnh thanh địa chỉ → Vị trí → Cho phép, rồi bấm Thử lại.</p><button type="button" onClick={() => setAttempt((a) => a + 1)} className="mt-5 rounded-md bg-cyan-600 px-5 py-2.5 text-sm font-bold text-white">Thử lại</button></>}
    {state === 'unsupported' && <p className="mt-3 text-sm text-red-600">Trình duyệt này không hỗ trợ lấy vị trí. Hãy dùng Chrome, Edge hoặc Safari bản mới.</p>}
  </div></div>;
}
