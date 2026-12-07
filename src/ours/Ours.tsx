import { useEffect, useRef, useState } from 'react';
import rawContent from '../../content/advent.json';
import { letterTitle, parseContent } from '../content/model';
import { Music } from '../components/Music';
import { BakerySounds } from './sounds';
import './ours.css';

const { letters } = parseContent(rawContent);
const art = '/assets/ours/';
const key = 'dasha:ours-preview:v1';
type Mark = 'read' | 'unwrapped';
type Marks = Record<string, Mark>;
type Scene = 'door' | 'enter' | 'counter' | 'case' | 'reveal' | 'letter';

function loadMarks(): Marks {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    return Object.fromEntries(letters.filter(({ id }) => saved?.[id] === 'read' || saved?.[id] === 'unwrapped')
      .map(({ id }) => [id, saved[id]]));
  } catch { return {}; }
}

const creamOutline = 'M50 4 C64 7 70 -2 78 2 S79 13 89 9 Q99 4 96 16 C92 27 103 29 99 40 S94 54 98 62 Q104 74 94 78 C87 80 96 93 90 95 S84 78 78 88 Q72 98 61 94 C51 89 37 102 30 96 S28 86 23 90 C17 93 21 101 16 99 S15 84 9 84 Q1 84 4 72 C8 61 -2 59 2 47 S8 31 4 24 Q-2 12 9 15 C21 20 12 5 21 4 S34 11 39 5 Q42 1 50 4Z';

function Cream() {
  return <svg className="ours-cream" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="vanilla" x2=".28" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#fffdf3"/><stop offset=".76" stopColor="#fff2d6"/><stop offset="1" stopColor="#ffd69d"/></linearGradient></defs>
    <path d={creamOutline} fill="url(#vanilla)" stroke="#93634c" strokeWidth=".45"/>
    <path d="M7 25Q3 18 10 18M81 10Q85 13 90 11M5 69Q6 75 9 76M88 87L90 91" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinecap="round"/>
  </svg>;
}

function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

