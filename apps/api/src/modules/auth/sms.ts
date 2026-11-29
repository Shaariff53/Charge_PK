import type { FastifyBaseLogger } from 'fastify';
import { maskPhone } from '@charge-pk/shared';

/**
 * Anything that can deliver a text message. The real provider (a PTA-registered Pakistani
 * aggregator) will implement this once chosen; nothing else in the code needs to change.
 */
export interface SmsProvider {
  readonly name: string;
  send(toE164: string, message: string): Promise<void>;
}

/**
 * Development only: writes the message to the server log instead of sending it.
 * Config validation refuses this provider when NODE_ENV=production.
 */
export class ConsoleSmsProvider implements SmsProvider {
  readonly name = 'console';
  constructor(private readonly log: FastifyBaseLogger) {}

  async send(toE164: string, message: string): Promise<void> {
    this.log.warn({ to: maskPhone(toE164) }, `[DEV SMS, not sent] ${message}`);
  }
}

/** Test helper: keeps messages in memory so tests can read the code. */
export class CapturingSmsProvider implements SmsProvider {
  readonly name = 'capture';
  readonly sent: { to: string; message: string }[] = [];
  failNext = false;

  async send(to: string, message: string): Promise<void> {
    if (this.failNext) {
      this.failNext = false;
      throw new Error('simulated SMS failure');
    }
    this.sent.push({ to, message });
  }

  lastCodeFor(to: string): string | undefined {
    const last = [...this.sent].reverse().find((m) => m.to === to);
    return last?.message.match(/\b(\d{6})\b/)?.[1];
  }
}

export function otpMessage(code: string, ttlSeconds: number): string {
  const minutes = Math.round(ttlSeconds / 60);
  return `Charge.pk code: ${code}. Valid for ${minutes} minutes. Never share this code, even with Charge.pk staff.`;
}
