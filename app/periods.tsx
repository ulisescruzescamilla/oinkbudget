import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { PeriodsScreen } from '@/screens/PeriodsScreen';

/**
 * Periods route — pushed over the tabs from the period sheet's "Administrar
 * periodos" button, so it shows without the tab bar. It sits outside the tab
 * layout, so it brings its own `BottomSheetModalProvider` for the form sheet.
 */
export default function Periods() {
  return (
    <BottomSheetModalProvider>
      <PeriodsScreen />
    </BottomSheetModalProvider>
  );
}
