/*
 * Protokoll-Schicht für den Wacker-VT Countdown Timer.
 *
 * Diese Datei kennt Companion nicht und ist deshalb einzeln testbar.
 *
 * Gesprochen wird das TCP-Fernsteuerprotokoll des Wacker-VT Countdown (ASCII, Zeilenende CRLF):
 * Grundbefehle:
 *   GO, PAUSE, TOGGLEPAUSE, RESET [zeit], JOG min, DISPLAY modus, MESSAGE "text", MESSAGE CLEAR,
 *   UPDATES ON, UPDATEMODE 1|2, VERSION
 * Weitere Befehle:
 *   ALERT "text", STOPWATCH, TIMEWARP prozent, TARGET hh:mm[:ss], DISPLAY ANALOG|DIGITAL,
 *   OVERLAY ON|OFF|TOGGLE, PRESET n, UPDATEMODE 3
 */

export type PlayState = 'PLAYING' | 'PAUSED' | 'STOPPED'
export type DisplayMode = 'TIMER' | 'CLOCK' | 'BLACK' | 'TEST'
export type ClockStyle = 'DIGITAL' | 'ANALOG'
export type TimerKind = 'COUNTDOWN' | 'STOPWATCH'
export type UpdateMode = 1 | 2 | 3

export interface TimerState {
	/** Restzeit in Sekunden; negativ = Überzeit */
	secs: number
	state: PlayState
	display: DisplayMode
	/** Es wird irgendeine Nachricht angezeigt (dezent oder prägnant) */
	message?: boolean
	// ---- ab UPDATEMODE 3 (Wacker-VT Countdown) ----
	/** Die Nachricht ist die prägnante (ALERT) */
	alert?: boolean
	clock?: ClockStyle
	kind?: TimerKind
	/** Nullpunkt erreicht (auch wenn die Zeit dort anhält) */
	over?: boolean
	/** Timewarp in Prozent (100 = normal) */
	speed?: number
	/** Uhrzeit-Einblendung aktiv */
	overlay?: boolean
	/** Geladene Dauer in Sekunden */
	duration?: number
	/** Zielzeit (z. B. "18:30") oder leer */
	target?: string
	/** Text der aktuellen Nachricht (dezent oder prägnant), nur wenn das Tool MSGTEXT liefert */
	msgText?: string
	/** Haupttext der Ausgabe (Timer-Text bzw. Uhrzeit), leer bei analoger Uhr/Schwarz/Testbild; nur wenn das Tool SHOWN liefert */
	shown?: string
}

const PLAY_STATES: readonly string[] = ['PLAYING', 'PAUSED', 'STOPPED']
const DISPLAYS: readonly string[] = ['TIMER', 'CLOCK', 'BLACK', 'TEST']

export const pad2 = (n: number): string => String(Math.trunc(Math.abs(n))).padStart(2, '0')

/** "hh:mm:ss" (Stunden beliebig lang) -> Sekunden, sonst null */
export function parseHms(text: string): number | null {
	const m = /^(\d+):(\d{2}):(\d{2})$/.exec(text.trim())
	if (!m) return null
	return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}

/** MSGTEXT ist per encodeURIComponent kodiert; bei kaputter Kodierung den Rohtext nehmen */
function decodeText(raw: string): string {
	try {
		return decodeURIComponent(raw)
	} catch {
		return raw
	}
}

const toBool = (v: string | undefined): boolean | undefined => (v === undefined ? undefined : v.trim().toUpperCase() === 'TRUE')

/**
 * Eine Update-Zeile lesen (Format 1, 2 oder 3).
 *   1: "00:10:00 STOPPED TIMER"
 *   2: "TIME=+00:10:00&STATE=STOPPED&DISPLAY=TIMER&MESSAGE=FALSE"
 *   3: wie 2, plus "&ALERT=..&CLOCK=..&MODE=..&OVER=..&SPEED=..&OVERLAY=..&DURATION=..&TARGET=.."
 * Unbekannte Schlüssel werden ignoriert, damit spätere Erweiterungen nichts kaputt machen.
 */
