import { Stack } from 'expo-router';

// Defines the nested layout for the Songs tab
export default function ChoirLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Choir Repo.' }} />{' '}
      {/* Main Songs screen */}
      <Stack.Screen
        name="choir"
        options={{ title: 'Choir Repo.', href: null }}
      />{' '}
      <Stack.Screen
        name="/[id]"
        options={{ title: 'Choir Repo Details', href: null }}
      />{' '}
    </Stack>
  );
}
