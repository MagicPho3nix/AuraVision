import '../../global.css';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <View className="flex-1 bg-a11y-black">
        <StatusBar style="light" backgroundColor="#000000" />
        <Slot />
      </View>
    </SafeAreaProvider>
  );
}

