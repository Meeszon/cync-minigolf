import { act, renderHook } from '@testing-library/react-native';

import { useNameTyping } from './use-name-typing.web';

describe('useNameTyping on the web', () => {
  async function setup() {
    const onType = jest.fn();
    const { result } = await renderHook(() => useNameTyping(onType));
    const input = Object.assign(new EventTarget(), { value: '' });
    const change = (value: string, isComposing: boolean) => {
      input.value = value;
      const event = { target: input, nativeEvent: { isComposing } };
      result.current.onChange(event as never);
    };
    return { onType, input, change };
  }

  it('drops signs as they are typed', async () => {
    const { onType, change } = await setup();
    change('Sam😀', false);
    expect(onType).toHaveBeenLastCalledWith('Sam');
  });

  it('waits for an input method to finish before it drops anything', async () => {
    const { onType, input, change } = await setup();
    change('^', true);
    change("zhang'xiao'long'ming", true);
    expect(onType.mock.calls).toEqual([['^'], ["zhang'xiao'long'ming"]]);
    input.value = '张小龙！';
    await act(() => input.dispatchEvent(new Event('compositionend')));
    expect(onType).toHaveBeenLastCalledWith('张小龙');
    expect(onType).toHaveBeenCalledTimes(3);
  });
});
