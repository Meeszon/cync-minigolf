import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { pageData } from './page-data';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Separator } from './ui/separator';

interface ReceiptData {
  code: string;
  players: number;
  qr: string;
  date: string;
  time: string;
  look: { name: string | null; dayPass: boolean; mark: string };
  linkPath: string;
}

const RETRY_MS = 1000;

const BALL_PRICE = 9;
const LEMONADES = 7;

const euros = (amount: number) => `€ ${amount.toFixed(2)}`;

function Row({ label, amount }: { label: ReactNode; amount: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span>{label}</span>
      <span className="font-mono tabular-nums">{amount}</span>
    </div>
  );
}

const Dashes = () => <Separator className="border-t border-dashed bg-transparent" />;

function Receipt({ code, players, qr, date, time, look }: ReceiptData) {
  const round = players * BALL_PRICE;
  const total = euros(round + LEMONADES);
  const items = [
    { label: 'Round of minigolf', count: `${players} balls`, amount: euros(round) },
    { label: 'Lemonade', count: '2', amount: euros(LEMONADES) },
  ];
  const subtitle = [!look.name && 'Course & Bar', look.dayPass && 'Day pass']
    .filter(Boolean)
    .join(' · ');
  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-[300px] animate-print drop-shadow-2xl">
        <Card className="torn gap-3 rounded-none border-0 py-7">
          <CardHeader className="px-5 justify-items-center gap-1 text-center">
            <div className="mb-1" dangerouslySetInnerHTML={{ __html: look.mark }} />
            <CardTitle className="text-xl tracking-tight">{look.name ?? 'Minigolf'}</CardTitle>
            {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
          </CardHeader>
          <CardContent className="px-5 flex flex-col gap-3 text-sm">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                {date}, {time}
              </span>
              <span>Till 2 · Receipt #0042</span>
            </div>
            <Dashes />
            <div className="flex flex-col gap-1.5">
              {items.map(({ label, count, amount }) => (
                <Row
                  key={label}
                  label={
                    <>
                      {label} <span className="text-muted-foreground">× {count}</span>
                    </>
                  }
                  amount={amount}
                />
              ))}
            </div>
            <Dashes />
            <div className="flex flex-col gap-1">
              <div className="text-base font-semibold">
                <Row label="Total" amount={total} />
              </div>
              <div className="text-muted-foreground">
                <Row label="Paid by card" amount={total} />
              </div>
            </div>
            <Dashes />
            <div className="flex flex-col items-center gap-2.5 text-center">
              <div className="text-base font-semibold">Scan to join your round</div>
              <div
                className="size-40 [&>svg]:size-full"
                role="img"
                aria-label="QR code to join your round"
                dangerouslySetInnerHTML={{ __html: qr }}
              />
              <div>
                <div className="text-xs text-muted-foreground">Round code</div>
                <div className="pl-[0.2em] font-mono text-3xl font-semibold tracking-[0.2em]">
                  {code}
                </div>
              </div>
              <div className="text-xs text-muted-foreground">Thank you and have fun!</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function followReprints(linkPath: string) {
  const socket = new WebSocket(`ws://${location.host}${linkPath}?role=receipt`);
  socket.onmessage = (event) => {
    try {
      const message = JSON.parse(String(event.data)) as { type?: string; code?: string };
      if (message.type === 'receipt' && message.code) {
        location.replace(`/?code=${encodeURIComponent(message.code)}`);
      }
    } catch {
      return;
    }
  };
  socket.onclose = () => setTimeout(() => followReprints(linkPath), RETRY_MS);
}

const data = pageData<ReceiptData>();
createRoot(document.getElementById('root')!).render(<Receipt {...data} />);
followReprints(data.linkPath);
