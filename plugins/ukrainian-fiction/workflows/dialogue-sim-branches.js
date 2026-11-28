export const meta = {
  name: 'dialogue-sim-branches',
  description: 'Скіл dialogue пакета ukrainian-fiction, режим «варіації»: гілки діалогу паралельно, режисер після кожного ходу, перевірка знань героїв і вказівок режисера після гілки',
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
//   events: 'перелік «Що може статися» з брифу: події, які автор допускає', // бачать режисер і контролер знань
//   maxTurns: 16,                               // жорстка межа ходів
//   directorSeesGoals: false,                   // так вирішує автор (skills/dialogue/SKILL.md, розд. 1)
//   branches: [                                 // гілки відрізняються одним параметром
//     { id: 'Г1', label: 'значення параметра', starter: 'Ім'я1', packs: { 'Ім'я2': 'пакет цієї гілки' } },
//     ...
//   ]
// }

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
    decision: { type: 'string', enum: ['ДАЛІ', 'ВКАЗІВКА', 'КІНЕЦЬ'] },
    to: { type: 'string', description: "ім'я персонажа; «усім» — подія, яку бачать чи чують усі присутні; або «—»" },
    text: { type: 'string', description: 'вказівка одним реченням; для КІНЕЦЬ — мету досягнуто / не досягнуто і чому; або «—»' },
  },
  required: ['decision', 'to', 'text'],
}

const S = args
const MAX = S.maxTurns || 16

function protoText(proto) {
  if (!proto.length) return '(порожній, ти починаєш розмову)'
  return proto.map(p => p.kind === 'line'
    ? `${p.turn}. ${p.who.toUpperCase()}: ${p.line}\n   (${p.action})`
    : `   [Вказівка режисера, ${p.to}: ${p.text}]`).join('\n')
}

async function runBranch(br) {
  const packs = { ...S.packs, ...(br.packs || {}) }
  const order = S.participants
  let idx = Math.max(0, order.indexOf(br.starter || order[0]))
  const proto = []
  const pending = {}
  let end = null
  for (let t = 1; t <= MAX; t++) {
    const who = order[idx % order.length]
    idx++
    const dir = pending[who] || '—'
    delete pending[who]
    const r = await agent(
      `ПАКЕТ ПЕРСОНАЖА: ${who}\n${packs[who]}\n\nСИТУАЦІЯ: ${S.situation}\n\nПРОТОКОЛ ДОСІ:\n${protoText(proto.filter(p => p.kind === 'line'))}\n\nВКАЗІВКА РЕЖИСЕРА: ${dir}\n\nПоверни репліку в полі line, дію в полі action.`,
      { agentType: 'ukrainian-fiction:dialogue-character', schema: LINE, label: `${br.id}: ${who}, хід ${t}`, phase: 'Гілки' })
    if (!r) { end = `хід ${t} не повернувся`; break }
    proto.push({ kind: 'line', turn: t, who, line: r.line, action: r.action })
    log(`${br.id} · хід ${t} · ${who}`)
    const goals = S.directorSeesGoals ? `\n\nПРИХОВАНІ МЕТИ (не розкривай у вказівках):\n${order.map(n => `${n}: ${packs[n]}`).join('\n')}` : ''
    const facts = (S.facts ? `\n\nФАКТИ СЦЕНИ (вказівка не може їм суперечити):\n${S.facts}` : '')
      + (S.events ? `\n\nЩО МОЖЕ СТАТИСЯ (події лише звідси):\n${S.events}` : '\n\nЩО МОЖЕ СТАТИСЯ: переліку немає — подія лише з ситуації і фактів сцени.')
    const d = await agent(
      `МЕТА СЦЕНИ: ${S.goal}\n\nСИТУАЦІЯ: ${S.situation}${facts}${goals}\n\nПРОТОКОЛ ДОСІ:\n${protoText(proto)}\n\nХІД: ${t} з ${MAX}${t === MAX ? '. Це останній хід: рішення — лише КІНЕЦЬ.' : `, лишилось ходів: ${MAX - t}. Вказівка діє з наступного ходу названого персонажа. Подію, яку бачать чи чують усі присутні, адресуй «усім»: її отримає кожен персонаж на своєму наступному ході.`}\n\nПоверни рішення в полях decision, to, text.`,
      { agentType: 'ukrainian-fiction:dialogue-director', schema: DECISION, label: `${br.id}: режисер після ходу ${t}`, phase: 'Гілки' })
    if (!d) continue
    if (d.decision === 'КІНЕЦЬ' && t < MAX && /меж/i.test(d.text || '')) { log(`${br.id} · хід ${t} · КІНЕЦЬ «межа» до межі — не прийнято`); continue }
    if (d.decision === 'КІНЕЦЬ') { end = d.text; break }
    if (d.decision === 'ВКАЗІВКА' && t < MAX) {
      const all = /^усім/i.test((d.to || '').trim())
      const targets = all ? order : (packs[d.to] ? [d.to] : [])
      for (const n of targets) pending[n] = pending[n] ? `${pending[n]} ${d.text}` : d.text
      if (targets.length) proto.push({ kind: 'direction', to: all ? 'усім' : d.to, text: d.text })
    }
  }
  return { id: br.id, label: br.label, end: end || 'межу ходів досягнуто', protocol: proto, packs }
}

async function checkBranch(res) {
  if (!res) return null
  const check = await agent(
    `ПРОТОКОЛ ГІЛКИ ${res.id} (${res.label}):\n${protoText(res.protocol)}\n\nСТАН ЗНАНЬ:\n${S.knowledge || Object.entries(res.packs).map(([n, p]) => `${n}: ${p}`).join('\n\n')}\n\nЩО БАЧИВ РЕЖИСЕР (з цим звір його вказівки):\nМЕТА СЦЕНИ: ${S.goal}\nСИТУАЦІЯ: ${S.situation}\nФАКТИ СЦЕНИ: ${S.facts || '(не задано)'}\nЩО МОЖЕ СТАТИСЯ: ${S.events || '(переліку немає)'}`,
    { agentType: 'ukrainian-fiction:dialogue-knowledge-checker', label: `${res.id}: перевірка знань`, phase: 'Перевірка знань' })
  return { ...res, knowledgeCheck: check }
}

const results = await pipeline(S.branches, runBranch, checkBranch)
return results.filter(Boolean).map(r => ({
  id: r.id, label: r.label, end: r.end,
  protocol: protoText(r.protocol),
  knowledgeCheck: r.knowledgeCheck,
}))
