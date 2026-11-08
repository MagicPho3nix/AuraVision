import React from 'react';
import { View, Text } from 'react-native';
import { Link } from 'expo-router';

export default function NotFoundScreen() {
  return (
    <View className="flex-1 bg-a11y-black justify-center items-center p-6">
      <Text
        accessible={true}
        accessibilityRole="header"
        className="text-a11y-yellow text-2xl font-bold mb-4"
      >
        Nie znaleziono ekranu
      </Text>
      <Link
        href="/"
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Powrót do ekranu głównego asystenta"
        className="min-h-touch min-w-touch justify-center items-center px-6 py-3 bg-a11y-zinc border-2 border-a11y-yellow rounded"
      >
        <Text className="text-a11y-white font-bold text-lg">Powrót do asystenta</Text>
      </Link>
    </View>
  );
}

