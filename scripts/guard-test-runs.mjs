import { readFileSync } from 'node:fs';

const VALUE_FLAGS = new Set([
  '--maxWorkers',
  '-w',
  '--testTimeout',
  '--testNamePattern',
  '-t',
  '--config',
  '-c',
  '--cacheDirectory',
  '--shard',
  '--selectProjects',
]);
const LIST_FLAGS =
  /^(--modulePathIgnorePatterns|--testPathIgnorePatterns|--roots|--testMatch|--coveragePathIgnorePatterns|--setupFiles|--reporters)/;
const NARROWING_FLAGS =
  /^(--findRelatedTests|--onlyChanged|-o|--changedSince|--testPathPatterns?|--listTests|--showConfig|--help|--version)\b/;

const runsWholeSuite = (args) => {
  let sawPath = false;
  let inList = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (NARROWING_FLAGS.test(arg)) return false;
    if (arg.startsWith('-')) inList = LIST_FLAGS.test(arg);
    if (VALUE_FLAGS.has(arg)) i += 1;
    else if (!arg.startsWith('-') && !inList) sawPath = true;
  }
  return !sawPath;
};

const wordsOf = (segment) => segment.match(/"[^"]*"|'[^']*'|\S+/g) ?? [];

const isFullRun = (segment) => {
  if (/\bJEST_FULL=1\b/.test(segment)) return false;
  const words = wordsOf(segment);
  const npm = words.indexOf('npm');
  if (npm !== -1) {
    const [first, second] = words.slice(npm + 1);
    const script = first === 'run' || first === 'run-script' ? second : first;
    if (script === 'check') return true;
    if (script === 'test' || script === 't') {
      const dashes = words.indexOf('--', npm);
      return dashes === -1 || runsWholeSuite(words.slice(dashes + 1));
    }
  }
  const jest = words.findIndex((word) => /(^|[\\/])jest(\.js|\.cmd)?$/.test(word));
  return jest !== -1 && runsWholeSuite(words.slice(jest + 1));
};

const input = JSON.parse(readFileSync(0, 'utf8'));
const command = input.tool_input?.command ?? '';
const segments = command.split(/&&|\|\||[;|\n]/);

if (segments.some(isFullRun)) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason:
          'The whole test suite takes most of this laptop and CI runs it. Run what the change touches: `npx jest --maxWorkers=2 --findRelatedTests <files>` (or a test path). Only if the owner asked for a full run, prefix it with JEST_FULL=1.',
      },
    }),
  );
}
