import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SingleStoreConflictModal } from './src/components/SingleStoreConflictModal';

export default function App() {
  return (
    <SafeAreaProvider>
      <RootNavigator />
      <SingleStoreConflictModal />
    </SafeAreaProvider>
  );
}
