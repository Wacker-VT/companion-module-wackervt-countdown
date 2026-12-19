import type { ModuleInstance } from './main.js'

// Variablen des Moduls werden in Presets mit der Modul-ID angesprochen.
const V = (name: string): string => `$(wackervt-countdown:${name})`

const WHITE = 0xffffff
const BLACK = 0x000000

type Options = Record<string, string | number | boolean>
type Step = { actionId: string; options: Options }
type Feedback = { feedbackId: string; options: Options; style?: { bgcolor?: number; color?: number } }

type Size = '14' | '18' | '24' | '30' | '44'

// Feste Schriftgrößen statt "auto": so brechen Wörter nicht mitten im Wort um.
// Bei 72 px Tastenbreite passen ca. 10 Zeichen (14), 7 (18), 5 (24), 4 (30), 3 (44) pro Zeile.
function button(name: string, text: string, down: Step[], feedbacks: Feedback[] = [], bgcolor = BLACK, color = WHITE, size: Size = '18') {
	return {
		type: 'simple' as const,
		name,
		style: { text, size, color, bgcolor },
		steps: [{ down, up: [] }],
		feedbacks,
	}
}

const step = (actionId: string, options: Options = {}): Step => ({ actionId, options })
const fb = (feedbackId: string, options: Options, style: { bgcolor?: number; color?: number }): Feedback => ({ feedbackId, options, style })

const stateFb = (state: string, bgcolor: number, color = WHITE): Feedback => fb('state_is', { state }, { bgcolor, color })
// Zustandsfarben fest im Preset eingetragen (in Companion pro Taste änderbar)
const stateColourFb = (): Feedback => ({
	feedbackId: 'state_colour',
	options: { running: 0x007a1f, paused: 0xe08a00, stopped: 0x000000, expired: 0xc40000 },
})
const displayFb = (mode: string): Feedback => fb('display_is', { mode }, { bgcolor: 0x0b5cad, color: WHITE })

