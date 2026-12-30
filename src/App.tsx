import { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import { autoLegacy, useCollection, useLists, useSettings, UserDoc } from './data';
import { registerToken } from './push';
import { getPendingInvite, session, setPendingInvite } from './session';
import { AdminTask, Household, Item, Lists, Note, Settings } from './types';
import { Icon, ToastProvider } from './ui';
import Home from './screens/Home';
import Shop from './screens/Shop';
import Bag from './screens/Bag';
import Notes from './screens/Notes';
import Admin from './screens/Admin';
import SugarScreen from './screens/Sugar';
import SettingsScreen from './screens/Settings';
import Onboarding from './screens/Onboarding';
import { WelcomeInvite } from './screens/Family';

export type Tab = 'home' | 'shop' | 'bag' | 'notes' | 'admin' | 'sugar' | 'settings';

interface Store {
  items: Item[];
  notes: Note[];
  admin: AdminTask[];
  settings: Settings;
  lists: Lists;
  household: Household;
  ready: boolean;
  go: (tab: Tab, openId?: string) => void;
  openId: string | null;
  clearOpen: () => void;
}
const StoreCtx = createContext<Store>(null as unknown as Store);
export const useStore = () => useContext(StoreCtx);

function parseHash(): { tab: Tab; id: string | null } {
  const [, tab, id] = (location.hash || '#/home').split('/');
  const t = (['home', 'shop', 'bag', 'notes', 'admin', 'sugar', 'settings'].includes(tab) ? tab : 'home') as Tab;
  return { tab: t, id: id || null };
}

/** 초대 링크(#/join/CODE)로 들어오면 코드를 기억해 둠 */
function captureInviteFromHash() {
  const m = location.hash.match(/^#\/join\/([A-Za-z0-9]{6})/);
  if (m) {
    setPendingInvite(m[1].toUpperCase());
    history.replaceState(null, '', '#/home');
  }
}
captureInviteFromHash();

const AUTH_ERR: Record<string, string> = {
  'auth/invalid-credential': '이메일이나 비밀번호가 맞지 않아요.',
  'auth/wrong-password': '이메일이나 비밀번호가 맞지 않아요.',
  'auth/user-not-found': '가입되지 않은 이메일이에요.',
  'auth/email-already-in-use': '이미 가입된 이메일이에요. 로그인해 주세요.',
  'auth/weak-password': '비밀번호는 6자 이상으로 해주세요.',
  'auth/invalid-email': '이메일 형식이 맞지 않아요.',
  'auth/admin-restricted-operation': '지금은 새 가입을 받지 않고 있어요. 관리자에게 문의해 주세요.',
  'auth/operation-not-allowed': '지금은 새 가입을 받지 않고 있어요. 관리자에게 문의해 주세요.',
  'auth/too-many-requests': '시도가 너무 많아요. 잠시 후 다시 해주세요.',
};

function AuthScreen() {
  const invited = !!getPendingInvite();
  const [mode, setMode] = useState<'login' | 'signup'>(invited ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setErr('');
    setInfo('');
    try {
      if (mode === 'signup') {
        if (pw !== pw2) throw { code: 'mismatch' };
        await createUserWithEmailAndPassword(auth, email.trim(), pw);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), pw);
      }
    } catch (e: any) {
      setErr(e?.code === 'mismatch' ? '비밀번호가 서로 달라요.' : AUTH_ERR[e?.code] || '문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setErr('');
    if (!email.trim()) {
      setErr('비밀번호를 재설정할 이메일을 먼저 입력해 주세요.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setInfo('비밀번호 재설정 메일을 보냈어요. 메일함(스팸함 포함)을 확인해 주세요.');
    } catch (e: any) {
      setErr(AUTH_ERR[e?.code] || '메일을 보내지 못했어요.');
    }
  };

  return (
    <div className="login">
      <img src="/icon-192.png" alt="" width={72} height={72} />
      <h1>출산 준비노트</h1>
      <p className="sub">{invited ? '배우자에게 초대받았어요. 가입하면 같은 공간에 들어가요.' : '부부 둘이 함께 쓰는 출산 준비 기록'}</p>
      <div className="seg auth-seg" role="radiogroup">
        <button type="button" role="radio" aria-checked={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => setMode('login')}>로그인</button>
        <button type="button" role="radio" aria-checked={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => setMode('signup')}>회원가입</button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <input id="login-email" className="fld" type="email" autoComplete="username" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input id="login-pw" className="fld" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? '비밀번호 (6자 이상)' : '비밀번호'} value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} />
        {mode === 'signup' && (
          <input id="login-pw2" className="fld" type="password" autoComplete="new-password" placeholder="비밀번호 확인" value={pw2} onChange={(e) => setPw2(e.target.value)} required minLength={6} />
        )}
        {err && <div className="err">{err}</div>}
        {info && <div className="hint">{info}</div>}
        <button className="btn-primary" type="submit" disabled={busy}>
          {busy ? '잠시만요…' : mode === 'signup' ? '가입하기' : '로그인'}
        </button>
      </form>
      {mode === 'login' && <button type="button" className="link-btn center" onClick={reset}>비밀번호를 잊었어요</button>}
      {mode === 'signup' && <div className="hint center">비밀번호를 잊으면 재설정 메일로 바꿀 수 있게, 실제로 쓰는 이메일로 가입해 주세요.</div>}
    </div>
  );
}

const NAV: { tab: Tab; label: string; icon: string }[] = [
  { tab: 'home', label: '홈', icon: 'home' },
  { tab: 'shop', label: '용품', icon: 'bag' },
  { tab: 'bag', label: '출산가방', icon: 'case' },
  { tab: 'notes', label: '노트', icon: 'note' },
  { tab: 'admin', label: '신청', icon: 'clip' },
  { tab: 'sugar', label: '혈당', icon: 'drop' },
];

function Main({ household }: { household: Household }) {
  const [route, setRoute] = useState(parseHash());
  const items = useCollection<Item>('items');
  const notes = useCollection<Note>('notes');
  const admin = useCollection<AdminTask>('admin');
  const settings = useSettings();
  const lists = useLists();
  session.babyName = settings.babyName;

  useEffect(() => {
    const on = () => {
      captureInviteFromHash();
      setRoute(parseHash());
      document.querySelector('.screen')?.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    registerToken().catch(() => {});
    setPendingInvite(null); // 이미 집이 있으면 남은 초대 코드는 버림
  }, []);

  const store: Store = {
    items: items.rows,
    notes: notes.rows,
    admin: admin.rows,
    settings,
    lists,
    household,
    ready: items.ready && notes.ready && admin.ready,
    go: (tab, openId) => {
      location.hash = `#/${tab}${openId ? '/' + openId : ''}`;
    },
    openId: route.id,
    clearOpen: () => history.replaceState(null, '', `#/${route.tab}`),
  };

  return (
    <StoreCtx.Provider value={store}>
      <div className="app">
      <main className="screen">
        {route.tab === 'home' && <Home />}
        {route.tab === 'shop' && <Shop />}
        {route.tab === 'bag' && <Bag />}
        {route.tab === 'notes' && <Notes />}
        {route.tab === 'admin' && <Admin />}
        {route.tab === 'sugar' && <SugarScreen />}
        {route.tab === 'settings' && <SettingsScreen />}
      </main>
      <nav className="nav">
        {NAV.map((n) => (
          <a key={n.tab} href={`#/${n.tab}`} className={'tab' + (route.tab === n.tab ? ' on' : '')} aria-current={route.tab === n.tab ? 'page' : undefined}>
            <Icon name={n.icon} />
            {n.label}
          </a>
        ))}
      </nav>
      </div>
      <WelcomeInvite />
    </StoreCtx.Provider>
  );
}

/** 가족이 없을 때: 광배·민주 계정이면 기존 기록을 자동으로 옮기고, 아니면 시작 화면 */
function NoFamily() {
  const [state, setState] = useState<'checking' | 'waiting' | 'none' | 'error'>('checking');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let alive = true;
    let timer: number | undefined;
    const tryOnce = async () => {
      try {
        const r = await autoLegacy((m) => alive && setMsg(m));
        if (!alive) return;
        if (r === 'waiting') {
          setState('waiting');
          timer = window.setTimeout(tryOnce, 4000);
        } else if (r === 'none') setState('none');
        // 'linked'면 users 문서가 바뀌면서 자동으로 메인 화면으로 넘어감
      } catch (e: any) {
        if (alive) {
          setState('error');
          setMsg(e?.message || '기록을 불러오지 못했어요.');
        }
      }
    };
    tryOnce();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, []);
  if (state === 'none') return <Onboarding />;
  return (
    <div className="login">
      <img src="/icon-192.png" alt="" width={64} height={64} />
      <h1>{state === 'error' ? '잠깐 문제가 생겼어요' : '잠시만요'}</h1>
      <p className="sub">
        {state === 'waiting' ? '다른 폰에서 기록을 옮기는 중이에요. 끝나면 자동으로 열려요.' : state === 'error' ? msg : msg || '불러오는 중…'}
      </p>
      {state === 'error' && <button className="btn-primary" type="button" onClick={() => location.reload()}>다시 시도</button>}
    </div>
  );
}

/** 불러오는 중 화면. 오래 걸리면(연결이 멈춘 경우) 한 번 자동 새로고침, 그래도 안 되면 다시 시도 버튼 */
function Boot() {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => {
      let last = 0;
      try {
        last = Number(sessionStorage.getItem('cherry.bootReload') || 0);
      } catch {
        /* 무시 */
      }
      if (Date.now() - last > 60_000) {
        try {
          sessionStorage.setItem('cherry.bootReload', String(Date.now()));
        } catch {
          /* 무시 */
        }
        location.reload();
      } else setStuck(true);
    }, 9000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="login boot">
      <img src="/icon-192.png" alt="" width={56} height={56} />
      <p className="sub">{stuck ? '연결이 늦어지고 있어요.' : '불러오는 중…'}</p>
      {stuck && <button className="btn-primary" type="button" onClick={() => location.reload()}>다시 시도</button>}
    </div>
  );
}

