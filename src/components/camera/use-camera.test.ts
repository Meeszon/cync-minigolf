import { act, renderHook } from '@testing-library/react-native';
import { Linking, Platform } from 'react-native';

import { useCamera } from './use-camera';

const mockRefused = { status: 'denied', granted: false, canAskAgain: true };
const mockRequest = jest.fn(async () => mockRefused);
jest.mock('expo-camera', () => ({
  PermissionStatus: { DENIED: 'denied' },
  useCameraPermissions: () => [mockRefused, mockRequest, jest.fn()],
}));

describe('useCamera', () => {
  it('is blocked after a no in the browser: a tap asks again and never opens Settings', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const openSettings = jest.spyOn(Linking, 'openSettings');
    const turnOn = jest.fn();
    const { result } = await renderHook(() => useCamera(turnOn, jest.fn()));
    expect(result.current.access).toBe('blocked');

    await act(() => result.current.enable());
    expect(mockRequest).toHaveBeenCalledTimes(1);
    expect(openSettings).not.toHaveBeenCalled();
    expect(turnOn).not.toHaveBeenCalled();
  });
});