export function parseUpdateLine(line: string): TimerState | null {
	const l = line.trim()
	if (!l) return null

	if (l.includes('=')) {
		const kv: Record<string, string> = {}
		for (const part of l.split('&')) {
			const i = part.indexOf('=')
			if (i > 0) kv[part.slice(0, i).trim().toUpperCase()] = part.slice(i + 1).trim()
		}
		const time = /^([+-])?(\d+:\d{2}:\d{2})$/.exec(kv['TIME'] ?? '')
		const state = (kv['STATE'] ?? '').toUpperCase()
		const display = (kv['DISPLAY'] ?? '').toUpperCase()
		if (!time || !PLAY_STATES.includes(state) || !DISPLAYS.includes(display)) return null
		const abs = parseHms(time[2] ?? '')
		if (abs === null) return null

		const out: TimerState = {
			secs: time[1] === '-' ? -abs : abs,
			state: state as PlayState,
			display: display as DisplayMode,
			message: toBool(kv['MESSAGE']),
		}
		const alert = toBool(kv['ALERT'])
		if (alert !== undefined) out.alert = alert
		const clock = (kv['CLOCK'] ?? '').toUpperCase()
		if (clock === 'DIGITAL' || clock === 'ANALOG') out.clock = clock
		const kind = (kv['MODE'] ?? '').toUpperCase()
		if (kind === 'COUNTDOWN' || kind === 'STOPWATCH') out.kind = kind
		const over = toBool(kv['OVER'])
		if (over !== undefined) out.over = over
		if (kv['SPEED'] !== undefined && /^\d+(\.\d+)?$/.test(kv['SPEED'])) out.speed = Number(kv['SPEED'])
		const overlay = toBool(kv['OVERLAY'])
		if (overlay !== undefined) out.overlay = overlay
		if (kv['DURATION'] !== undefined) {
			const d = parseHms(kv['DURATION'])
			if (d !== null) out.duration = d
		}
		if (kv['TARGET'] !== undefined) out.target = kv['TARGET']
		if (kv['MSGTEXT'] !== undefined) out.msgText = decodeText(kv['MSGTEXT'])
		if (kv['SHOWN'] !== undefined) out.shown = decodeText(kv['SHOWN'])
		return out
	}

	const m1 = /^(\d+:\d{2}:\d{2})\s+(PLAYING|PAUSED|STOPPED)\s+(TIMER|CLOCK|BLACK|TEST)$/i.exec(l)
	if (m1) {
		const abs = parseHms(m1[1] ?? '')
		if (abs === null) return null
		// Format 1 kennt kein Vorzeichen und keine Nachricht
		return { secs: abs, state: (m1[2] ?? '').toUpperCase() as PlayState, display: (m1[3] ?? '').toUpperCase() as DisplayMode }
	}
	return null
}

// ---------------------------------------------------------------- Zeit-Formate

export function fmtHms(secs: number): string {
	const a = Math.abs(Math.trunc(secs))
	return `${pad2(Math.floor(a / 3600))}:${pad2(Math.floor((a % 3600) / 60))}:${pad2(a % 60)}`
}

/** mm:ss, ab einer Stunde h:mm:ss (wie "Automatisch" im Tool); Überzeit mit "-" */
export function fmtShort(secs: number): string {
	const a = Math.abs(Math.trunc(secs))
	const h = Math.floor(a / 3600)
	const body = h > 0 ? `${h}:${pad2(Math.floor((a % 3600) / 60))}:${pad2(a % 60)}` : `${pad2(Math.floor(a / 60))}:${pad2(a % 60)}`
	return (secs < 0 ? '-' : '') + body
}

// ---------------------------------------------------------------- Befehle

export const MAX_TEXT = 90

/** Text für MESSAGE/ALERT: keine Steuerzeichen/Zeilenumbrüche, höchstens 90 Zeichen */
export function cleanText(text: unknown, max = MAX_TEXT): string {
	return (
		String(text ?? '')
			// eslint-disable-next-line no-control-regex
			.replace(/[\u0000-\u001f\u007f]+/g, ' ')
			.replace(/\s+/g, ' ')
			.trim()
			.slice(0, max)
	)
}

const int = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(Number.isFinite(n) ? n : 0)))