export default function Ours() {
  const [scene, setScene] = useState<Scene>('door');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(0);
  const [marks, setMarks] = useState(loadMarks);
  const [saveError, setSaveError] = useState(false);
  const [sounds] = useState(() => new BakerySounds());
  useEffect(() => {
    const hidden = () => { if (document.hidden) sounds.stop(); };
    document.addEventListener('visibilitychange', hidden);
    return () => { document.removeEventListener('visibilitychange', hidden); sounds.close(); };
  }, [sounds]);
  const heading = useRef<HTMLHeadingElement>(null);
  const startX = useRef<number | null>(null);
  const letter = letters[selected];
  const pages = Math.ceil(letters.length / 2);
  const bun = (i: number) => art + 'bun-' + Number(letters[i].id.slice(-2)) + '.webp';

  useEffect(() => {
    document.title = 'Ours · Адвент для Даши';
    for (const file of ['counter.webp','kiss.webp','bun-1.webp','bun-2.webp']) new Image().src = art + file;
  }, []);
  useEffect(() => {
    if (scene === 'enter' || scene === 'reveal') {
      const timer = window.setTimeout(() => setScene(scene === 'enter' ? 'counter' : 'letter'), reduced() ? 30 : scene === 'enter' ? 840 : 2330);
      return () => clearTimeout(timer);
    }
    heading.current?.focus({preventScroll:true});
  }, [scene]);
  useEffect(() => {
    if (scene === 'letter') setMarks(old => old[letter.id] ? old : {...old, [letter.id]: 'read'});
  }, [scene, letter.id]);
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(marks)); } catch { setSaveError(true); }
  }, [marks]);

  function turn(delta: number) { setPage(previous => Math.min(pages-1, Math.max(0, previous+delta))); }
  const inShop = scene === 'counter' || scene === 'enter';
  const shelves = scene === 'case';
  const reading = scene === 'letter';
  const sequence = scene === 'reveal' || reading;
  const title = scene === 'door' ? 'Пекарня Ours' : inShop ? 'Ха Джин и Гон У' : shelves ? 'Витрина Ours' : letterTitle(letter);

  return <main className="ours-world">
    <section className={'ours-screen ours-'+scene} aria-label="Пекарня Ours">
      <h1 className="visually-hidden" ref={heading} tabIndex={-1}>{title}</h1>
      <div className="ours-scenery" aria-hidden="true"/>
      {(scene === 'door' || scene === 'enter') && <div className="ours-street" aria-hidden="true"><div className="ours-doorway"/><div className="ours-doorleaf"/></div>}
      {scene === 'door' && <button className="ours-hot door-hot" onClick={()=>{void sounds.play('bell');setScene('enter');}}><span>Открыть дверь</span></button>}
      {scene === 'counter' && <>
        <p className="ours-bubble">Даша, какую тебе оставить?</p>
        <button className="ours-hot counter-hot" onClick={()=>setScene('case')}><span>Посмотреть витрину</span></button>
      </>}
      {shelves && <div className="ours-display" onTouchStart={e=>{startX.current=e.touches[0].clientX;}} onTouchEnd={e=>{
        if(startX.current !== null){const dx=e.changedTouches[0].clientX-startX.current;if(Math.abs(dx)>55)turn(dx<0?1:-1);} startX.current=null;
      }}>
        <button className="ours-back" onClick={()=>setScene('counter')}>‹ К пекарям</button>
        <div className="ours-tray" key={page}>
          {letters.slice(page*2,page*2+2).map((item,slot)=><button key={item.id} className="ours-choice" onClick={()=>{setSelected(page*2+slot);
              void sounds.play('cream', reduced() ? 0 : 1.54);
              setScene('reveal');}}>
            <img src={bun(page*2+slot)} alt=""/>
            <span className="ours-placard">{letterTitle(item)}{marks[item.id] && <small>{marks[item.id] === 'unwrapped' ? 'Распаковано' : 'Прочитано'}</small>}</span>
          </button>)}
        </div>
        <nav className="ours-pager" aria-label="Полки витрины"><button disabled={page===0} aria-label="Предыдущая полка" onClick={()=>turn(-1)}>‹</button><span aria-live="polite">Полка {page+1} из {pages}</span><button disabled={page===pages-1} aria-label="Следующая полка" onClick={()=>turn(1)}>›</button></nav>
      </div>}
      {sequence && <div className="ours-sequence">
        <div className="ours-macro"><img src={bun(selected)} alt=""/><div className="ours-forceps"/><i className="ours-bead"/></div>
        <img className="ours-wink" src={art+'kiss.webp'} alt="Ха Джин посылает воздушный поцелуй"/>
        <div className="ours-jet" aria-hidden="true"/>
        <div className="ours-reading" inert={!reading} aria-hidden={!reading}>
          <button className="ours-back" onClick={()=>setScene('case')}>‹ К витрине</button>
          <article className="ours-message"><Cream/><div className="ours-copy">
            {letter.salutation && <p>{letter.salutation}</p>}
            {letter.paragraphs.map(p=><p key={p}>{p}</p>)}
            <p className="ours-signature">{letter.signature.join(' ')}</p>
            <p className="ours-package">{letter.pickupNote}</p>
          </div></article>
          <button className="ours-wrap" aria-pressed={marks[letter.id]==='unwrapped'} onClick={()=>setMarks(old=>({...old,[letter.id]:old[letter.id]==='unwrapped'?'read':'unwrapped'}))}>{marks[letter.id]==='unwrapped'?'✓ Распаковано · отменить':'Я распаковала подарок'}</button>
        </div>
      </div>}
      <Music track="/audio/ours-after-snow.m4a" hidden={scene==='reveal'||scene==='enter'}/>
      {saveError && <p className="ours-save" role="status">Отметки сохраняются только до закрытия страницы.</p>}
    </section>
  </main>;
}
