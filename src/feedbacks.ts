import type { ModuleInstance } from './main.js'
import { messageMatches, readableText, stateColourKey, type MessageKind } from './protocol.js'

const num = (v: unknown, fallback = 0): number => {
	const n = Number(v)
	return Number.isFinite(n) ? n : fallback
}

export function registerFeedbacks(self: ModuleInstance): void {
	self.setFeedbackDefinitions({
		state_colour: {
			type: 'advanced',
			name: 'Timer: Colour by state',
			description: 'Sets the button colour by timer state: running, paused, stopped or expired (overtime wins over the other states)',
			options: [
				{ type: 'colorpicker', id: 'running', label: 'Running', default: 0x007a1f },
				{ type: 'colorpicker', id: 'paused', label: 'Paused', default: 0xe08a00 },
				{ type: 'colorpicker', id: 'stopped', label: 'Stopped', default: 0x000000 },
				{ type: 'colorpicker', id: 'expired', label: 'Expired (overtime)', default: 0xc40000 },
			],
			callback: (feedback) => {
				// Schwarze Ausgabe / Testbild: Taste nicht nach Timer-Zustand färben, sondern wie die Ausgabe
				if (self.timer?.display === 'BLACK') return { bgcolor: 0x000000, color: 0xffffff }
				if (self.timer?.display === 'TEST') return { bgcolor: 0x1a1a1a, color: 0xffffff }
				const key = stateColourKey(self.timer)
				if (!key) return {}
				const bg = num(feedback.options[key], 0)
				return { bgcolor: bg, color: readableText(bg) }
			},
		},
		state_is: {
			type: 'boolean',
			name: 'Timer: Play state is',
			description: 'True while the timer is playing / paused / stopped',
			defaultStyle: { bgcolor: 0x007a1f, color: 0xffffff },
			options: [
				{
					type: 'dropdown',
					id: 'state',
					label: 'State',
					default: 'PLAYING',
					choices: [
						{ id: 'PLAYING', label: 'Playing' },
						{ id: 'PAUSED', label: 'Paused' },
						{ id: 'STOPPED', label: 'Stopped' },
					],
					disableAutoExpression: true,
				},
			],
			callback: (feedback) => self.timer?.state === String(feedback.options.state),
		},
		remaining_below: {
			type: 'boolean',
			name: 'Timer: Remaining time at or below',
			description: 'True when a countdown has this many seconds or less left (not in overtime, not in stopwatch mode)',
			defaultStyle: { bgcolor: 0xb36b00, color: 0xffffff },
			options: [
				{ type: 'number', id: 'seconds', label: 'Seconds', default: 300, min: 1, max: 359999 },
				{ type: 'checkbox', id: 'running_only', label: 'Only while the timer is running', default: true },
			],
			callback: (feedback) => {
				const t = self.timer
				if (!t || t.kind === 'STOPWATCH' || t.over || t.secs < 0) return false
				if (feedback.options.running_only && t.state !== 'PLAYING') return false
				return t.secs <= num(feedback.options.seconds, 300)
			},
		},
		overtime: {
			type: 'boolean',
			name: 'Timer: Time is up (overtime)',
			description: 'True when the countdown has reached zero',
			defaultStyle: { bgcolor: 0xc40000, color: 0xffffff },
			options: [],
			callback: () => {
				const t = self.timer
				if (!t || t.kind === 'STOPWATCH') return false
				return t.over ?? t.secs < 0
			},
		},
		display_is: {
			type: 'boolean',
			name: 'Display: Mode is',
			defaultStyle: { bgcolor: 0x0b5cad, color: 0xffffff },
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Display mode',
					default: 'TIMER',
					choices: [
						{ id: 'TIMER', label: 'Timer' },
						{ id: 'CLOCK', label: 'Clock only' },
						{ id: 'BLACK', label: 'Black' },
						{ id: 'TEST', label: 'Test pattern' },
					],
					disableAutoExpression: true,
				},
			],
			callback: (feedback) => self.timer?.display === String(feedback.options.mode),
		},
		clock_is: {
			type: 'boolean',
			name: 'Display: Clock is shown as',
			description: 'True while the clock is shown as digital / analog clock (needs UPDATEMODE 3 of the Wacker-VT Countdown)',
			defaultStyle: { bgcolor: 0x0b5cad, color: 0xffffff },
			options: [
				{
					type: 'dropdown',
					id: 'style',
					label: 'Clock style',
					default: 'DIGITAL',
					choices: [
						{ id: 'DIGITAL', label: 'Digital' },
						{ id: 'ANALOG', label: 'Analog' },
					],
					disableAutoExpression: true,
				},
			],
			callback: (feedback) => {
				const t = self.timer
				return !!t && t.display === 'CLOCK' && t.clock === String(feedback.options.style)
			},
		},
		overlay_active: {
			type: 'boolean',
			name: 'Display: Clock overlay is on',
			description: 'Needs UPDATEMODE 3 of the Wacker-VT Countdown',
			defaultStyle: { bgcolor: 0x0b5cad, color: 0xffffff },
			options: [],
			callback: () => self.timer?.overlay === true,
		},
		message_shown: {
			type: 'boolean',
			name: 'Message: A message is shown',
			description:
				'Subtle message and alert can be told apart with the Wacker-VT Countdown (needs UPDATEMODE 3). With an exact text only the button with that text lights up - this needs a timer version that sends MSGTEXT.',
			defaultStyle: { bgcolor: 0xc47f00, color: 0x000000 },
			options: [
				{
					type: 'dropdown',
					id: 'kind',
					label: 'Message',
					default: 'any',
					choices: [
						{ id: 'any', label: 'Any message' },
						{ id: 'subtle', label: 'Subtle message' },
						{ id: 'alert', label: 'Prominent alert' },
					],
					disableAutoExpression: true,
				},
				{
					type: 'textinput',
					id: 'text',
					label: 'Exact message text (empty = every message of the chosen kind)',
					default: '',
				},
			],
			callback: (feedback) => messageMatches(self.timer, String(feedback.options.kind) as MessageKind, feedback.options.text),
		},
		mode_is: {
			type: 'boolean',
			name: 'Mode: Countdown or stopwatch',
			description: 'Needs UPDATEMODE 3 of the Wacker-VT Countdown',
			defaultStyle: { bgcolor: 0x0b5cad, color: 0xffffff },
			options: [
				{
					type: 'dropdown',
					id: 'kind',
					label: 'Mode',
					default: 'STOPWATCH',
					choices: [
						{ id: 'COUNTDOWN', label: 'Countdown' },
						{ id: 'STOPWATCH', label: 'Stopwatch' },
					],
					disableAutoExpression: true,
				},
			],
			callback: (feedback) => self.timer?.kind === String(feedback.options.kind),
		},
		timewarp_active: {
			type: 'boolean',
			name: 'Timer: Timewarp is active (speed not 100%)',
			description: 'Needs UPDATEMODE 3 of the Wacker-VT Countdown',
			defaultStyle: { bgcolor: 0x7a3db8, color: 0xffffff },
			options: [],
			callback: () => {
				const speed = self.timer?.speed
				return speed !== undefined && Math.round(speed) !== 100
			},
		},
		connected: {
			type: 'boolean',
			name: 'Connection: Timer is connected',
			defaultStyle: { bgcolor: 0x007a1f, color: 0xffffff },
			options: [],
			callback: () => self.timer !== undefined,
		},
	})
}