export const Cmd = {
	go: 'GO',
	pause: 'PAUSE',
	togglePause: 'TOGGLEPAUSE',
	reset: 'RESET',
	stopwatch: 'STOPWATCH',
	messageClear: 'MESSAGE CLEAR',
	resetTime: (h: number, m: number, s: number): string => `RESET ${pad2(int(h, 0, 99))}:${pad2(int(m, 0, 59))}:${pad2(int(s, 0, 59))}`,
	jog: (minutes: number): string => `JOG ${Number((Number.isFinite(minutes) ? minutes : 0).toFixed(3))}`,
	display: (mode: DisplayMode): string => `DISPLAY ${mode}`,
	clock: (style: ClockStyle): string => `DISPLAY ${style}`,
	message: (text: unknown): string => {
		const t = cleanText(text)
		return t ? `MESSAGE "${t}"` : 'MESSAGE CLEAR'
	},
	alert: (text: unknown): string => {
		const t = cleanText(text)
		return t ? `ALERT "${t}"` : 'MESSAGE CLEAR'
	},
	timewarp: (percent: number): string => `TIMEWARP ${int(percent, 1, 1000)}`,
	target: (h: number, m: number, s: number): string => `TARGET ${pad2(int(h, 0, 23))}:${pad2(int(m, 0, 59))}:${pad2(int(s, 0, 59))}`,
	overlay: (op: 'ON' | 'OFF' | 'TOGGLE'): string => `OVERLAY ${op}`,
	preset: (n: number): string => `PRESET ${int(n, 1, 99)}`,
} as const

// ---------------------------------------------------------------- Sitzung (Handshake + Zeilenpuffer)

export interface SessionHooks {
	/** Eine Zeile senden (ohne Zeilenende) */
	send: (line: string) => void
	/** Neuer Zustand des Timers */
	onState: (state: TimerState) => void
	/** Handshake fertig; ab jetzt kommen Updates */
	onReady: (info: { version: string; mode: UpdateMode }) => void
}

/**
 * Handshake nach dem Verbinden:
 *   VERSION -> UPDATEMODE 3 (sonst 2, sonst bleibt 1) -> UPDATES ON
 * Danach sind alle eingehenden Zeilen Update-Zeilen (Antworten auf Befehle gibt es im UPDATES-Betrieb nicht).
 */
export class Session {
	mode: UpdateMode = 1
	version = ''
	private hooks: SessionHooks
	private buf = ''
	private updates = false
	private waiter: ((line: string | null) => void) | null = null
	private gen = 0

	constructor(hooks: SessionHooks) {
		this.hooks = hooks
	}

	/** Rohdaten vom Socket */
	feed(chunk: string): void {
		this.buf += chunk
		const parts = this.buf.split(/\r\n|\r|\n/)
		this.buf = parts.pop() ?? ''
		for (const raw of parts) this.handleLine(raw.trim())
	}

	private handleLine(line: string): void {
		if (!line) return
		if (!this.updates) {
			const w = this.waiter
			if (w) {
				this.waiter = null
				w(line)
			}
			return
		}
		const st = parseUpdateLine(line)
		if (st) this.hooks.onState(st)
	}

	private request(cmd: string, timeoutMs = 2000): Promise<string | null> {
		return new Promise((resolve) => {
			const timer = setTimeout(() => {
				if (this.waiter === done) this.waiter = null
				resolve(null)
			}, timeoutMs)
			const done = (line: string | null): void => {
				clearTimeout(timer)
				resolve(line)
			}
			this.waiter = done
			this.hooks.send(cmd)
		})
	}

	async start(): Promise<void> {
		const gen = ++this.gen
		this.updates = false
		this.buf = ''
		this.mode = 1
		this.version = ''

		const v = await this.request('VERSION')
		if (gen !== this.gen) return
		if (v && /^VERSION\s+/i.test(v)) {
			// ab Tool 1.13.0: "VERSION WVT-COUNTDOWN <ver> PROTOCOL 3"; ältere Tools melden eine andere Zeile
			const m = /^VERSION\s+WVT-COUNTDOWN\s+(\S+)/i.exec(v)
			this.version = m ? m[1] : v.replace(/^VERSION\s+/i, '').trim()
		}

		let mode: UpdateMode = 1
		const r3 = await this.request('UPDATEMODE 3')
		if (gen !== this.gen) return
		if (r3 === 'OK') {
			mode = 3
		} else {
			const r2 = await this.request('UPDATEMODE 2')
			if (gen !== this.gen) return
			if (r2 === 'OK') mode = 2
		}

		this.mode = mode
		this.updates = true
		this.hooks.onReady({ version: this.version, mode })
		this.hooks.send('UPDATES ON')
	}

