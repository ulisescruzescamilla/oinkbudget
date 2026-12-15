import { render, screen, fireEvent } from '@testing-library/react-native';
import { LoginForm, type LoginFormProps } from './LoginForm';

const renderForm = async (props: Partial<LoginFormProps> = {}) => {
  const onSubmit = jest.fn();
  await render(<LoginForm onSubmit={onSubmit} loading={false} error={null} onEdit={jest.fn()} {...props} />);
  return onSubmit;
};

const fill = async (email: string, password: string) => {
  await fireEvent.changeText(screen.getByLabelText('Correo'), email);
  await fireEvent.changeText(screen.getByLabelText('Contraseña'), password);
  await fireEvent.press(screen.getByText('Iniciar sesión'));
};

describe('LoginForm', () => {
  it('blocks an invalid email and a short password', async () => {
    const onSubmit = await renderForm();

    await fill('admin', '123');

    expect(screen.getByText(/Escribe un correo válido/)).toBeTruthy();
    expect(screen.getByText(/Mínimo 6 caracteres/)).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits the trimmed email and the password', async () => {
    const onSubmit = await renderForm();

    await fill(' admin@example.com ', 'password');

    expect(onSubmit).toHaveBeenCalledWith({ email: 'admin@example.com', password: 'password' });
  });

  it.each([
    [{ message: 'x', status: 401 }, 'Correo o contraseña incorrectos'],
    [{ message: 'Network Error' }, 'No se pudo conectar con el servidor'],
  ])('explains a failed login', async (error, message) => {
    await renderForm({ error });

    expect(screen.getByText(message)).toBeTruthy();
  });

  it('shows 422 errors under their field', async () => {
    const fieldErrors = { email: ['El correo no existe'] };
    await renderForm({ error: { message: 'x', status: 422, fieldErrors }, fieldErrors });

    expect(screen.getByText(/El correo no existe/)).toBeTruthy();
  });
});
