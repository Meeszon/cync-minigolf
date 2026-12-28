import { cn } from 'cn';
import { Flag, PackageCheck, Pause, Play, SkipForward, UserPlus } from 'lucide-react';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

import { pageData } from './page-data';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Kbd } from './ui/kbd';
import { Separator } from './ui/separator';
import { ToggleGroup, ToggleGroupItem } from './ui/toggle-group';
import { usePhoneLink, type Key } from './use-phone-link';

interface ConsoleData {
  venues: { id: string; name: string }[];
  players: number[];
  defaultPlayers: number;
  linkPath: string;
}

const BALL_KEYS = [
  { key: 'stroke', label: 'Stroke', shortcut: 'ArrowUp', glyph: '↑' },
  { key: 'undo', label: 'Undo last', shortcut: 'ArrowLeft', glyph: '←' },
  { key: 'tee', label: 'On the tee', shortcut: 'ArrowDown', glyph: '↓' },
  { key: 'holed', label: 'Holed', shortcut: 'ArrowRight', glyph: '→' },
] as const;

const PRESSED_MS = 120;

function Stat({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 px-4">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-2xl font-semibold tracking-tight tabular-nums">
        {value ?? '–'}
      </dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="gap-0 px-4">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-2 px-4">{children}</CardContent>
    </Card>
  );
}

function Console({ venues, players, defaultPlayers, linkPath }: ConsoleData) {
  const { connected, readout, can, send } = usePhoneLink(linkPath);
  const autoplay = readout?.autoplay ?? false;
  const [venue, setVenue] = useState(venues[0].id);
  const [playerCount, setPlayerCount] = useState(defaultPlayers);
  const [pressed, setPressed] = useState<Key | null>(null);

  const press = (key: Key) => {
    if (can(key)) send(key, key === 'nextVisitor' ? { venue, players: playerCount } : undefined);
  };

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const ballKey = BALL_KEYS.find(({ shortcut }) => shortcut === event.key);
    if (!ballKey || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat || !can(ballKey.key)) return;
    press(ballKey.key);
    setPressed(ballKey.key);
  });

  // Capture: the venue and players pickers would otherwise take the arrow keys for their own focus.
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener('keydown', listener, true);
    return () => window.removeEventListener('keydown', listener, true);
  }, []);

  useEffect(() => {
    if (!pressed) return;
    const release = setTimeout(() => setPressed(null), PRESSED_MS);
    return () => clearTimeout(release);
  }, [pressed]);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-3 p-4">
      <header className="flex items-center justify-between py-1">
        <h1 className="text-lg font-semibold tracking-tight">Console</h1>
        <Badge
          role="status"
          variant={connected ? 'outline' : 'destructive'}
          className="px-3 py-1 text-sm dark:data-[variant=destructive]:bg-destructive"
        >
          <span
            className={`size-2 rounded-full ${connected ? 'bg-primary' : 'bg-white'}`}
            aria-hidden
          />
          {connected ? 'Phone connected' : 'Phone not connected'}
        </Badge>
      </header>

      <Card className="py-4">
        <dl className="flex">
          <Stat label="Hole" value={readout?.hole} />
          <Separator orientation="vertical" className="data-[orientation=vertical]:h-auto" />
          <Stat label="Up" value={readout?.up} />
          <Separator orientation="vertical" className="data-[orientation=vertical]:h-auto" />
          <Stat label="Strokes" value={readout?.hole == null ? null : readout.strokes} />
        </dl>
      </Card>

      <Card className="py-4">
        <CardContent className="grid grid-cols-3 gap-2 px-4">
          {BALL_KEYS.map(({ key, label, glyph }) => (
            <Button
              key={key}
              variant={key === 'stroke' ? 'default' : 'secondary'}
              className="h-16 flex-col gap-1.5 px-2 first:col-span-3 active:brightness-125 data-pressed:brightness-125"
              data-pressed={pressed === key ? '' : undefined}
              disabled={!can(key)}
              onClick={() => press(key)}
            >
              {label}
              <Kbd className={key === 'stroke' ? 'bg-black/15 text-current' : 'bg-white/10'}>
                {glyph}
              </Kbd>
            </Button>
          ))}
        </CardContent>
      </Card>

      <Section title="Round">
        <Button
          variant="outline"
          className={cn(
            'col-span-2 h-11',
            autoplay &&
              'text-primary hover:text-primary dark:border-primary/50 dark:bg-primary/15 dark:hover:bg-primary/20',
          )}
          disabled={!can('autoplay')}
          onClick={() => press('autoplay')}
        >
          {autoplay ? <Pause /> : <Play />}
          {autoplay ? 'Pause autoplay' : 'Start autoplay'}
        </Button>
        <Button
          variant="outline"
          className="h-11"
          disabled={!can('finish')}
          onClick={() => press('finish')}
        >
          <Flag /> Finish the round
        </Button>
        <Button
          variant="outline"
          className="h-11"
          disabled={!can('ballsReturned')}
          onClick={() => press('ballsReturned')}
        >
          <PackageCheck /> Balls returned
        </Button>
      </Section>

      <Section title="Visitor">
        <ToggleGroup
          type="single"
          variant="outline"
          aria-label="Venue"
          className="col-span-2 w-full"
          value={venue}
          onValueChange={(picked) => {
            if (picked) setVenue(picked);
          }}
        >
          {venues.map(({ id, name }) => (
            <ToggleGroupItem key={id} value={id} className="h-11 flex-1">
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="col-span-2 flex items-center gap-3">
          <span id="players-label" className="text-sm text-muted-foreground">
            Players
          </span>
          <ToggleGroup
            type="single"
            variant="outline"
            aria-labelledby="players-label"
            className="flex-1"
            value={String(playerCount)}
            onValueChange={(picked) => {
              if (picked) setPlayerCount(Number(picked));
            }}
          >
            {players.map((count) => (
              <ToggleGroupItem key={count} value={String(count)} className="h-11 flex-1">
                {count}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <Button
          className="h-11"
          disabled={!can('nextVisitor')}
          onClick={() => press('nextVisitor')}
        >
          <UserPlus /> Next visitor
        </Button>
        <Button
          variant="outline"
          className="h-11"
          disabled={!can('skipToRound')}
          onClick={() => press('skipToRound')}
        >
          <SkipForward /> Skip to round
        </Button>
      </Section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Console {...pageData<ConsoleData>()} />);