	/** Verbindung weg: alles verwerfen */
	reset(): void {
		this.gen++
		this.updates = false
		this.buf = ''
		const w = this.waiter
		this.waiter = null
		if (w) w(null)
	}
}

// ---------------------------------------------------------------- Was die Ausgabe gerade zeigt

/** Symbol für die analoge Uhr (steht im Vorzeichen-Feld) */
export const SYMBOL_ANALOG = '🕒'
/** Miniatur-Testbild für die Zeit-Tasten: ganze Taste (zwei Zeilen) und je ein Farbfeld für HH / MM / SS */
export const TEST_MINI = '🟥🟨🟩\n🟦🟪⬜'
export const TEST_HH = '🟥'
export const TEST_MM = '🟩'
export const TEST_SS = '🟦'

export interface ShownInfo {
	/** Text für eine einzelne Taste */
	text: string
	hours: string
	minutes: string
	seconds: string
	/** "-" bei negativer Zeit, sonst leer; bei analoger Uhr das Uhr-Symbol */
	sign: string
	/** "+" bei positiver Zeit, "-" bei negativer, bei Uhrzeit leer; bei analoger Uhr das Uhr-Symbol */
	signPlus: string
}

/**
 * Was die Ausgabe zeigt, aufgeteilt für Tasten.
 *  - Timer: Timer-Text (ohne SHOWN: Countdown-Zeit)
 *  - Digitale Uhr: Uhrzeit
 *  - Analoge Uhr: Uhrzeit in den Zeit-Feldern (vom Tool in SHOWN gemeldet), das Uhr-Symbol im Vorzeichen-Feld;
 *    meldet das Tool keine Uhrzeit (Tool vor Nr. 8 der Anweisungsliste), bleiben die Zeit-Felder leer
 *  - Schwarz: alles leer
 *  - Testbild: Miniatur-Testbild (Farbfelder)
 */
export function shownInfo(st: TimerState | undefined): ShownInfo {
	if (!st) return { text: '--:--', hours: '--', minutes: '--', seconds: '--', sign: '', signPlus: '+' }
	if (st.display === 'BLACK') return { text: '', hours: '', minutes: '', seconds: '', sign: '', signPlus: '' }
	if (st.display === 'TEST') return { text: TEST_MINI, hours: TEST_HH, minutes: TEST_MM, seconds: TEST_SS, sign: '', signPlus: '' }

	const isClock = st.display === 'CLOCK'
	const analog = isClock && st.clock === 'ANALOG'
	const text = st.shown ?? (isClock ? '' : fmtShort(st.secs))
	if (analog && !text) return { text: '', hours: '', minutes: '', seconds: '', sign: SYMBOL_ANALOG, signPlus: SYMBOL_ANALOG }
	if (isClock && !text) return { text: 'CLOCK', hours: '', minutes: 'CLOCK', seconds: '', sign: '', signPlus: '' }

	const m = /^(-)?(\d+):(\d{2})(?::(\d{2}))?$/.exec(text)
	if (!m) return { text, hours: '', minutes: text, seconds: '', sign: '', signPlus: '' }
	const neg = m[1] === '-'
	let hours: string, minutes: string, seconds: string
	if (m[4] !== undefined) {
		hours = m[2] ?? ''
		minutes = m[3] ?? ''
		seconds = m[4]
	} else if (isClock) {
		hours = m[2] ?? ''
		minutes = m[3] ?? ''
		seconds = ''
	} else {
		hours = '00'
		minutes = m[2] ?? ''
		seconds = m[3] ?? ''
	}
	if (analog) return { text, hours, minutes, seconds, sign: SYMBOL_ANALOG, signPlus: SYMBOL_ANALOG }
	return { text, hours, minutes, seconds, sign: neg ? '-' : '', signPlus: isClock ? '' : neg ? '-' : '+' }
}

// ---------------------------------------------------------------- Variablen

export type VarValue = string | number | boolean | undefined

