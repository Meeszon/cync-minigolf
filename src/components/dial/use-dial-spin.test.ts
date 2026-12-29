import { act, renderHook } from '@testing-library/react-native';
import { GestureStateManager } from 'react-native-gesture-handler';
import { createGestureController } from 'react-native-gesture-handler/jest-utils';
import { useSharedValue } from 'react-native-reanimated';

import { restingPose } from '../ball/pose';
import { newTrack } from './dial-motion';
import { isSpun, restingDialSpin } from './dial-spin';
import { useDialSpin } from './use-dial-spin';

async function touch(seat: number, striking: boolean) {
  const fail = jest.spyOn(GestureStateManager, 'fail').mockImplementation(() => undefined);
  const { result } = await renderHook(() => {
    const dialSpin = useSharedValue(restingDialSpin());
    const tracks = useSharedValue([{ ...newTrack(0, 0), spinning: striking }]);
    const pose = useSharedValue(restingPose(0, 0, 144));
    const { gesture } = useDialSpin({
      dialSpin,
      tracks,
      inSpot: useSharedValue(seat),
      poses: [pose],
      spinnable: true,
      focused: true,
      write: () => undefined,
      wake: () => undefined,
    });
    return { gesture, dialSpin, tracks };
  });
  const { gesture, dialSpin, tracks } = result.current;
  gesture.config.onTouchesDown?.({ numberOfTouches: 1, handlerTag: 1 } as never);
  const finger = createGestureController(gesture);
  await act(async () => {
    finger.begin();
    finger.activate();
    tracks.get()[0].spinning = false;
    finger.update({ changeX: 40, changeY: 0 } as never);
  });
  return { toThePage: fail.mock.calls.length > 0, rolled: isSpun(dialSpin.get(), 0) };
}

describe('a finger on the live spot', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['rolls a ball at rest', 0, false, { toThePage: false, rolled: true }],
    [
      'is kept, and does nothing, on a ball a stroke tumbles',
      0,
      true,
      { toThePage: false, rolled: false },
    ],
    ['goes to the page with no ball there', -1, false, { toThePage: true, rolled: false }],
  ])('%s', async (_, seat, striking, expected) => {
    expect(await touch(seat, striking)).toEqual(expected);
  });
});
