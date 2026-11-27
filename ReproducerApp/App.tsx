import { StatusBar, StyleSheet, Text, View } from 'react-native';
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
      <Outlines />
    </SafeAreaProvider>
  );
}

function Outlines() {
  const safeAreaInsets = useSafeAreaInsets();

  return (
    <View style={[styles.screen, { paddingTop: safeAreaInsets.top + 16 }]}>
      <View
        accessible
        accessibilityLabel="outline over a child"
        style={styles.outlined}
      >
        <View style={styles.child} />
      </View>
      <Text style={styles.caption}>
        outlineWidth: 8, outlineOffset: -16, a pink child filling the view
      </Text>
      <View
        accessible
        accessibilityLabel="outline, no child"
        style={styles.outlined}
      />
      <Text style={styles.caption}>
        outlineWidth: 8, outlineOffset: -16, no child
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  outlined: {
    width: 100,
    height: 100,
    marginTop: 24,
    backgroundColor: '#add8e6',
    outlineWidth: 8,
    outlineStyle: 'solid',
    outlineColor: '#0000ff',
    outlineOffset: -16,
  },
  child: {
    width: 100,
    height: 100,
    backgroundColor: '#ffc0cb',
  },
  caption: {
    marginTop: 8,
    fontSize: 12,
    color: '#57606a',
  },
});

export default App;
