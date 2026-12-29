import { fireEvent, render, screen } from '@testing-library/react-native';
import NativeSplash from 'react-native-splash-screen';
import { SplashScreen } from './SplashScreen';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

describe('SplashScreen', () => {
  it('shows the brand name and tagline', async () => {
    await render(<SplashScreen />);

    expect(screen.getByText('OinkBudget')).toBeTruthy();
    expect(screen.getByText('Tu dinero, bajo control')).toBeTruthy();
  });

  it('hides the native launch screen once laid out', async () => {
    await render(<SplashScreen />);
    expect(NativeSplash.hide).not.toHaveBeenCalled();

    await fireEvent(screen.getByLabelText('Cargando OinkBudget'), 'layout');

    expect(NativeSplash.hide).toHaveBeenCalledTimes(1);
  });
});