/** 로그인한 사람의 가족을 찾아서 연결 */
function Signed({ user }: { user: User }) {
  const [userDoc, setUserDoc] = useState<UserDoc | null | undefined>(undefined);
  const [household, setHousehold] = useState<Household | null | undefined>(undefined);

  useEffect(() => {
    session.uid = user.uid;
    return onSnapshot(
      doc(db, 'users', user.uid),
      (s) => setUserDoc(s.exists() ? (s.data() as UserDoc) : null),
      () => setUserDoc(null)
    );
  }, [user.uid]);

  const hid = userDoc?.householdId;
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (userDoc === undefined) return;
    if (!hid) {
      setHousehold(null);
      return;
    }
    let timer: number | undefined;
    const unsub = onSnapshot(
      doc(db, 'households', hid),
      (s) => setHousehold(s.exists() ? ({ id: s.id, ...(s.data() as Omit<Household, 'id'>) } as Household) : null),
      () => {
        // 막 가족에 들어간 직후엔 서버 반영이 늦어 한 번 거절될 수 있음 → 잠시 뒤 다시 읽기 (최대 5번)
        if (retry < 5) timer = window.setTimeout(() => setRetry((r) => r + 1), 1500);
        else setHousehold(null);
      }
    );
    return () => {
      unsub();
      window.clearTimeout(timer);
    };
  }, [hid, userDoc, retry]);

  // 로그인 직후 실시간 연결이 멈춰 첫 응답이 안 오는 경우가 있어서, 3초 뒤 서버에서 직접 한 번 읽어 채움
  useEffect(() => {
    if (userDoc !== undefined && household !== undefined) return;
    const t = window.setTimeout(async () => {
      try {
        let u = userDoc;
        if (u === undefined) {
          const s = await getDocFromServer(doc(db, 'users', user.uid));
          u = s.exists() ? (s.data() as UserDoc) : null;
          setUserDoc((cur) => (cur === undefined ? u : cur));
        }
        const h = u?.householdId;
        if (h) {
          const s = await getDocFromServer(doc(db, 'households', h));
          if (s.exists()) setHousehold((cur) => (cur === undefined ? ({ id: s.id, ...(s.data() as Omit<Household, 'id'>) } as Household) : cur));
        }
      } catch {
        /* 실시간 연결이나 Boot의 자동 새로고침이 이어서 처리 */
      }
    }, 3000);
    return () => window.clearTimeout(t);
  }, [user.uid, userDoc, household]);

  if (userDoc === undefined || household === undefined) return <Boot />;
  if (!household) return <NoFamily />;

  session.hid = household.id;
  session.name = household.names?.[user.uid] || userDoc?.name || (user.email || '').split('@')[0];
  return <Main key={household.id} household={household} />;
}

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        if (!u) {
          session.uid = '';
          session.hid = '';
          session.name = '';
        }
        setUser(u);
      }),
    []
  );
  if (user === undefined) return <Boot />;
  return <ToastProvider>{user ? <Signed key={user.uid} user={user} /> : <AuthScreen />}</ToastProvider>;
}