/** Werte aller Variablen; ohne Zustand (nicht verbunden) werden Platzhalter geliefert */
export function variableValues(st: TimerState | undefined, extra: { version: string; mode: number }): Record<string, VarValue> {
	if (!st) {
		return {
			connected: false,
			time: '--:--:--',
			time_short: '--:--',
			hours: '--',
			minutes: '--',
			seconds: '--',
			total_seconds: undefined,
			total_minutes: undefined,
			state: 'OFFLINE',
			state_short: 'OFF',
			display: undefined,
			message_active: false,
			alert_active: false,
			clock_style: undefined,
			mode: undefined,
			overtime: false,
			timewarp: undefined,
			overlay: undefined,
			duration: undefined,
			target: undefined,
			message_text: '',
			shown: '--:--',
			shown_hours: '--',
			shown_minutes: '--',
			shown_seconds: '--',
			shown_sign: '',
			shown_sign_plus: '+',
			sign: '',
			sign_plus: '+',
			app_version: undefined,
			update_mode: undefined,
		}
	}
	const a = Math.abs(st.secs)
	const over = st.over ?? st.secs < 0
	const negative = st.secs < 0
	const sh = shownInfo(st)
	return {
		connected: true,
		time: (st.secs < 0 ? '-' : '') + fmtHms(st.secs),
		time_short: fmtShort(st.secs),
		hours: pad2(Math.floor(a / 3600)),
		minutes: pad2(Math.floor((a % 3600) / 60)),
		seconds: pad2(a % 60),
		total_seconds: st.secs,
		total_minutes: Math.floor(a / 60) * (st.secs < 0 ? -1 : 1),
		state: st.state,
		state_short: st.state === 'PLAYING' ? 'RUN' : st.state === 'PAUSED' ? 'PAUSE' : 'STOP',
		display: st.display,
		message_active: !!st.message,
		alert_active: !!st.alert,
		clock_style: st.clock,
		mode: st.kind,
		overtime: st.kind === 'STOPWATCH' ? false : over,
		timewarp: st.speed,
		overlay: st.overlay,
		duration: st.duration === undefined ? undefined : fmtHms(st.duration),
		target: st.target,
		message_text: cleanText(st.msgText ?? '', 200),
		shown: sh.text,
		shown_hours: sh.hours,
		shown_minutes: sh.minutes,
		shown_seconds: sh.seconds,
		shown_sign: sh.sign,
		shown_sign_plus: sh.signPlus,
		sign: negative ? '-' : '',
		sign_plus: negative ? '-' : '+',
		app_version: extra.version || undefined,
		update_mode: extra.mode,
	}
}

// ---------------------------------------------------------------- Feedback-Logik (ohne Companion testbar)

export type MessageKind = 'any' | 'subtle' | 'alert'

/**
 * Passt die aktuelle Nachricht zu Kategorie und (optionalem) Text?
 * Leerer Text = alle Nachrichten der Kategorie. Mit Text muss das Tool MSGTEXT liefern,
 * sonst kann nichts passen. Verglichen wird auf die 90 Zeichen, die per TCP möglich sind.
 */
export function messageMatches(st: TimerState | undefined, kind: MessageKind, text: unknown): boolean {
	if (!st) return false
	const shown = !!st.message || !!st.alert
	let ok: boolean
	switch (kind) {
		case 'alert':
			ok = !!st.alert
			break
		case 'subtle':
			ok = !!st.message && !st.alert
			break
		default:
			ok = shown
	}
	if (!ok) return false
	const wanted = cleanText(text)
	if (!wanted) return true
	if (st.msgText === undefined) return false
	return cleanText(st.msgText) === wanted
}

export type StateColourKey = 'running' | 'paused' | 'stopped' | 'expired'

/** Welche der vier Zustandsfarben gilt? Abgelaufen (Überzeit) hat Vorrang. */
export function stateColourKey(st: TimerState | undefined): StateColourKey | undefined {
	if (!st) return undefined
	if (st.kind !== 'STOPWATCH' && (st.over ?? st.secs < 0)) return 'expired'
	if (st.state === 'PLAYING') return 'running'
	if (st.state === 'PAUSED') return 'paused'
	return 'stopped'
}

/** Gut lesbare Textfarbe (weiß oder schwarz) zu einer Hintergrundfarbe 0xRRGGBB */
export function readableText(bg: number): number {
	const r = (bg >> 16) & 255
	const g = (bg >> 8) & 255
	const b = bg & 255
	return 0.299 * r + 0.587 * g + 0.114 * b > 140 ? 0x000000 : 0xffffff
}
