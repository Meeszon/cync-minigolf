import { fireEvent, render, screen } from '@testing-library/react-native';

import { providersFor } from '@/testing/providers';

import { TextField } from './text-field';

describe('TextField', () => {
  it('passes typing through and marks focus with the darker fill', async () => {
    const onChangeText = jest.fn();
    const onFocus = jest.fn();
    const onBlur = jest.fn();
    await render(
      <TextField
        testID="field"
        accessibilityLabel="Name"
        placeholder="Your name"
        value=""
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
      />,
      { wrapper: providersFor() },
    );
    const input = screen.getByLabelText('Name');
    await fireEvent.changeText(input, 'Sam');
    expect(onChangeText).toHaveBeenCalledWith('Sam');

    const field = screen.getByTestId('field').parent!;
    expect(field).toHaveStyle({ backgroundColor: 'rgba(0,0,0,0.16)' });
    // Focus switches on the darker layer (on the UI thread, without a re-render).
    const layer = screen.getByTestId('field-focus');
    expect(layer).toHaveStyle({ backgroundColor: 'rgba(0,0,0,0.24)', opacity: 0 });
    await fireEvent(input, 'focus');
    await fireEvent(input, 'blur');
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe('TextField with an error', () => {
  it('shows the line under the field and takes the full ring', async () => {
    const wrapper = providersFor();
    const { rerender } = await render(
      <TextField testID="field" accessibilityLabel="Name" value="" error={null} />,
      { wrapper },
    );
    expect(screen.getByText(' ')).toHaveStyle({ opacity: 0 });
    await rerender(
      <TextField
        testID="field"
        accessibilityLabel="Name"
        value=""
        error="Type your name to go on."
        shakeCount={1}
      />,
    );
    expect(screen.getByText('Type your name to go on.')).toHaveStyle({ opacity: 1 });
    expect(screen.getByTestId('field').parent!).toHaveStyle({
      boxShadow: 'inset 0 0 0 2px #FFFFFF',
    });
  });
});
