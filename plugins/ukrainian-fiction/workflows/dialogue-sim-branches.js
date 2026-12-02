export const meta = {
  name: 'dialogue-sim-branches',
  description: 'Скіл dialogue пакета ukrainian-fiction, режим «варіації»: гілки діалогу паралельно, режисер після кожного ходу вибирає подію з переліку автора, перевірка знань після гілки',
  phases: [{ title: 'Гілки' }, { title: 'Перевірка знань' }],
}

// args (збирає оркестратор із брифу, skills/dialogue/templates/scene-brief.md):
// {
//   goal: 'мета сцени, одне речення',
//   situation: 'місце, обставини, хто присутній',
//   participants: ['Ім'я1', 'Ім'я2'],          // 2–3 персонажі; порядок ходів — по колу
//   packs: { 'Ім'я1': 'пакет: голос, стан, знання, прихована мета, тиск, словник', ... },
//   knowledge: 'стан знань кожного учасника на момент історії (shared/templates/knowledge-state.md), текстом',
//   facts: 'факти сцени з брифу: де лежать речі, хто де стоїть, що видно й чути', // бачать режисер і контролер знань
//   events: [                                   // перелік «Що може статися» з брифу; бачать режисер і контролер знань
//     { all: 'що бачать і чують усі присутні', only: { who: 'Ім'я1', text: 'що чує чи бачить лише він' } }, // only — необов'язково
//   ],
//   maxTurns: 16,                               // жорстка межа ходів
//   directorSeesGoals: false,                   // так вирішує автор (skills/dialogue/SKILL.md, розд. 1)
//   branches: [                                 // гілки відрізняються одним параметром
//     { id: 'Г1', label: 'значення параметра', starter: 'Ім'я1', packs: { 'Ім'я2': 'пакет цієї гілки' } },
//     ...
//   ]
// }
//
// Режисер не пише вказівок: він повертає ДАЛІ, номер події з переліку чи КІНЕЦЬ.
// Текст події скрипт бере з брифу й сам розсилає: частину `all` — усім героям,
// частину `only` — лише названому. Кожна подія — один раз; подію, на яку
// до межі ходів відповісти встигне не кожен герой, скрипт не приймає.
// Контролер знань отримує і стан знань, і пакети героїв (рядки «Тиск» теж знання).

const LINE = {
  type: 'object',
  properties: {
    line: { type: 'string', description: 'репліка персонажа' },
    action: { type: 'string', description: 'одна коротка дія або «—»' },
  },
  required: ['line', 'action'],
}
const DECISION = {
  type: 'object',
  properties: {
    decision: { type: 'string', enum: ['ДАЛІ', 'ПОДІЯ', 'КІНЕЦЬ'] },
    event: { type: 'integer', description: 'номер події з переліку для ПОДІЯ; інакше 0' },
    text: { type: 'string', description: 'одним реченням: що в протоколі дало привід; для КІНЕЦЬ — мету досягнуто / не досягнуто і чому' },
  },
  required: ['decision', 'event', 'text'],
}

const S = args
const MAX = S.maxTurns || 16
const EVENTS = Array.isArray(S.events) ? S.events : []

function eventsText(used) {
  if (!EVENTS.length) return 'переліку немає — рішення лише ДАЛІ чи КІНЕЦЬ'
  return EVENTS.map((e, i) => `${i + 1}. ${e.all}${e.only ? ` (лише ${e.only.who}: ${e.only.text})` : ''}${used.has(i + 1) ? ' — ВИКОРИСТАНО' : ''}`).join('\n')
}

function protoText(proto) {
  if (!proto.length) return '(порожній, ти починаєш розмову)'
  return proto.map(p => p.kind === 'line'
    ? `${p.turn}. ${p.who.toUpperCase()}: ${p.line}\n   (${p.action})`
    : `   [Подія, ${p.to}: ${p.text}]`).join('\n')
}