export function registerPresets(self: ModuleInstance): void {
	const presets: Record<string, ReturnType<typeof button>> = {}

	// ---------------------------------------------------------------- Timer
	// Die Farbe richtet sich nach dem Zustand (Feedback "Colour by state"): grün = läuft, orange = Pause,
	// schwarz = gestoppt, rot = abgelaufen. Die Farben lassen sich im Feedback der Taste ändern.
	presets['time_display'] = button('Time display (shows what the output shows)', V('shown'), [], [stateColourFb()], BLACK, WHITE, '14')
	presets['time_display_state'] = button('Time display with state', `${V('shown')}\\n${V('state_short')}`, [], [stateColourFb()], BLACK, WHITE, '14')

	// Große Anzeige über mehrere Tasten: Stunden, Minuten, Sekunden und das Vorzeichen
	presets['time_hh'] = button('Hours', V('shown_hours'), [], [stateColourFb()], BLACK, WHITE, '44')
	presets['time_mm'] = button('Minutes', V('shown_minutes'), [], [stateColourFb()], BLACK, WHITE, '44')
	presets['time_ss'] = button('Seconds', V('shown_seconds'), [], [stateColourFb()], BLACK, WHITE, '44')
	presets['time_sign'] = button('Sign (empty or - in overtime)', V('shown_sign'), [], [stateColourFb()], BLACK, WHITE, '44')
	presets['time_sign_plus'] = button('Sign (+ or - in overtime)', V('shown_sign_plus'), [], [stateColourFb()], BLACK, WHITE, '44')

	presets['go'] = button('Start / resume', 'START', [step('go')], [stateFb('PLAYING', 0x007a1f)], BLACK, WHITE, '14')
	presets['pause'] = button('Pause', 'PAUSE', [step('pause')], [stateFb('PAUSED', 0xb36b00)], BLACK, WHITE, '14')
	presets['toggle_pause'] = button('Start / pause', 'START\\nPAUSE', [step('toggle_pause')], [stateFb('PLAYING', 0x007a1f), stateFb('PAUSED', 0xb36b00)], BLACK, WHITE, '14')
	presets['reset'] = button('Reset', 'RESET', [step('reset')], [stateFb('STOPPED', 0x333333)], BLACK, WHITE, '14')

	const durations = [1, 3, 5, 10, 15, 20, 30, 45, 60]
	for (const min of durations) {
		const h = Math.floor(min / 60)
		const text = h > 0 ? `${h}:${String(min % 60).padStart(2, '0')}:00` : `${min}:00`
		presets[`reset_${min}`] = button(`Preset ${min} min`, text, [step('reset_time', { hours: h, minutes: min % 60, seconds: 0 })], [], BLACK, WHITE, h > 0 ? '14' : '18')
	}

	for (const d of [1, 5, 10]) {
		presets[`jog_plus_${d}`] = button(`Add ${d} min`, `+${d}\\nmin`, [step('jog', { minutes: d })], [], 0x003d10, WHITE, '18')
		presets[`jog_minus_${d}`] = button(`Subtract ${d} min`, `-${d}\\nmin`, [step('jog', { minutes: -d })], [], 0x5c0000, WHITE, '18')
	}

	// ---------------------------------------------------------------- Anzeige
	presets['show_timer'] = button('Show timer', 'TIMER', [step('display', { mode: 'TIMER' })], [displayFb('TIMER')], BLACK, WHITE, '14')
	presets['show_clock_digital'] = button(
		'Show digital clock',
		'Clock\\ndigital',
		[step('clock', { style: 'DIGITAL' })],
		[fb('clock_is', { style: 'DIGITAL' }, { bgcolor: 0x0b5cad, color: WHITE })],
		BLACK,
		WHITE,
		'14',
	)
	presets['show_clock_analog'] = button(
		'Show analog clock',
		'Clock\\nanalog',
		[step('clock', { style: 'ANALOG' })],
		[fb('clock_is', { style: 'ANALOG' }, { bgcolor: 0x0b5cad, color: WHITE })],
		BLACK,
		WHITE,
		'14',
	)
	presets['show_black'] = button('Black output', 'BLACK', [step('display', { mode: 'BLACK' })], [displayFb('BLACK')], BLACK, WHITE, '14')
	presets['show_test'] = button('Test pattern', 'TEST', [step('display', { mode: 'TEST' })], [displayFb('TEST')], BLACK, WHITE, '14')
	presets['overlay'] = button('Clock overlay', 'Clock\\noverlay', [step('overlay', { op: 'TOGGLE' })], [fb('overlay_active', {}, { bgcolor: 0x0b5cad, color: WHITE })], BLACK, WHITE, '14')

	// ---------------------------------------------------------------- Nachrichten
	// Text der Taste und gesendeter Text sind getrennt: Taste kurz (Zeilenumbruch nur zwischen Wörtern),
	// gesendet wird der volle Text. Mit dem Feedback-Textfeld färbt sich nur die Taste mit genau diesem Text.
	const subtle = [
		{ label: 'Please\\nwrap up', text: 'Please wrap up' },
		{ label: '5 min\\nleft', text: '5 minutes left' },
		{ label: 'Q & A', text: 'Questions?' },
	]
	subtle.forEach((m, i) => {
		presets[`msg_${i + 1}`] = button(
			`Subtle message ${i + 1}`,
			m.label,
			[step('message', { text: m.text })],
			[fb('message_shown', { kind: 'subtle', text: m.text }, { bgcolor: 0xc47f00, color: BLACK })],
			BLACK,
			WHITE,
			'14',
		)
	})
	const alerts = [
		{ label: 'STOP\\ntime up', text: 'STOP - time is up' },
		{ label: 'Please\\nfinish', text: 'Please finish now' },
	]
	alerts.forEach((m, i) => {
		presets[`alert_${i + 1}`] = button(
			`Prominent alert ${i + 1}`,
			m.label,
			[step('alert', { text: m.text })],
			[fb('message_shown', { kind: 'alert', text: m.text }, { bgcolor: 0xc40000, color: WHITE })],
			BLACK,
			WHITE,
			'14',
		)
	})
	presets['message_clear'] = button('Clear message', 'CLEAR\\nMSG', [step('message_clear')], [fb('message_shown', { kind: 'any', text: '' }, { bgcolor: 0x333333, color: WHITE })], BLACK, WHITE, '14')

	// ---------------------------------------------------------------- Weitere Funktionen
	presets['stopwatch'] = button('Stopwatch', 'STOP-\\nWATCH', [step('stopwatch')], [fb('mode_is', { kind: 'STOPWATCH' }, { bgcolor: 0x0b5cad, color: WHITE })], BLACK, WHITE, '14')
	presets['target'] = button('Count down to 18:30', 'UNTIL\\n18:30', [step('target', { hours: 18, minutes: 30, seconds: 0 })], [], BLACK, WHITE, '14')
	presets['timewarp_show'] = button('Current speed', `SPEED\\n${V('timewarp')}%`, [], [fb('timewarp_active', {}, { bgcolor: 0x7a3db8, color: WHITE })], BLACK, WHITE, '14')
	presets['timewarp_100'] = button('Reset speed', 'Reset\\nspeed', [step('timewarp', { percent: 100 })], [], BLACK, WHITE, '14')
	for (const d of [1, 5, 10]) {
		presets[`timewarp_plus_${d}`] = button(`Speed +${d}%`, `Speed\\n+${d}%`, [step('timewarp_adjust', { delta: d })], [], 0x003d10, WHITE, '14')
		presets[`timewarp_minus_${d}`] = button(`Speed -${d}%`, `Speed\\n-${d}%`, [step('timewarp_adjust', { delta: -d })], [], 0x5c0000, WHITE, '14')
	}
	for (let n = 1; n <= 6; n++) {
		presets[`preset_${n}`] = button(`App preset ${n}`, `Preset\\n${n}`, [step('preset', { number: n })], [], BLACK, WHITE, '14')
	}

	const group = (id: string, name: string, keys: string[]) => ({ id, type: 'simple' as const, name, presets: keys.filter((k) => k in presets) })

	const structure = [
		{
			id: 'timer',
			name: 'Timer',
			definitions: [
				group('display', 'Time display', ['time_display', 'time_display_state']),
				group('big_display', 'Large time display (HH / MM / SS / sign on separate buttons)', ['time_hh', 'time_mm', 'time_ss', 'time_sign', 'time_sign_plus']),
				group('transport', 'Start / pause / reset', ['go', 'pause', 'toggle_pause', 'reset']),
				group('durations', 'Time presets (set duration)', [...durations.map((m) => `reset_${m}`), 'target']),
				group('adjust', 'Adjust time', ['jog_plus_1', 'jog_plus_5', 'jog_plus_10', 'jog_minus_1', 'jog_minus_5', 'jog_minus_10']),
			],
		},
		{
			id: 'display_section',
			name: 'Display',
			definitions: [group('modes', 'Display and mode', ['show_timer', 'show_clock_digital', 'show_clock_analog', 'show_black', 'show_test', 'overlay', 'stopwatch'])],
		},
		{
			id: 'messages',
			name: 'Messages',
			definitions: [
				group('subtle', 'Subtle messages (edit the text in the button)', ['msg_1', 'msg_2', 'msg_3']),
				group('alerts', 'Prominent alerts (edit the text in the button)', ['alert_1', 'alert_2']),
				group('clear', 'Clear', ['message_clear']),
			],
		},
		{
			id: 'timewarp_section',
			name: 'Timewarp',
			definitions: [
				group('speed_show', 'Current speed', ['timewarp_show', 'timewarp_100']),
				group('speed_adjust', 'Change speed', ['timewarp_plus_1', 'timewarp_plus_5', 'timewarp_plus_10', 'timewarp_minus_1', 'timewarp_minus_5', 'timewarp_minus_10']),
			],
		},
		{
			id: 'more',
			name: 'More functions',
			definitions: [
				group('app_presets', 'Presets of the timer application', [1, 2, 3, 4, 5, 6].map((n) => `preset_${n}`)),
			],
		},
	]

	self.setPresetDefinitions(structure, presets)
}
