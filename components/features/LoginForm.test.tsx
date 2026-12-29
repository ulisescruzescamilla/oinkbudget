import { fireEvent, render, screen } from '@testing-library/react-native';
import { LoginForm } from '@/components/features';
import { useTheme } from '@/styles/useTheme';

describe('LoginForm', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders email and password fields', async () => {
    await render(
      <LoginForm
        onSubmit={() => {}}
        loading={false}
        error={null}
        fieldErrors={undefined}
        onEdit={() => {}}
      />
    );

    const emailInput = screen.getByPlaceholderText('tu@correo.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');

    expect(emailInput).toBeTruthy();
    expect(passwordInput).toBeTruthy();
  });

  it('shows error messages under fields', async () => {
    await render(
      <LoginForm
        onSubmit={() => {}}
        loading={false}
        error={{ fieldErrors: { email: ['Invalid email'] } }}
        fieldErrors={{ email: ['Invalid email'] }}
        onEdit={() => {}}
      />
    );

    const emailError = screen.getByText(/Invalid email/);
    expect(emailError).toBeTruthy();
  });

  it('submits keepSession true by default and false once the checkbox is unchecked', async () => {
    const onSubmit = jest.fn();
    await render(<LoginForm onSubmit={onSubmit} loading={false} error={null} onEdit={() => {}} />);
    await fireEvent.changeText(screen.getByPlaceholderText('tu@correo.com'), 'a@b.co');
    await fireEvent.changeText(screen.getByPlaceholderText('••••••••'), 'secreto1');

    await fireEvent.press(screen.getByText('Iniciar sesión'));
    expect(onSubmit).toHaveBeenLastCalledWith({ email: 'a@b.co', password: 'secreto1' }, true);

    await fireEvent.press(screen.getByLabelText('Mantener sesión iniciada'));
    await fireEvent.press(screen.getByText('Iniciar sesión'));
    expect(onSubmit).toHaveBeenLastCalledWith({ email: 'a@b.co', password: 'secreto1' }, false);
  });
});
