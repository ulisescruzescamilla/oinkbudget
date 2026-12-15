import { render, screen } from '@testing-library/react-native';
import { LoginForm } from '@/components/features';
import { useTheme } from '@/styles/useTheme';

describe('LoginForm', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders email and password fields', () => {
    render(
      <LoginForm
        onSubmit={() => {}}
        loading={false}
        error={null}
        fieldErrors={undefined}
        onEdit={() => {}}
      }
    );

    const emailInput = screen.getByPlaceholderText('tu@correo.com');
    const passwordInput = screen.getByPlaceholderText('••••••••');

    expect(emailInput).toBeTruthy();
    expect(passwordInput).toBeTruthy();
  });

  it('shows error messages under fields', () => {
    render(
      <LoginForm
        onSubmit={() => {}}
        loading={false}
        error={{ fieldErrors: { email: ['Invalid email'] } }}
        fieldErrors={{ email: ['Invalid email'] }}
        onEdit={() => {}}
      }
    );

    const emailError = screen.getByText('Invalid email');
    expect(emailError).toBeTruthy();
  });
});