async function runBranch(br) {
  const packs = { ...S.packs, ...(br.packs || {}) }
  const order = S.participants
  let idx = Math.max(0, order.indexOf(br.starter || order[0]))
  const proto = []
  const pending = {}
  const used = new Set()
  let end = null
  for (let t = 1; t <= MAX; t++) {
    const who = order[idx % order.length]
    idx++
    const dir = pending[who] || '—'
    delete pending[who]
    const r = await agent(
      `ПАКЕТ ПЕРСОНАЖА: ${who}\n${packs[who]}\n\nСИТУАЦІЯ: ${S.situation}${S.facts ? `\n\nФАКТИ СЦЕНИ (що видно й чути; дії їм не суперечать):\n${S.facts}` : ''}\n\nПРОТОКОЛ ДОСІ:\n${protoText(proto.filter(p => p.kind === 'line'))}\n\nВКАЗІВКА РЕЖИСЕРА: ${dir}\n\nПоверни репліку в полі line, дію в полі action.`,
      { agentType: 'ukrainian-fiction:dialogue-character', schema: LINE, label: `${br.id}: ${who}, хід ${t}`, phase: 'Гілки' })
    if (!r) { end = `хід ${t} не повернувся`; break }
    proto.push({ kind: 'line', turn: t, who, line: r.line, action: r.action })
    log(`${br.id} · хід ${t} · ${who}`)
    const goals = S.directorSeesGoals ? `\n\nПРИХОВАНІ МЕТИ (вибір події їх не розкриває):\n${order.map(n => `${n}: ${packs[n]}`).join('\n')}` : ''
    const facts = (S.facts ? `\n\nФАКТИ СЦЕНИ:\n${S.facts}` : '')
      + `\n\nЩО МОЖЕ СТАТИСЯ (номери подій):\n${eventsText(used)}`
    const d = await agent(
      `МЕТА СЦЕНИ: ${S.goal}\n\nСИТУАЦІЯ: ${S.situation}${facts}${goals}\n\nПРОТОКОЛ ДОСІ:\n${protoText(proto)}\n\nХІД: ${t} з ${MAX}${t === MAX ? '. Це останній хід: рішення — лише КІНЕЦЬ.' : `, лишилось ходів: ${MAX - t}.${MAX - t < order.length ? ' Подій більше не приймають: не кожен герой встигне на неї відповісти.' : ''}`}\n\nПоверни рішення в полях decision, event, text.`,
      { agentType: 'ukrainian-fiction:dialogue-director', schema: DECISION, label: `${br.id}: режисер після ходу ${t}`, phase: 'Гілки' })
    if (!d) continue
    if (d.decision === 'КІНЕЦЬ' && t < MAX && /меж|практично|майже/i.test(d.text || '')) { log(`${br.id} · хід ${t} · КІНЕЦЬ «${d.text}» до межі — не прийнято`); continue }
    if (d.decision === 'КІНЕЦЬ') { end = d.text; break }
    if (d.decision === 'ПОДІЯ' && MAX - t < order.length) { log(`${br.id} · хід ${t} · подія ${d.event} не прийнята: до межі менше ходів, ніж героїв`); continue }
    if (d.decision === 'ПОДІЯ') {
      const n = Number(d.event)
      const e = EVENTS[n - 1]
      if (!e || used.has(n)) { log(`${br.id} · хід ${t} · подія ${n} не прийнята (немає чи вже була)`); continue }
      used.add(n)
      const add = (name, text) => { pending[name] = pending[name] ? `${pending[name]} ${text}` : text }
      for (const name of order) add(name, e.all)
      proto.push({ kind: 'direction', to: 'усім', text: `${n}. ${e.all}` })
      if (e.only && packs[e.only.who]) {
        add(e.only.who, e.only.text)
        proto.push({ kind: 'direction', to: `лише ${e.only.who}`, text: `${n}. ${e.only.text}` })
      }
    }
  }
  return { id: br.id, label: br.label, end: end || 'межу ходів досягнуто', protocol: proto, packs }
}

async function checkBranch(res) {
  if (!res) return null
  const check = await agent(
    `ПРОТОКОЛ ГІЛКИ ${res.id} (${res.label}):\n${protoText(res.protocol)}\n\nСТАН ЗНАНЬ:\n${S.knowledge || '(окремо не задано — див. пакети героїв)'}\n\nПАКЕТИ ГЕРОЇВ (голос, знання, тиск: що на героя тисне, він теж знає; прихована мета — для звірки поведінки):\n${Object.entries(res.packs).map(([n, p]) => `${n}: ${p}`).join('\n\n')}\n\nЩО БАЧИВ РЕЖИСЕР:\nМЕТА СЦЕНИ: ${S.goal}\nСИТУАЦІЯ: ${S.situation}\nФАКТИ СЦЕНИ: ${S.facts || '(не задано)'}\nЩО МОЖЕ СТАТИСЯ:\n${eventsText(new Set())}\n\nПодії в протоколі — тексти автора, які скрипт розіслав сам: частину «усім» отримали всі, частину «лише …» — лише названий. Перевір, чи герой не відповідає на частину «лише …», якої не отримав.`,
    { agentType: 'ukrainian-fiction:dialogue-knowledge-checker', label: `${res.id}: перевірка знань`, phase: 'Перевірка знань' })
  return { ...res, knowledgeCheck: check }
}

const results = await pipeline(S.branches, runBranch, checkBranch)
return results.filter(Boolean).map(r => ({
  id: r.id, label: r.label, end: r.end,
  protocol: protoText(r.protocol),
  knowledgeCheck: r.knowledgeCheck,
}))
