import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../App';
import { bagOf, BagList, BAGS, nameKey } from '../bags';
import { checkBag, remove, save, seedBags, useCollection } from '../data';
import { BagItem } from '../types';
import { matches, md } from '../util';
import { DeleteButton, Empty, Fab, Field, Icon, SearchBox, Seg, Sheet, useToast } from '../ui';

type Filter = 'all' | 'left' | 'buy' | 'packed';
const FILTERS: { key: Filter; label: string; test: (b: BagItem) => boolean }[] = [
  { key: 'all', label: '전체', test: () => true },
  { key: 'left', label: '미수납', test: (b) => !b.packed },
  { key: 'buy', label: '구매필요', test: (b) => !!b.buy },
  { key: 'packed', label: '수납완료', test: (b) => !!b.packed },
];
const ADD_CAT = '__add__';
const LAST_BAG = 'cherry.bag';

/** 이 폰에서 마지막으로 본 목록 */
function lastBag(): number {
  try {
    const n = Number(localStorage.getItem(LAST_BAG));
    if (BAGS.some((b) => b.id === n)) return n;
  } catch {
    /* 무시 */
  }
  return BAGS[0].id;
}

export default function Bag() {
  const { ready: storeReady } = useStore();
  const { rows: all, ready } = useCollection<BagItem>('bag');
  const [bagId, setBagId] = useState(lastBag);
  const list = BAGS.find((b) => b.id === bagId)!;
  const rows = useMemo(() => all.filter((b) => bagOf(b) === bagId), [all, bagId]);
  const toast = useToast();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<BagItem | 'new' | null>(null);
  const [tips, setTips] = useState(false);
  const [seeding, setSeeding] = useState(true);

  // 처음 여는 가족이면 기본 목록을 한 번만 넣음
  useEffect(() => {
    let alive = true;
    seedBags()
      .catch(() => alive && toast('기본 목록을 확인하지 못했어요. 인터넷 연결을 확인해 주세요.'))
      .finally(() => alive && setSeeding(false));
    return () => {
      alive = false;
    };
  }, [toast]);

  const sorted = useMemo(
    () => [...rows].sort((a, b) => (a.order ?? 9e15) - (b.order ?? 9e15) || (a.createdAt || 0) - (b.createdAt || 0)),
    [rows]
  );
  const cats = useMemo(() => [...new Set(sorted.map((b) => b.category))], [sorted]);
  const shown = sorted.filter((b) => (q ? matches({ name: b.name, category: b.category, qty: b.qty || '', memo: b.memo || '' }, q) : FILTERS.find((f) => f.key === filter)!.test(b)));
  const packed = rows.filter((b) => b.packed).length;

  const pick = (id: number) => {
    setBagId(id);
    try {
      localStorage.setItem(LAST_BAG, String(id));
    } catch {
      /* 무시 */
    }
  };

  /** 다른 목록에 겹치는 같은 물품 */
  const twins = (b: BagItem) => (b.key ? all.filter((x) => x.key === b.key && x.id !== b.id) : []);
  const toggle = (b: BagItem, key: 'packed' | 'buy') => {
    checkBag([b, ...twins(b)], { [key]: !b[key] }).catch(() => toast('저장하지 못했어요. 다시 눌러 주세요.'));
  };

  return (
    <div className="page bag">
      <div className="title-row">
        <h1>출산가방</h1>
        <span className="muted push">수납 {packed} / {rows.length}</span>
        <button type="button" className="btn-ghost bag-tip-btn" aria-haspopup="dialog" onClick={() => setTips(true)}>용도·꿀팁</button>
      </div>
      <select className="fld bag-pick" aria-label="출산가방 목록 고르기" value={bagId} onChange={(e) => pick(Number(e.target.value))}>
        {BAGS.map((b) => <option key={b.id} value={b.id}>{b.label} · {b.desc}</option>)}
      </select>
      <SearchBox value={q} onChange={setQ} placeholder="물품·분류·메모 검색" />
      {!q ? (
        <Seg small items={FILTERS.map((f) => ({ key: f.key, label: `${f.label} ${rows.filter(f.test).length}` }))} value={filter} onChange={setFilter} />
      ) : (
        <div className="hint">검색 결과 {shown.length}개</div>
      )}

      {ready && storeReady && !seeding && shown.length === 0 && (
        <Empty title={q ? '찾는 물품이 없어요' : '물품이 없어요'} body={q ? '다른 단어로 찾아보세요.' : undefined} />
      )}
      {cats.map((c) => {
        const group = shown.filter((b) => b.category === c);
        if (!group.length) return null;
        return (
          <section key={c} className="bag-group">
            <div className="bag-head">
              <h2>{c}</h2>
              <span>수납완료</span>
              <span>구매필요</span>
            </div>
            {group.map((b) => {
              const also = [...new Set(twins(b).map(bagOf))].filter((n) => n !== bagId).sort();
              return (
              <div key={b.id} className={'bag-row' + (b.packed ? ' packed' : '')}>
                <button type="button" className="bag-name" onClick={() => setEditing(b)}>
                  <span className="bag-title">{b.name}{b.qty && <span className="muted small"> {b.qty}</span>}</span>
                  {b.memo && <span className="row-memo">{b.memo}</span>}
                  {also.length > 0 && <span className="bag-also">가방 {also.join('·')}에도 있어요</span>}
                  {b.updatedBy && <span className="row-by">{b.updatedBy} · {md(b.updatedAt)}</span>}
                </button>
                <BagCheck on={b.packed} label={`${b.name} 수납완료`} onToggle={() => toggle(b, 'packed')} />
                <BagCheck on={b.buy} buy label={`${b.name} 구매필요`} onToggle={() => toggle(b, 'buy')} />
              </div>
              );
            })}
          </section>
        );
      })}

      <Fab label="물품 추가" onClick={() => setEditing('new')} />
      <TipsSheet list={list} open={tips} onClose={() => setTips(false)} />
      <BagSheet editing={editing} all={all} bagId={bagId} cats={cats} onClose={() => setEditing(null)} />
    </div>
  );
}

