import { renderHook } from '@testing-library/react-native';

import { useNameTyping } from './use-name-typing';

describe('useNameTyping on the phone', () => {
  it('drops signs, but leaves text an input method is still composing as it is', async () => {
    const onType = jest.fn();
    const { result } = await renderHook(() => useNameTyping(onType));
    result.current.onChangeText('Sam😀');
    expect(onType).toHaveBeenLastCalledWith('Sam');
    const pinyin = 'zhang\u2006xiao\u2006long';
    result.current.onChangeText(pinyin);
    expect(onType).toHaveBeenLastCalledWith(pinyin);
    result.current.onChangeText('Jos´');
    expect(onType).toHaveBeenLastCalledWith('Jos´');
  });
});
