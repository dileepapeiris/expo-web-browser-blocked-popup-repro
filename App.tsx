import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

const URL = 'https://expo.dev';

export default function App() {
  const [log, setLog] = useState<string[]>([]);
  const add = (line: string) => setLog(lines => [...lines, line]);

  async function open(label: string) {
    add(`${label}: calling openBrowserAsync`);
    try {
      const result = await WebBrowser.openBrowserAsync(URL);
      add(`${label}: resolved ${JSON.stringify(result)}`);
    } catch (error: any) {
      add(`${label}: threw ${error.code ?? ''} ${error.message}`);
    }
  }

  function openLater() {
    add('Delayed: waiting 2 s, then calling outside a user gesture');
    setTimeout(() => open('Delayed'), 2000);
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>expo-web-browser: openBrowserAsync and blocked popups</Text>
      <Pressable testID="open-now" style={styles.button} onPress={() => open('Tap')}>
        <Text style={styles.buttonText}>1. Open now (user gesture)</Text>
      </Pressable>
      <Pressable testID="open-later" style={styles.button} onPress={openLater}>
        <Text style={styles.buttonText}>2. Open after 2 s (popup blocker)</Text>
      </Pressable>
      <ScrollView style={styles.log} testID="log">
        {log.map((line, index) => (
          <Text key={index} style={styles.line}>
            {line}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, backgroundColor: '#fff' },
  title: { fontSize: 20, fontWeight: '600', marginBottom: 8 },
  button: { backgroundColor: '#1d4ed8', padding: 14, borderRadius: 8 },
  buttonText: { color: '#fff', fontSize: 16 },
  log: { flex: 1, marginTop: 12, padding: 12, backgroundColor: '#f3f4f6', borderRadius: 8 },
  line: { fontFamily: 'monospace', fontSize: 14, marginBottom: 6 },
});
