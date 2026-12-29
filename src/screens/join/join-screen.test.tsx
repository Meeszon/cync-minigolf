import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { t } from '@/copy';
import type { JoinStatus } from '@/round';
import { providersFor } from '@/testing/providers';

import { JoinScreen } from './join-screen';
import { JOIN_TIMING } from './use-join';

const mockPermission = { granted: false, canAskAgain: true };
jest.mock('expo-camera', () => ({
  CameraView: () => null,
  useCameraPermissions: () => [
    mockPermission,
    jest.fn(async () => mockPermission),
    jest.fn(async () => mockPermission),
  ],
}));

const CAMERA_PICTURE = 'Camera picture, looking for a QR code';
const cameraIsOn = () => screen.getByLabelText(CAMERA_PICTURE).props.accessible === true;

async function renderJoin(join: (code: string) => Promise<JoinStatus>) {
  const onJoined = jest.fn();
  await render(<JoinScreen join={join} onJoined={onJoined} />, { wrapper: providersFor() });
  return { onJoined };
}

async function type(code: string) {
  for (const digit of code) {
    await fireEvent.press(screen.getByRole('button', { name: digit }));
  }
}

async function wait(ms: number) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}

describe('JoinScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockPermission.granted = false;
  });
  afterEach(() => jest.useRealTimers());

  it('opens the number pad from the boxes and joins with the typed code', async () => {
    const join = jest.fn(async () => 'joined' as const);
    const { onJoined } = await renderJoin(join);

    await fireEvent.press(screen.getByRole('button', { name: 'Round code. Tap to type it.' }));
    await type('4821');
    expect(join).toHaveBeenCalledWith('4821');

    await wait(JOIN_TIMING.verdict);
    expect(onJoined).not.toHaveBeenCalled();
    await wait(JOIN_TIMING.next);
    expect(onJoined).toHaveBeenCalledTimes(1);
  });

  it('types in the code a receipt link brought, without the camera, and joins', async () => {
    const join = jest.fn(async () => 'joined' as const);
    const onJoined = jest.fn();
    const onLinkTaken = jest.fn();
    await render(
      <JoinScreen join={join} onJoined={onJoined} linkCode="4821" onLinkTaken={onLinkTaken} />,
      { wrapper: providersFor() },
    );
    expect(onLinkTaken).toHaveBeenCalledTimes(1);
    expect(join).toHaveBeenCalledWith('4821');

    await wait(JOIN_TIMING.scanLock + 3 * JOIN_TIMING.scanDigit + JOIN_TIMING.scanVerdict);
    await wait(JOIN_TIMING.next);
    expect(onJoined).toHaveBeenCalledTimes(1);
  });

  it('says so on a wrong code, empties the boxes and takes a new code', async () => {
    const join = jest.fn(
      async (code: string) => (code === '4821' ? 'joined' : 'wrongCode') as JoinStatus,
    );
    const { onJoined } = await renderJoin(join);

    await fireEvent.press(screen.getByRole('button', { name: 'Round code. Tap to type it.' }));
    await type('1234');
    await wait(JOIN_TIMING.verdict);
    expect(screen.getByText("That code doesn't match a round. Check your receipt.")).toBeTruthy();

    await wait(JOIN_TIMING.clear);
    const boxes = screen.getByRole('button', { name: 'Round code' });
    expect(boxes.props.accessibilityValue).toEqual({ text: 'empty' });

    await type('4821');
    await wait(JOIN_TIMING.verdict + JOIN_TIMING.next);
    expect(join).toHaveBeenLastCalledWith('4821');
    expect(onJoined).toHaveBeenCalledTimes(1);
  });

  it('keeps a code that could not reach the round, and tries it again', async () => {
    const join = jest
      .fn<Promise<JoinStatus>, [string]>()
      .mockResolvedValueOnce('unreachable')
      .mockResolvedValue('joined');
    const { onJoined } = await renderJoin(join);

    await fireEvent.press(screen.getByRole('button', { name: 'Round code. Tap to type it.' }));
    await type('4821');
    await wait(JOIN_TIMING.verdict + JOIN_TIMING.clear);
    expect(screen.getByText(t().error.unreachable)).toBeTruthy();
    const boxes = screen.getByRole('button', { name: 'Round code' });
    expect(boxes.props.accessibilityValue).not.toEqual({ text: 'empty' });

    await fireEvent.press(screen.getByRole('button', { name: t().error.retry }));
    await wait(JOIN_TIMING.verdict + JOIN_TIMING.next);
    expect(join).toHaveBeenNthCalledWith(2, '4821');
    expect(onJoined).toHaveBeenCalledTimes(1);
  });

  it('tries a receipt link’s code again after it could not reach the round', async () => {
    const join = jest
      .fn<Promise<JoinStatus>, [string]>()
      .mockResolvedValueOnce('unreachable')
      .mockResolvedValue('joined');
    const onJoined = jest.fn();
    await render(<JoinScreen join={join} onJoined={onJoined} linkCode="4821" />, {
      wrapper: providersFor(),
    });
    await wait(JOIN_TIMING.scanLock + 3 * JOIN_TIMING.scanDigit + JOIN_TIMING.scanVerdict);
    await wait(JOIN_TIMING.clear);

    await fireEvent.press(screen.getByRole('button', { name: t().error.retry }));
    await wait(JOIN_TIMING.verdict + JOIN_TIMING.next);
    expect(join).toHaveBeenNthCalledWith(2, '4821');
    expect(onJoined).toHaveBeenCalledTimes(1);
  });

  it('deletes a digit and goes back to the camera', async () => {
    const join = jest.fn(async () => 'joined' as const);
    await renderJoin(join);

    await fireEvent.press(screen.getByRole('button', { name: 'Round code. Tap to type it.' }));
    await type('48');
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('button', { name: 'Round code' }).props.accessibilityValue).toEqual({
      text: '4',
    });

    await fireEvent.press(screen.getByRole('button', { name: 'Scan the QR instead' }));
    expect(screen.getByRole('button', { name: 'Round code. Tap to type it.' })).toBeTruthy();
    expect(join).not.toHaveBeenCalled();
  });

  it('shows the camera as off until it is enabled', async () => {
    await renderJoin(jest.fn());
    expect(screen.getByRole('button', { name: 'Enable camera' })).toBeTruthy();
  });

  it('keeps the camera off on arrival even when allowed, until the window is tapped', async () => {
    mockPermission.granted = true;
    await renderJoin(jest.fn());
    expect(cameraIsOn()).toBe(false);

    await fireEvent.press(screen.getByRole('button', { name: 'Enable camera' }));
    expect(cameraIsOn()).toBe(true);
  });

  it('turns the camera off for typing, and Back returns to the window with it off', async () => {
    mockPermission.granted = true;
    await renderJoin(jest.fn());
    await fireEvent.press(screen.getByRole('button', { name: 'Enable camera' }));

    await fireEvent.press(screen.getByRole('button', { name: 'Round code. Tap to type it.' }));
    expect(cameraIsOn()).toBe(false);
    expect(screen.getByRole('button', { name: t().common.help })).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('button', { name: 'Round code. Tap to type it.' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Back' })).toBeNull();
    expect(screen.getByRole('button', { name: t().common.help })).toBeTruthy();
    expect(cameraIsOn()).toBe(false);
  });

  it('turns the camera off when the screen is covered', async () => {
    mockPermission.granted = true;
    const props = { join: jest.fn(), onJoined: jest.fn() };
    await render(<JoinScreen {...props} />, { wrapper: providersFor() });
    await fireEvent.press(screen.getByRole('button', { name: 'Enable camera' }));
    expect(cameraIsOn()).toBe(true);

    await screen.rerender(<JoinScreen {...props} cameraLive={false} />);
    expect(cameraIsOn()).toBe(false);
  });
});
