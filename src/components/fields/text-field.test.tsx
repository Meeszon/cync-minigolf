import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';

import { TextField } from './text-field';

describe('TextField', () => {
  it('passes typing, focus and blur through', async () => {
    const onChangeText = jest.fn();
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(
      <TextField
        accessibilityLabel="Name"
        value=""
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
      { wrapper: providersFor() },
    );
    const input = screen.getByLabelText('Name');
    await fireEvent.changeText(input, 'Sam');
    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur');
    expect(onChangeText).toHaveBeenCalledWith('Sam');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('shows an error under the field and gives it to VoiceOver as the hint', async () => {
    const wrapper = providersFor();
    const { rerender } = await render(
      <TextField accessibilityLabel="Name" value="" error={null} />,
      { wrapper },
    );
    expect(screen.queryByText('Type your name to go on.')).toBeNull();
    await rerender(
      <TextField accessibilityLabel="Name" value="" error="Type your name to go on." />,
    );
    expect(screen.getByText('Type your name to go on.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Name')).toHaveProp(
      'accessibilityHint',
      'Type your name to go on.',
    );
  });
});