/** 참고: 제목을 누르면 펼쳐짐 */
function TipsSheet({ list, open, onClose }: { list: BagList; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      <div className="sheet-head">
        <div className="sheet-title">{list.label} 용도·꿀팁</div>
        <button type="button" className="icon-btn" aria-label="닫기" onClick={onClose}><Icon name="x" /></button>
      </div>
      <div className="hint">{list.tipsNote}</div>
      <div className="tips">
        {list.tips.map((t) => (
          <details key={t.title}>
            <summary>{t.title}<Icon name="next" size={18} /></summary>
            <ul>{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
          </details>
        ))}
      </div>
      <a className="hint" href={list.source.url} target="_blank" rel="noreferrer">출처: {list.source.label} 원문 보기 ↗</a>
    </Sheet>
  );
}

function BagCheck({ on, buy, label, onToggle }: { on?: boolean; buy?: boolean; label: string; onToggle: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={!!on} aria-label={label} className="bag-check" onClick={onToggle}>
      <span className={'bag-box' + (buy ? ' buy' : '') + (on ? ' on' : '')}>{on && <Icon name="check" size={18} stroke={3} />}</span>
    </button>
  );
}

function BagSheet({ editing, all, bagId, cats, onClose }: { editing: BagItem | 'new' | null; all: BagItem[]; bagId: number; cats: string[]; onClose: () => void }) {
  const toast = useToast();
  const isNew = editing === 'new';
  const [f, setF] = useState({ name: '', category: '', qty: '', memo: '' });
  const [newCat, setNewCat] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) return;
    const b = editing === 'new' ? null : editing;
    setF({ name: b?.name || '', category: b?.category || cats[0] || '', qty: b?.qty || '', memo: b?.memo || '' });
    setNewCat(!b && !cats.length ? '' : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const submit = async () => {
    const name = f.name.trim();
    const category = (newCat ?? f.category).trim();
    if (!name || !category) return;
    // 체크 상태는 건드리지 않음 (그 사이 배우자가 체크했을 수 있음)
    if (isNew) {
      // 다른 목록에 같은 이름이 있으면 묶어서 체크를 함께 씀
      const same = all.find((b) => bagOf(b) !== bagId && nameKey(b.name) === nameKey(name));
      const key = same && (same.key || same.id);
      if (same && !same.key) await save('bag', same.id, { key });
      await save('bag', null, { ...f, name, category, bag: bagId, key, packed: !!same?.packed, buy: !!same?.buy, order: Date.now() });
    } else {
      await save('bag', (editing as BagItem).id, { ...f, name, category });
    }
    toast(isNew ? '추가했어요' : '저장했어요');
    onClose();
  };

  return (
    <Sheet open={!!editing} onClose={onClose}>
      <div className="sheet-head"><div className="sheet-title">{isNew ? '물품 추가' : '물품 수정'}</div></div>
      <form className="form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <Field label="물품이름" htmlFor="bag-name"><input id="bag-name" className="fld" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></Field>
        <Field label="분류" htmlFor="bag-cat">
          {newCat === null ? (
            <select id="bag-cat" className="fld" value={f.category} onChange={(e) => (e.target.value === ADD_CAT ? setNewCat('') : setF({ ...f, category: e.target.value }))}>
              {cats.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value={ADD_CAT}>+ 새 분류 추가</option>
            </select>
          ) : (
            <div className="inline">
              <input id="bag-cat" className="fld" placeholder="새 분류 이름" value={newCat} onChange={(e) => setNewCat(e.target.value)} required />
              {cats.length > 0 && <button type="button" className="btn-ghost" onClick={() => setNewCat(null)}>취소</button>}
            </div>
          )}
        </Field>
        <Field label="수량" htmlFor="bag-qty"><input id="bag-qty" className="fld" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></Field>
        <Field label="메모" htmlFor="bag-memo"><textarea id="bag-memo" className="fld area" value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} /></Field>
        <div className="actions">
          {!isNew && editing && <DeleteButton onDelete={async () => { await remove('bag', editing.id); toast('삭제했어요'); onClose(); }} />}
          <button type="submit" className="btn-primary grow">저장</button>
        </div>
      </form>
    </Sheet>
  );
}
