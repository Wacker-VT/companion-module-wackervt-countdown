import { InstanceBase, InstanceStatus, TCPHelper, type InstanceTypes, type SomeCompanionConfigField } from '@companion-module/base'
import { DEFAULT_PORT, getConfigFields, type ModuleConfig } from './config.js'
import { registerActions } from './actions.js'
import { registerFeedbacks } from './feedbacks.js'
import { registerPresets } from './presets.js'
import { registerVariables } from './variables.js'
import { Session, variableValues, type TimerState } from './protocol.js'

export interface ModuleTypes extends InstanceTypes {
	config: ModuleConfig
}

export class ModuleInstance extends InstanceBase<ModuleTypes> {
	/** Letzter bekannter Zustand des Timers; undefined = nicht verbunden */
	timer: TimerState | undefined

	private cfg: ModuleConfig = { host: '127.0.0.1', port: DEFAULT_PORT }
	private tcp: TCPHelper | undefined
	private session: Session | undefined
	private info = { version: '', mode: 0 }

	async init(config: ModuleConfig): Promise<void> {
		this.cfg = config

		registerVariables(this)
		registerActions(this)
		registerFeedbacks(this)
		registerPresets(this) // erst nach Actions und Feedbacks

		this.publishState()
		this.connect()
	}

	async configUpdated(config: ModuleConfig): Promise<void> {
		this.cfg = config
		this.connect()
	}

	async destroy(): Promise<void> {
		this.disconnect()
	}

	getConfigFields(): SomeCompanionConfigField[] {
		return getConfigFields()
	}

	/** Eine Protokollzeile an den Timer senden (Zeilenende wird angehängt). */
	sendCommand(line: string): void {
		this.log('debug', `-> ${line}`)
		this.write(line)
	}

	// ------------------------------------------------------------------ Verbindung

	private connect(): void {
		this.disconnect()

		const host = String(this.cfg.host ?? '').trim()
		const port = Number(this.cfg.port) || DEFAULT_PORT
		if (!host) {
			this.updateStatus(InstanceStatus.BadConfig, 'No IP address configured')
			return
		}
		this.updateStatus(InstanceStatus.Connecting)

		const session = new Session({
			send: (line) => this.write(line),
			onState: (state) => {
				this.timer = state
				this.publishState()
			},
			onReady: (info) => {
				this.info = info
				this.log('info', `Timer application ${info.version || '(unknown version)'}, status format ${info.mode}`)
				if (info.mode < 3) {
					this.updateStatus(
						InstanceStatus.Ok,
						'Basic feedback only (status format ' + info.mode + '). Clock style, alert, stopwatch and more need the Wacker-VT Countdown with status format 3.',
					)
				} else {
					this.updateStatus(InstanceStatus.Ok)
				}
				this.publishState()
			},
		})
		this.session = session

		const tcp = new TCPHelper(host, port)
		this.tcp = tcp

		tcp.on('status_change', (status, message) => {
			if (this.tcp !== tcp) return
			if (status !== InstanceStatus.Ok) {
				session.reset()
				this.timer = undefined
				this.publishState()
			}
			this.updateStatus(status, message)
		})
		tcp.on('error', (err) => {
			if (this.tcp !== tcp) return
			this.log('error', `Connection error: ${err instanceof Error ? err.message : String(err)}`)
		})
		tcp.on('connect', () => {
			if (this.tcp !== tcp) return
			session.start().catch((e) => this.log('error', `Handshake failed: ${e instanceof Error ? e.message : String(e)}`))
		})
		tcp.on('data', (data: Buffer) => {
			if (this.tcp !== tcp) return
			session.feed(data.toString('utf8'))
		})
	}

	private disconnect(): void {
		this.session?.reset()
		this.session = undefined
		const tcp = this.tcp
		this.tcp = undefined // vor destroy(), damit späte Ereignisse ignoriert werden
		tcp?.destroy()
		this.timer = undefined
		this.info = { version: '', mode: 0 }
		this.publishState()
	}

	private write(line: string): void {
		const tcp = this.tcp
		if (!tcp) {
			this.log('warn', `Not connected, command not sent: ${line}`)
			return
		}
		// send() liefert je nach Bibliotheksversion boolean oder Promise<boolean>; beides wird so behandelt
		Promise.resolve(tcp.send(line + '\r\n')).then(
			(ok: boolean) => {
				if (!ok) this.log('warn', `Command not sent (no connection): ${line}`)
			},
			(e: unknown) => this.log('error', `Sending failed: ${e instanceof Error ? e.message : String(e)}`),
		)
	}

	private publishState(): void {
		this.setVariableValues(variableValues(this.timer, this.info))
		this.checkAllFeedbacks()
	}
}

export default ModuleInstance
