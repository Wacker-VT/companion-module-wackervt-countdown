# Wacker-VT Countdown Timer

Controls the **Wacker-VT Countdown Timer**, a speaker-time display for events (timer on a second monitor, browser mirror, clock, messages). The module talks to the timer over its TCP remote control (default port **61002**).

## Configuration

- **IP address / host name**: the computer the timer application runs on (`127.0.0.1` if it runs on the Companion computer).
- **TCP port**: `61002` unless changed.

The timer application must be running. If Windows asks, allow its network access in the firewall.

## Actions

Basic functions:

- Start / resume, Pause, Toggle pause
- Reset (to the last duration) and Reset with a new duration (hours, minutes, seconds)
- Adjust time (+/- minutes, also while running)
- Display mode: Timer, Clock only, Black, Test pattern
- Subtle message and Clear message

Further functions:

- **Prominent alert** message (in addition to the subtle message)
- **Clock** as **digital** or **analog** clock, and clock overlay on the timer
- Stopwatch mode, count down to a time of day, timewarp, presets of the timer application
- Advanced: send a raw protocol line

Which functions work depends on the version of the Wacker-VT Countdown (see "Compatibility" below).

## Feedback and variables

The module switches on the timer's status messages (`UPDATES`) and uses the richest format the timer offers:

| Format | Provided by | Contents |
| ------ | ----------- | -------- |
| 1 | all versions | time, play state, display mode |
| 2 | all versions | + sign (overtime), message shown |
| 3 | 1.9.0 and later | + alert / subtle message, clock style, countdown / stopwatch, overtime, timewarp, clock overlay, duration, target time |

The status line of the connection tells which format is in use. Feedbacks and variables that need format 3 stay empty or false with older versions.

`message_text` and the exact-text filter of the message feedback need Wacker-VT Countdown 1.10.0 or later; without it, text-specific feedback stays off while the plain categories keep working.

`sign` is empty or `-` (overtime), `sign_plus` is `+` or `-`.

The `shown...` variables contain what the output screen shows right now: the timer text, the clock time, or a symbol for analog clock, black output and test pattern (the symbol is also put into the sign variables, so a sign button shows it). They need Wacker-VT Countdown 1.11.1 or later (the clock time for the analog clock: 1.12.0 or later); with older versions they show the countdown time (and "CLOCK" plus symbols otherwise). The time display presets use them.

Variables: `time`, `time_short`, `hours`, `minutes`, `seconds`, `total_seconds`, `total_minutes`, `state`, `state_short`, `display`, `message_active`, `message_text`, `alert_active`, `clock_style`, `mode`, `overtime`, `timewarp`, `overlay`, `duration`, `target`, `sign`, `sign_plus`, `shown`, `shown_hours`, `shown_minutes`, `shown_seconds`, `shown_sign`, `shown_sign_plus`, `app_version`, `update_mode`, `connected`.

Feedbacks: play state, remaining time at or below, time is up, display mode, clock style, clock overlay, message shown (any / subtle / alert, optionally only for an exact text), colour by state (running / paused / stopped / expired, colours are configurable), countdown or stopwatch, timewarp active, connected.

## Presets

Ready-made buttons for the time display (colour by state: green running, orange paused, black stopped, red expired), a large display spread over separate HH / MM / SS / sign buttons, start/pause/reset, durations, time adjustment, display modes, messages and more.

## Compatibility

| Wacker-VT Countdown | What works |
| ------------------- | ---------- |
| any version | basic control (start, pause, reset, display mode, messages) with status format 1 or 2 |
| 1.9.0 or later | status format 3, alert, stopwatch, timewarp, target time, clock overlay, presets of the timer |
| 1.10.0 or later | text of the current message (`message_text`, exact-text feedback) |
| 1.11.1 or later | `shown...` variables (what the output screen shows) |
| 1.12.0 or later | `shown...` variables also show the time for the analog clock |

Recommended: the current version of the Wacker-VT Countdown.

## Notes

- Messages are limited to 90 characters over the remote protocol. Line breaks are removed.
- While status messages are on, the timer sends no replies to commands; failed commands are therefore not reported.
