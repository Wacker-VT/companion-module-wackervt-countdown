import type { ModuleInstance } from './main.js'
import { Cmd, MAX_TEXT, type ClockStyle, type DisplayMode } from './protocol.js'

const num = (v: unknown, fallback = 0): number => {
	const n = Number(v)
	return Number.isFinite(n) ? n : fallback
}

const DISPLAY_CHOICES = [
	{ id: 'TIMER', label: 'Timer' },
	{ id: 'CLOCK', label: 'Clock only' },
	{ id: 'BLACK', label: 'Black' },
	{ id: 'TEST', label: 'Test pattern' },
]

export function registerActions(self: ModuleInstance): void {
	self.setActionDefinitions({
		// ------------------------------------------------------------ Timer (Grundbefehle)
		go: {
			name: 'Timer: Start / resume',
			options: [],
			callback: async () => self.sendCommand(Cmd.go),
		},
		pause: {
			name: 'Timer: Pause',
			options: [],
			callback: async () => self.sendCommand(Cmd.pause),
		},
		toggle_pause: {
			name: 'Timer: Toggle pause',
			description: 'Pauses a running timer and resumes a paused one',
			options: [],
			callback: async () => self.sendCommand(Cmd.togglePause),
		},
		reset: {
			name: 'Timer: Reset to last set duration',
			options: [],
			callback: async () => self.sendCommand(Cmd.reset),
		},
		reset_time: {
			name: 'Timer: Reset with new duration',
			description: 'Stops the timer and loads a new duration',
			options: [
				{ type: 'number', id: 'hours', label: 'Hours', default: 0, min: 0, max: 99 },
				{ type: 'number', id: 'minutes', label: 'Minutes', default: 10, min: 0, max: 59 },
				{ type: 'number', id: 'seconds', label: 'Seconds', default: 0, min: 0, max: 59 },
			],
			callback: async (event) =>
				self.sendCommand(Cmd.resetTime(num(event.options.hours), num(event.options.minutes), num(event.options.seconds))),
		},
		jog: {
			name: 'Timer: Adjust time (+/- minutes)',
			description: 'Adds or subtracts minutes, also while the timer is running',
			options: [{ type: 'number', id: 'minutes', label: 'Minutes (negative = subtract)', default: 1, min: -999, max: 999 }],
			callback: async (event) => self.sendCommand(Cmd.jog(num(event.options.minutes))),
		},

		// ------------------------------------------------------------ Anzeige
		display: {
			name: 'Display: Set mode',
			options: [
				{
					type: 'dropdown',
					id: 'mode',
					label: 'Display mode',
					default: 'TIMER',
					choices: DISPLAY_CHOICES,
					disableAutoExpression: true,
				},
			],
			callback: async (event) => self.sendCommand(Cmd.display(String(event.options.mode) as DisplayMode)),
		},
		clock: {
			name: 'Display: Show clock (digital / analog)',
			description: 'Switches the output to the time of day, as digital or analog clock (Wacker-VT Countdown)',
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
			callback: async (event) => self.sendCommand(Cmd.clock(String(event.options.style) as ClockStyle)),
		},
		overlay: {
			name: 'Display: Clock overlay on the timer',
			description: 'Shows or hides the time of day on top of the timer (Wacker-VT Countdown)',
			options: [
				{
					type: 'dropdown',
					id: 'op',
					label: 'Overlay',
					default: 'TOGGLE',
					choices: [
						{ id: 'TOGGLE', label: 'Toggle' },
						{ id: 'ON', label: 'On' },
						{ id: 'OFF', label: 'Off' },
					],
					disableAutoExpression: true,
				},
			],
			callback: async (event) => self.sendCommand(Cmd.overlay(String(event.options.op) as 'ON' | 'OFF' | 'TOGGLE')),
		},

		// ------------------------------------------------------------ Nachrichten
		message: {
			name: 'Message: Show subtle message',
			description: `Discreet message next to the time (max. ${MAX_TEXT} characters). An empty text clears the message.`,
			options: [{ type: 'textinput', id: 'text', label: 'Text', default: '', useVariables: true }],
			callback: async (event) => self.sendCommand(Cmd.message(event.options.text)),
		},
		alert: {
			name: 'Message: Show prominent alert',
			description: `Prominent message that takes over the output (max. ${MAX_TEXT} characters) (Wacker-VT Countdown). An empty text clears the message.`,
			options: [{ type: 'textinput', id: 'text', label: 'Text', default: '', useVariables: true }],
			callback: async (event) => self.sendCommand(Cmd.alert(event.options.text)),
		},
		message_clear: {
			name: 'Message: Clear message',
			description: 'Removes the subtle message as well as the prominent alert',
			options: [],
			callback: async () => self.sendCommand(Cmd.messageClear),
		},

		// ------------------------------------------------------------ Weitere Funktionen des Wacker-VT Countdown
		stopwatch: {
			name: 'Mode: Stopwatch (counts up from 0)',
			description: 'Wacker-VT Countdown. Use "Timer: Reset" to return to the countdown.',
			options: [],
			callback: async () => self.sendCommand(Cmd.stopwatch),
		},
		target: {
			name: 'Mode: Count down to a time of day',
			description: 'Starts a countdown that ends at the given time of day (Wacker-VT Countdown)',
			options: [
				{ type: 'number', id: 'hours', label: 'Hour', default: 18, min: 0, max: 23 },
				{ type: 'number', id: 'minutes', label: 'Minute', default: 30, min: 0, max: 59 },
				{ type: 'number', id: 'seconds', label: 'Second', default: 0, min: 0, max: 59 },
			],
			callback: async (event) =>
				self.sendCommand(Cmd.target(num(event.options.hours), num(event.options.minutes), num(event.options.seconds))),
		},
		timewarp: {
			name: 'Timer: Timewarp (speed in percent)',
			description: '100 = normal speed, 200 = twice as fast, 50 = half speed (Wacker-VT Countdown)',
			options: [{ type: 'number', id: 'percent', label: 'Speed in %', default: 100, min: 1, max: 1000 }],
			callback: async (event) => self.sendCommand(Cmd.timewarp(num(event.options.percent, 100))),
		},
		timewarp_adjust: {
			name: 'Timer: Change timewarp speed by percent',
			description: 'Adds or subtracts percentage points to/from the current speed (needs the timer status format 3 to know the current speed; otherwise 100% is assumed)',
			options: [{ type: 'number', id: 'delta', label: 'Change in % (negative = slower)', default: 5, min: -999, max: 999 }],
			callback: async (event) => self.sendCommand(Cmd.timewarp((self.timer?.speed ?? 100) + num(event.options.delta, 0))),
		},
		preset: {
			name: 'Timer: Load preset of the timer application',
			description: 'Loads the preset with the given number from the preset list of the timer application (Settings > Presets & keys). The default is 6 presets, more can be added there.',
			options: [{ type: 'number', id: 'number', label: 'Preset number', default: 1, min: 1, max: 99 }],
			callback: async (event) => self.sendCommand(Cmd.preset(num(event.options.number, 1))),
		},

		// ------------------------------------------------------------ Für Sonderfälle
		raw: {
			name: 'Advanced: Send raw command',
			description: 'Sends any protocol line, e.g. GO or DISPLAY BLACK. The line ending is added automatically.',
			options: [{ type: 'textinput', id: 'line', label: 'Command', default: '', useVariables: true }],
			callback: async (event) => {
				const line = String(event.options.line ?? '').replace(/[\r\n]+/g, ' ').trim()
				if (line) self.sendCommand(line)
			},
		},
	})
}
