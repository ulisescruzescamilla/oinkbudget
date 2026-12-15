import { View, StyleSheet } from 'react-native';

/** Full-width hero background, typically placed behind the login form. */
export function HeroBackground() {
  return (
    <View style={styles.container} />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#19053c',
  },
});
