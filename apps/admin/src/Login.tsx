import { useState, type FormEvent } from 'react';
import type { AdminSummaryDto, RequestOtpResponse, VerifyOtpResponse } from '@charge-pk/shared';
import { ApiRequestError, api, deviceId, publicApi, saveSession, signOut } from './api/client';
import { Button, ErrorNote, Field } from './ui';

/** Staff sign in with the same phone number and SMS code as the app. Only staff accounts get in. */
export function Login({ notice, onSignedIn }: { notice?: string | null; onSignedIn: () => void }) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [resendIn, setResendIn] = useState(0);

  const countdown = (seconds: number) => {
    setResendIn(seconds);
    const timer = setInterval(() => {
      setResendIn((s) => {
        if (s <= 1) clearInterval(timer);
        return Math.max(0, s - 1);
      });
    }, 1000);
  };

  const requestCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await publicApi<RequestOtpResponse>('/auth/otp/request', { phone: phoneNumber });
      setStep('code');
      countdown(res.resendAfterSeconds);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await publicApi<VerifyOtpResponse>('/auth/otp/verify', {
        phone: phoneNumber,
        code,
        device: { id: deviceId(), name: 'Staff console (browser)', platform: 'web' },
      });
      saveSession(res);
      try {
        await api<AdminSummaryDto>('GET', '/admin/summary');
      } catch (err) {
        if (err instanceof ApiRequestError && err.status === 404) {
          // Revoke the session the sign-in just created, not only forget it here.
          await signOut();
          throw new Error('This number does not have staff access.');
        }
        throw err;
      }
      onSignedIn();
    } catch (err) {
      setError(err);
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <div className="login-card">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            ⚡
          </span>
          <div>
            <strong>Charge.pk</strong>
            <span className="muted">Staff console</span>
          </div>
        </div>
        {notice ? <p className="notice">{notice}</p> : null}
        {step === 'phone' ? (
          <form onSubmit={requestCode} className="stack">
            <Field label="Mobile number" hint="The number on your staff account. We will text you a code.">
              {(id, d) => (
                <input id={id} aria-describedby={d} inputMode="tel" autoComplete="tel" placeholder="0300 1234567" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} required autoFocus />
              )}
            </Field>
            {error ? <ErrorNote error={error} /> : null}
            <Button type="submit" variant="primary" busy={busy} disabled={phoneNumber.trim().length < 10}>
              Send code
            </Button>
          </form>
        ) : (
          <form onSubmit={verify} className="stack">
            <Field label="6-digit code" hint={`Sent to ${phoneNumber}.`}>
              {(id, d) => (
                <input
                  id={id}
                  aria-describedby={d}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  required
                  autoFocus
                />
              )}
            </Field>
            {error ? <ErrorNote error={error} /> : null}
            <Button type="submit" variant="primary" busy={busy} disabled={code.length !== 6}>
              Sign in
            </Button>
            <div className="row between">
              <button
                type="button"
                className="link"
                onClick={() => {
                  setStep('phone');
                  setError(null);
                  setCode('');
                }}
              >
                Use another number
              </button>
              <button type="button" className="link" disabled={resendIn > 0 || busy} onClick={() => void requestCode()}>
                {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
              </button>
            </div>
          </form>
        )}
      </div>
      <p className="login-foot muted">Every action in this console is recorded with your name.</p>
    </main>
  );
}
