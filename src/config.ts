import type { SomeCompanionConfigField } from '@companion-module/base'

// Als "type" (nicht "interface"), damit der Typ zu JsonObject passt.
export type ModuleConfig = {
	host: string
	port: number
}

export const DEFAULT_PORT = 61002

export function getConfigFields(): SomeCompanionConfigField[] {
	return [
		{
			type: 'static-text',
			id: 'info',
			width: 12,
			label: 'Information',
			value:
				'Controls the Wacker-VT Countdown Timer over its TCP remote control (default port 61002). ' +
				'Install and start the Wacker-VT Countdown on the timer computer first.',
		},
		{
			type: 'textinput',
			id: 'host',
			label: 'IP address / host name of the timer computer',
			width: 8,
			default: '127.0.0.1',
		},
		{
			type: 'number',
			id: 'port',
			label: 'TCP port',
			width: 4,
			min: 1,
			max: 65535,
			default: DEFAULT_PORT,
		},
	]
}
